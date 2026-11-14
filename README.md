# HDT.js

[![Build status](https://github.com/rubensworks/hdt.js/workflows/CI/badge.svg)](https://github.com/rubensworks/hdt.js/actions?query=workflow%3ACI)
[![Coverage Status](https://coveralls.io/repos/github/rubensworks/hdt.js/badge.svg?branch=master)](https://coveralls.io/github/rubensworks/hdt.js?branch=master)
[![npm version](https://badge.fury.io/js/hdt-js.svg)](https://www.npmjs.com/package/hdt-js)

A pure TypeScript/JavaScript reader and writer for [HDT](https://www.rdfhdt.org/) files,
which works in both Node.js and browsers.

HDT files can be read from memory, local files, Blobs, or remotely over HTTP(S).
Except for in-memory buffers, only the parts of a file that are needed for a query are read,
which means that large HDT files can be queried over HTTP using Range requests without downloading them completely.

Triple patterns produce [RDF/JS](http://rdf.js.org/data-model-spec/) quads,
and documents can be used as RDF/JS sources, such as in [Comunica](https://comunica.dev/) for SPARQL querying.

HDT files can also be written from quads and merged, and a directory of HDT files can be used as an
[updatable dataset](#updatable-datasets), of which updates take milliseconds instead of rewriting a file.

## Installation

```bash
$ npm install hdt-js
```
or
```bash
$ yarn add hdt-js
```

This package also works out-of-the-box in browsers via tools such as [webpack](https://webpack.js.org/) and [vite](https://vite.dev/).

## Usage

### Opening HDT files

```typescript
import { HdtDocument } from 'hdt-js';

// Over HTTP(S), via Range requests
const document = await HdtDocument.fromUrl('https://example.org/data.hdt');

// From a local file in Node.js, read lazily
const document = await HdtDocument.fromFile('data.hdt');

// From a local file in Node.js, read completely into memory, which is faster but uses more memory
const document = await HdtDocument.fromFile('data.hdt', { loadIntoMemory: true });

// From a Blob, such as a File from an <input type="file"> in a browser, read lazily
const document = await HdtDocument.fromBlob(file);

// From a buffer
const document = await HdtDocument.fromBuffer(uint8Array);
```

When reading over HTTP, the server must support Range requests.
In browsers, it must also allow the `range` request header and expose the `content-range` response header via CORS.
If the server does not support Range requests, the complete file is downloaded.

### Searching triples

```typescript
import { DataFactory } from 'rdf-data-factory';

const DF = new DataFactory();

for await (const quad of document.searchTriples(DF.namedNode('http://example.org/s'), null, null)) {
  console.log(quad);
}
```

Undefined, `null`, and variable terms are wildcards.
Repeated variables are taken into account, such as in `?x <p> ?x`.

Results can be paged with `offset` and `limit`:
```typescript
document.searchTriples(null, DF.namedNode('http://example.org/p'), null, { offset: 100, limit: 10 });
```

Results can also be consumed as arrays of quads, which is slightly faster:
```typescript
for await (const quads of document.searchTripleBatches(subject, predicate, object)) {
  console.log(quads.length);
}
```

### Searching bindings

Instead of quads, [RDF/JS bindings](https://rdf.js.org/query-spec/#bindings-interface) can be produced for the variables of a pattern,
via a given bindings factory, such as the one of [Comunica](https://comunica.dev/).
This avoids creating terms for the non-variable positions of the pattern.

```typescript
import { BindingsFactory } from '@comunica/utils-bindings-factory';

const bindingsFactory = new BindingsFactory(DF);
for await (const bindings of document.searchBindings(
  bindingsFactory,
  DF.variable('s'),
  DF.namedNode('http://example.org/p'),
  DF.variable('o'),
)) {
  console.log(bindings.get('s'), bindings.get('o'));
}
```

Undefined and `null` terms are wildcards that are not bound.
Repeated variables are bound once, and only match equal terms.
Bindings can also be consumed in batches via `searchBindingBatches`.

### Querying with SPARQL

Documents are [RDF/JS sources](https://rdf.js.org/stream-spec/#source-interface), so they can be queried with [Comunica](https://comunica.dev/):

```typescript
import { QueryEngine } from '@comunica/query-sparql';

const engine = new QueryEngine();
const bindingsStream = await engine.queryBindings('SELECT * { ?s ?p ?o } LIMIT 10', { sources: [ document ] });
```

Documents also implement Comunica's extended RDF/JS source interface,
which lets Comunica obtain bindings, counts, nodes, and distinct terms directly.
Distinct terms and blank node detection are only available for documents of which all data can be read synchronously,
which is the case for buffers, and for files with `syncReads`.

For documents of which all data can be read synchronously,
bindings of patterns with a variable subject are produced in the term order of their subject,
unless the pattern has only a bound object,
and bindings of patterns with a bound subject and variable predicate in the term order of their predicate.
This lets Comunica merge-join them, such as the patterns of a star-shaped query,
and the bindings of subjects can skip ahead to a given subject.

All triples are in the default graph.

### Counting triples

```typescript
const { count, exact } = await document.countTriples(null, DF.namedNode('http://example.org/p'), null);
```

If `exact` is false, `count` is an estimate.

### Indexes

Patterns of which the subject is a wildcard, but the predicate or object is not, require an additional index.
This is the same index that [hdt-cpp](https://github.com/rdfhdt/hdt-cpp) creates next to HDT files, ending with `.hdt.index.v1-1`.

`fromFile` and `fromUrl` automatically use such an index if it exists next to the HDT file.
Otherwise, the index is generated in memory on the first query that needs it, which requires reading all triples.
With `eagerIndex: true`, the index is instead loaded or generated when opening the document.

Like hdt-cpp, `fromFile` writes an index that it generates to `<file>.index.v1-1`, so that it is not generated again.
It is written in the background, via a temporary file, while the generated index is already used.
If it can not be written, such as in a read-only directory, the generated index is still used.
`await document.indexStored()` resolves to whether a generated index was written,
and `close` waits until it is. This can be disabled with `writeIndex: false`.

A generated index can also be written to a file explicitly,
such as to publish it next to an HDT file for querying over HTTP:

```typescript
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

await pipeline(Readable.from(document.serializeIndex()), createWriteStream('data.hdt.index.v1-1'));
```

In browsers, the index can for example be turned into a Blob via `new Blob(await Array.fromAsync(document.serializeIndex()))`.

### Large files

The bitmaps of the triples and the index, and the block offsets of the dictionary,
are loaded completely when a document is opened, which makes searches fastest.
Structures larger than `residentSize` (1 GiB for local files, and 64 MiB otherwise) are instead read in pages
when they are needed, like the rest of the file, so that memory does not grow with the size of the file.
Searches over paged structures are somewhat slower, but opening is faster and takes less memory.
A lower `residentSize` also makes opening a document over HTTP read less data.

Paged bitmaps must know how many ones each part of them contains, so they are read once when the document is opened.
This is avoided by a rank directory, which is about 2,000 times smaller than the bitmaps,
and which can be written next to the HDT file and its index:

```typescript
import { writeFile } from 'node:fs/promises';

await writeFile('data.hdt.ranks', await document.serializeRanks());
await writeFile('data.hdt.index.v1-1.ranks', await document.serializeIndexRanks());
```

`fromFile` and `fromUrl` automatically use these files if they exist next to the HDT file,
and only read them if a bitmap is paged.
Entries that do not match the bitmaps, for example because the HDT file was replaced, are ignored,
in which case those bitmaps are read once when opening, as without a rank directory.
`serializeIndexRanks` requires the index to be read from a file or URL, not generated.

### Memory-mapping

In Node.js, local files can be memory-mapped instead of read, as hdt-cpp does,
by installing the optional native addon [`hdt-js-mmap`](mmap/) next to this package, which needs a C++ compiler:

```bash
$ npm install hdt-js-mmap
```

`fromFile` then maps the HDT file and its index, unless `mmap` is `false`, `syncReads` is `false`, or `loadIntoMemory` is set,
and reads files that can not be mapped as before.
Dictionary strings, triples, and indexes are then used in place instead of copied into a cache,
and the operating system keeps them in memory as part of its page cache, which processes share and which it frees as needed.
Bitmaps are still loaded into memory, since they must be aligned to words.
For WDBench, with 1.25 billion triples in 13.5 GB, mapping:
- opens about 20% faster, with 95 MB less memory (269 instead of 364 MB);
- makes lookups that are spread over more of the file than fits in `cacheSize` about 8 times faster
  once it is in the page cache (25 instead of 200 µs per subject with the strings of its triples),
  with 0.34 instead of 1.07 GB of memory;
- makes lookups 25-40% faster when the file is not in the page cache.

For smaller files, such as WatDiv and BSBM, lookups are as fast or up to 45% faster, with less memory.
The trade-offs:
- A mapped file must not be truncated or overwritten in place while it is used, since reading it then crashes the process.
  Files should be replaced by renaming a new file, as `HdtDataset` does.
- Mappings are released when they are garbage collected, rather than when the document is closed.
- The resident memory (RSS) of the process includes the mapped pages that were read, which the operating system can free.
- The addon is built for one version of Node.js, and must be rebuilt (`npm rebuild hdt-js-mmap`) after upgrading it,
  until which files are read.
  Windows and runtimes with a V8 sandbox, such as Electron, are not supported.
  Browsers and bundlers are not affected.

### Writing HDT files

HDT files can be created from any [stream of RDF/JS quads](https://rdf.js.org/stream-spec/), or any (async) iterable of quads.
This library does not include RDF parsers,
but for example [rdf-parse](https://github.com/rubensworks/rdf-parse.js) can parse files in any RDF serialization:

```typescript
import { createReadStream, createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { rdfParser } from 'rdf-parse';
import { serializeHdt } from 'hdt-js';

const quads = rdfParser.parse(createReadStream('data.ttl'), { contentType: 'text/turtle' });
await pipeline(Readable.from(serializeHdt(quads)), createWriteStream('data.hdt'));
```

Similarly, the results of a CONSTRUCT query with [Comunica](https://comunica.dev/) can be written as HDT:

```typescript
const quads = await engine.queryQuads('CONSTRUCT WHERE { ?s ?p ?o }', { sources: [ 'https://example.org/data.ttl' ] });
await pipeline(Readable.from(serializeHdt(quads)), createWriteStream('data.hdt'));
```

The dictionary and triples are the same as hdt-cpp produces from the same N-Triples.
Graphs are ignored, duplicate triples are removed,
and literals of type `xsd:string` are written without datatype, as RDF/JS does not distinguish them from plain literals.
The header can be configured via the `baseIri` and `issued` options.

Terms and triples are collected in memory up to a `memoryBudget` in bytes,
which defaults to half of the maximum size of the JavaScript heap.
Beyond it, the collected triples are written to a chunk, and all chunks are merged at the end,
`mergeFactor` (default 20) at a time.
The result is the same either way.
Chunks are temporary files in Node.js, and are kept in memory otherwise,
or can be stored elsewhere via `chunkStorage`.
For example, 11M triples of WatDiv take 43 s and 0.9 GiB at once,
and 58 s within a budget of 64 MiB, which also succeeds with a heap of 256 MiB.

### Merging HDT files

HDT files can be merged into one, which is the same as writing all their triples at once:

```typescript
import { catHdt, HdtDocument } from 'hdt-js';

const documents = await Promise.all([ 'a.hdt', 'b.hdt' ].map(file => HdtDocument.fromFile(file, { index: false })));
await pipeline(Readable.from(catHdt(documents)), createWriteStream('merged.hdt'));
```

Documents can come from any source, such as files, Blobs, or HTTP, and are read once from start to end.
Equal terms are merged, including blank nodes with the same label,
so blank nodes of different files must have different labels to stay apart.
The merged file is kept in memory until it is written, which for example takes 0.3 GiB for 11M triples of WatDiv.

Quads can be deleted and inserted while merging, which is how a single HDT file can be updated:

```typescript
const document = await HdtDocument.fromFile('data.hdt', { index: false });
await pipeline(
  Readable.from(catHdt([ document ], { delete: deletedQuads, insert: insertedQuads })),
  createWriteStream('updated.hdt'),
);
```

The result is the same as writing the triples of the documents without the deleted ones, and with the inserted ones.
Deletions are applied before insertions, as in SPARQL, so a quad that is both deleted and inserted is kept.
Graphs are ignored, deleted quads that do not occur are skipped, and inserted quads are collected in memory.
Terms that are no longer used are removed, and terms that are no longer both subject and object stop being shared.
Since the whole file is rewritten, each update takes time linear in the size of the file.
Both options accept an RDF/JS stream or an (async) iterable of quads,
and the header can be configured as when writing HDT files.

### Options

All methods to open HDT files accept the following options:

| Option | Default | Description |
| --- | --- | --- |
| `dataFactory` | `new DataFactory()` | An RDF/JS data factory for producing terms and quads. |
| `index` | auto-discovered | A source of an hdt-cpp index, or `false` to never read an index. |
| `generateIndex` | `true` | If an index may be generated in memory when it is needed but not available. |
| `eagerIndex` | `false` | If the index is loaded or generated when opening, instead of when it is first needed. |
| `storeIndex` | writes `<file>.index.v1-1` for `fromFile` | A function that stores the chunks of an index once it is generated, of which failures are ignored. |
| `pageSize` | 256 KiB for files and blobs, 16 KiB otherwise | Number of bytes of triples and indexes that are read at once. Parts of files and blobs of more than 64 MiB are read in pages of 16 KiB, unless `pageSize` or `dictionaryPageSize` is given, since they are mostly read at random. |
| `dictionaryPageSize` | `pageSize` if given, or otherwise 256 KiB for files and blobs, and 64 KiB otherwise | Number of bytes of dictionary strings that are read at once. |
| `cacheSize` | 512 MiB for `fromFile`, 128 MiB otherwise | Maximum number of bytes of read pages to keep in memory. |
| `residentSize` | 1 GiB for `fromFile`, 64 MiB otherwise, or unlimited for buffers and `loadIntoMemory` | Bitmaps and dictionary block offsets of at most this many bytes are loaded completely when opening, and larger ones in pages when they are needed. |
| `ranks` | auto-discovered | A source of the rank directory of the bitmaps of the HDT file, or `false` to never read one. |
| `indexRanks` | auto-discovered | A source of the rank directory of the bitmaps of the index, or `false` to never read one. |
| `batchSize` | 4096 | Number of triples that are produced per batch. |
| `orderedBindings` | `true` for buffers and files with `syncReads`, `false` otherwise | If bindings are produced in the term order of their subject or predicate where possible, so that Comunica can merge-join them. Merge joins over documents that load data asynchronously, such as over HTTP, wait for data each time they skip ahead, which is usually slower. |

`fromFile` additionally accepts `loadIntoMemory` (default `false`),
`syncReads` (default `true`), which reads files synchronously, which is faster, but blocks the event loop while reading,
`mmap` (default `syncReads`), which [memory-maps](#memory-mapping) files if `hdt-js-mmap` is installed,
and `writeIndex` (default `true`), which writes an index that is generated next to the file, if none was found or given.

`fromUrl` additionally accepts a custom `fetch` function and `headers`.

### Custom sources

Any random-access source of bytes can be used by implementing `IByteSource`:

```typescript
import { HdtDocument, IByteSource } from 'hdt-js';

const source: IByteSource = {
  inMemory: false,
  getSize: async() => 123,
  read: async(offset, length) => new Uint8Array(length),
  close: async() => {},
};
const document = await HdtDocument.fromSource(source);
```

### Triple ids

For lower-level access, triples can also be searched by dictionary ids, where 0 is a wildcard:

```typescript
import { TripleComponentRole } from 'hdt-js';

const [ subjectId ] = await document.termToIds(DF.namedNode('http://example.org/s'), TripleComponentRole.subject);
for await (const batch of document.searchTripleIds(subjectId, 0, 0)) {
  for (let i = 0; i < batch.length; i++) {
    console.log(batch.subjects[i], batch.predicates[i], batch.objects[i]);
  }
}
```

### Updatable datasets

An HDT file can not be changed, so updating one means rewriting it completely.
For data that changes, an updatable dataset keeps a directory of HDT files instead,
so that an update only writes its changes, which takes milliseconds instead of rewriting all data.

```typescript
import { HdtDataset, HdtDatasetSource } from 'hdt-js';

// Create a dataset from quads, or from an existing HDT file, which is linked or copied
const dataset = await HdtDataset.create('my-dataset', quads);
const imported = await HdtDataset.import('my-other-dataset', 'data.hdt');

// Or open an existing one
const opened = await HdtDataset.open('my-dataset');

// Delete and insert quads, like a SPARQL update, which is durable once it resolves
await dataset.update({ delete: deletedQuads, insert: insertedQuads });

// Query the dataset, including updates that other processes make
const bindingsStream = await engine.queryBindings('SELECT * WHERE { ?s ?p ?o }', {
  sources: [ new HdtDatasetSource(dataset) ],
});

// Merge all files into one, and close them
await dataset.compact();
await dataset.close();
```

Graphs are ignored, since HDT files only have a default graph.
Deleting quads that are not in the dataset, or inserting quads that already are, changes nothing.
`dataset.source` is the current state as a source that does not change, `clear()` deletes all triples,
and `HdtDataset.openShared(directory)` opens a dataset once per process, so that all its users share it.

#### How it works

The directory contains HDT files, called segments, files with the positions of their deleted triples,
and a manifest per generation, which lists the files that make up that generation:

```text
manifest-0000000007.json                        generation 7
seg-0000000001-ab12cd34.hdt                     the initial data
seg-0000000001-ab12cd34.hdt.index.v1-1          its index
seg-0000000001-ab12cd34.hdt.del-0000000005-...  positions of triples deleted from it in generation 5
seg-0000000006-9f8e7d6c.hdt                     triples inserted in generation 6
```

An update writes the positions of the triples it deletes, and a small segment with the triples it inserts,
after which it publishes the next generation.
Every triple that is not deleted is in exactly one segment,
so the dataset is the union of the segments without their deleted triples.
Files are never changed once written, and those that recent generations no longer use are removed after a delay.

So that queries stay fast, segments of a similar size are merged once there are `mergeFactor` of them,
and all segments are merged into one once the changes exceed `compactionRatio` of the largest segment,
or if there are more than `maxSegments` segments.
Queries over a few segments are about as fast as over a single file.

#### Merging in the background

Merging all segments into one takes time linear in the size of the dataset,
during which the update that triggered it waits, and so does the rest of its thread.
With `backgroundCompaction`, the merge runs in a worker thread instead, while queries and updates continue,
which is worth it for long-running processes, such as SPARQL endpoints, with large datasets.
Triples that updates delete in the meantime are also deleted from the merged segment,
and segments that they insert are kept.
`compact()` then also merges in the background, but waits until the merge is done,
and `idle()` waits for merges in the background, and throws the error of one that failed since the previous call.
A merge that is interrupted, for example because the process stops, is lost, and started again by a later update.

#### Durability and multiple processes

An update is durable once its promise resolves, even if the process or machine crashes afterwards,
since files are synchronized to disk before the generation that uses them is published.
Multiple processes, such as the workers of a SPARQL endpoint, can query and update the same dataset.
With the default `serializable` isolation, updates run one after another, by holding a lock file,
so that updates of which the quads depend on the dataset, such as SPARQL updates with `WHERE` clauses,
behave as if no other update ran at the same time.
With `snapshot` isolation, updates run in parallel, and retry if another process committed first,
which is just as correct for updates of fixed quads, such as `INSERT DATA`.
Locks are only reliable on local file systems.

#### Options

Options are passed as the last argument of `create`, `import`, `open`, and `openShared`:

| Option | Default | Description |
| --- | --- | --- |
| `mergeFactor` | 4 | The number of segments of similar size that are merged into one. |
| `minimumMergeSize` | 1000 | Segments with fewer triples than this are of the smallest size. |
| `compactionRatio` | 0.1 | All segments are merged once the changes since the largest segment exceed this ratio of it. |
| `maxSegments` | 10 | All segments are merged if there are more than this many. |
| `indexThreshold` | 100000 | Segments of at least this many triples get an index file. |
| `backgroundCompaction` | `false` | If all segments are merged in a worker thread in the background, see above. |
| `isolation` | `serializable` | `serializable` or `snapshot`, see above, which can also be passed per update. |
| `lockTimeout` | 60000 | The maximum time to wait for the lock, in milliseconds. |
| `maxRetries` | 50 | The maximum number of times that an update is retried after other processes committed first. |
| `keepGenerations` | 2 | The number of recent generations whose files are kept for readers that have not caught up. |
| `garbageDelay` | 60000 | Unused files are only removed once they are at least this many milliseconds old. |
| `document` | | Options for opening the HDT files, see above. |

### Deleted triples

A view of a document can leave out triples by their positions in the SPO order of the file,
without changing the file, which is how updatable datasets apply deletions:

```typescript
import { TripleDeletions } from 'hdt-js';

const deletions = await TripleDeletions.create(document.triples, [ 0, 5 ]);
const view = document.withDeletions(deletions);
```

Views share the data, caches, and index of their document, and behave like a file without the deleted triples,
including their counts. Merging views with `catHdt` merges the remaining triples.
Since nodes are read from the dictionary, views with deletions do not advertise the `indexNodes` feature.

### Unions of documents

Documents that contain different triples, such as the segments of an updatable dataset,
can be queried as one source:

```typescript
import { HdtUnion } from 'hdt-js';

const union = new HdtUnion([ base, delta ]);
const bindingsStream = await engine.queryBindings('SELECT * WHERE { ?s ?p ?o }', { sources: [ union ] });
```

Triples are not deduplicated, so documents must not contain the same triples.
Bindings that all documents produce in the order of a component are merged in that order,
so that Comunica can still merge-join them and skip ahead in them.
Nodes and distinct terms are only available for a single document,
and counts of distinct terms are the sums of those of the documents.

### Limitations

Only HDT files with the default format of hdt-cpp, hdt-java, and the Rust hdt crate are supported:
a four-section dictionary with Plain Front Coding, and bitmap triples in SPO order.
Compressed (`.hdt.gz`) files must be decompressed first.

Merging HDT files loads the triples completely into memory,
so it is not yet possible for files with more triples than fit in memory.
Generating an index keeps the index in memory, and reads the triples in chunks.
Besides the index, it needs the predicates of the triples, a position per object, and at most 1 GiB to sort,
which for the 1.25 billion triples of WDBench, with an index of 8 GB, peaks at 12 GB.

HDT files can contain equal literals multiple times, such as `"a"` and `"a"^^xsd:string`, or `"a"@en` and `"a"@EN`.
Like other HDT libraries, triple patterns produce these as separate results,
but nodes and distinct terms only produce them once.

## License
This software is written by [Ruben Taelman](http://rubensworks.net/).

This code is released under the [MIT license](http://opensource.org/licenses/MIT).
