# HDT.js

[![Build status](https://github.com/rubensworks/hdt.js/workflows/CI/badge.svg)](https://github.com/rubensworks/hdt.js/actions?query=workflow%3ACI)
[![Coverage Status](https://coveralls.io/repos/github/rubensworks/hdt.js/badge.svg?branch=master)](https://coveralls.io/github/rubensworks/hdt.js?branch=master)
[![npm version](https://badge.fury.io/js/hdt-js.svg)](https://www.npmjs.com/package/hdt-js)

A pure TypeScript/JavaScript reader and writer for [HDT](https://www.rdfhdt.org/) files,
which works in both Node.js and browsers.

HDT files can be read from memory, local files, Blobs, or remotely over HTTP(S).
Only the parts of a file that are needed for a query are read (except when providing in-memory buffers).
This is especially useful when querying over large remote HDT files, which are only partially downloaded using HTTP Range requests.

This library allows you to execute triple pattern queries over HDT files.
This library is fully compatible with the [RDF/JS data model](http://rdf.js.org/data-model-spec/).
This allows you to plug HDT-based datasources in SPARQL engines such as [Comunica](https://comunica.dev/) for full SPARQL querying.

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

// Over HTTP(S) (via Range requests)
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
In browsers, your client must also allow the `range` request header and expose the `content-range` response header via CORS.
If the server does not support Range requests, the complete file is downloaded.

### Matching quads

Documents are [RDF/JS sources](https://rdf.js.org/stream-spec/#source-interface),
of which `match` produces the quads of a pattern as an [AsyncIterator](https://www.npmjs.com/package/asynciterator):

```typescript
import { DataFactory } from 'rdf-data-factory';

const DF = new DataFactory();

for await (const quad of document.match(DF.namedNode('http://example.org/s'), null, null)) {
  console.log(quad);
}
```

Undefined, `null`, and variable terms are wildcards.
Repeated variables are taken into account, such as in `?x <p> ?x`.
All quads are in the default graph.

Results can be paged with `offset` and `limit`:
```typescript
document.match(null, DF.namedNode('http://example.org/p'), null, null, { offset: 100, limit: 10 });
```

Results can also be consumed as arrays of quads, which is slightly faster:
```typescript
for await (const quads of document.matchQuadBatches(subject, predicate, object)) {
  console.log(quads.length);
}
```

### Matching bindings

Instead of quads, [RDF/JS bindings](https://rdf.js.org/query-spec/#bindings-interface) can be produced for the variables of a pattern,
via a given bindings factory, such as the one of [Comunica](https://www.npmjs.com/package/@comunica/utils-bindings-factory).
This avoids creating terms for the non-variable positions of the pattern, and is more efficient.

```typescript
import { BindingsFactory } from '@comunica/utils-bindings-factory';

const bindingsFactory = new BindingsFactory(DF);
for await (const bindings of document.matchBindings(
  bindingsFactory,
  DF.variable('s'),
  DF.namedNode('http://example.org/p'),
  DF.variable('o'),
)) {
  console.log(bindings.get('s'), bindings.get('o'));
}
```

Undefined and `null` terms are considered wildcards that will not be bound.
Repeated variables are bound once, and only match equal terms.
A graph variable is bound to the default graph.
Bindings also accept `offset` and `limit` options, and can be consumed in batches via `matchBindingBatches`.

The bindings of several patterns can be looked up in a batch using `getBindingsBatch`.

With the `encodedTerms` option, bindings contain encoded terms,
which are identified by their dictionary ids.
Their internal value will be decoded lazily once they are needed:

```typescript
const results = await document.matchBindings(bindingsFactory, subject, predicate, object, graph, {
  encodedTerms: true,
}).toArray();
```

Documents that are loaded over HTTP can not decode terms synchronously,
so their encoded terms must be decoded with `decodeTerms` before their values are read:

```typescript
await document.decodeTerms(terms);
```

### Querying with SPARQL

Since documents are RDF/JS sources, they can be queried with [Comunica](https://comunica.dev/):

```typescript
import { QueryEngine } from '@comunica/query-sparql';

const engine = new QueryEngine();
const bindingsStream = await engine.queryBindings('SELECT * { ?s ?p ?o } LIMIT 10', { sources: [ document ] });
```

Documents also implement Comunica's extended RDF/JS source interface,
which lets Comunica obtain bindings (optionally with offset and/or limit), batches of bindings, counts, nodes,
and distinct terms directly.

### Counting quads

```typescript
const { type, value } = await document.countQuadsCardinality(null, DF.namedNode('http://example.org/p'), null);
```

The [cardinality](https://rdf.js.org/query-spec/#queryresultcardinality-interface) is exact,
except for patterns with a repeated variable, such as `?x <p> ?x`,
and for patterns of which the subject is a wildcard but the predicate or object is not, in documents without an index.
Then `type` is `'estimate'`, and `value` is an upper bound.
`countQuads` produces only the number.

### Indexes

Patterns of which the subject is a wildcard, but the predicate or object is not, require an additional index.
This is the same index that [hdt-cpp](https://github.com/rdfhdt/hdt-cpp) creates next to HDT files, ending with `.hdt.index.v1-1`.

`fromFile` and `fromUrl` automatically use such an index if it exists next to the HDT file.
Otherwise, the index is generated in memory on the first query that needs it, which requires reading all triples.
With `eagerIndex: true`, the index is instead loaded or generated when opening the document.

Generating an index in memory needs about the size of the index and more, see [Limitations](#limitations-of-this-library).
If that would take more than `indexMemoryLimit` (default half of the memory available to the process),
`fromFile` instead generates the index on disk when opening, writes it to `<file>.index.v1-1`,
and reads it from there. If it can not be written, it is generated in memory.
`document.generateIndexFile(path, { memoryBudget })` does the same explicitly.

A generated index can also be written to a file explicitly,
which can be useful if you want to publish it next to an HDT file for querying over HTTP:

```typescript
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

await pipeline(Readable.from(document.serializeIndex()), createWriteStream('data.hdt.index.v1-1'));
```

In browsers, the index can for example be turned into a Blob via `new Blob(await Array.fromAsync(document.serializeIndex()))`.

Query engines such as [Comunica](https://comunica.dev/) also use the number of distinct subjects and objects of each predicate
to plan joins, which are counted from the index when they are first needed.
For large files, that takes seconds, and documents over HTTP do not count them at all.
A counts file stores them next to the HDT file, as `<file>.counts`.
`fromFile` writes it together with a generated index, and `fromFile` and `fromUrl` use it if it exists.
It can also be written explicitly to a file to avoid later regeneration:

```typescript
import { writeFile } from 'node:fs/promises';

await writeFile('data.hdt.counts', await document.serializeCounts());
```

Note that this counts file is not part of the standard HDT format, and is only used by this library.
Its purpose and format are explained in [docs/counts.md](docs/counts.md).

#### Counts files of files on other servers

When HDT files are published on servers that you have no access to,
and they do not publish counts files, you can generate them yourself locally, so that query engines plan better over HTTP.
This can for example be done with the [command line](#command-line),
which reads the triples and the predicate index of the file once, and requires that the file has an index:

```bash
hdt-js counts https://example.org/data.hdt -o data.hdt.counts
```

Or in code:

```typescript
import { writeFile } from 'node:fs/promises';
import { HdtDocument } from 'hdt-js';

const document = await HdtDocument.fromUrl('https://example.org/data.hdt');
await writeFile('data.hdt.counts', await document.serializeCounts());
```

Applications then pass this file as the `counts` option,
from wherever they can read it, in the same ways as [ranks files](#rank-directories-of-files-on-other-servers):

```typescript
import { ByteSourceFile, HdtDocument } from 'hdt-js';

const document = await HdtDocument.fromUrl('https://example.org/data.hdt', {
  counts: new ByteSourceFile('data.hdt.counts'),
});
```

### Large files

The bitmaps of the triples and the index, and the block offsets of the dictionary,
are loaded completely when a document is opened, which makes searches fastest.
Structures larger than `residentSize` (1 GiB for local files, and 64 MiB otherwise) are instead read in pages
when they are needed to avoid memory issues.
Searches over paged structures are somewhat slower, but opening is faster and takes less memory.
A lower `residentSize` also makes opening a document over HTTP read less data.

Paged bitmaps must know how many ones each part of them contains, so they are read once when the document is opened.
This is avoided by a rank directory, which is about 2,000 times smaller than the bitmaps,
and which is stored in a ranks file that can be written next to the HDT file and its index:

```typescript
import { writeFile } from 'node:fs/promises';

await writeFile('data.hdt.ranks', await document.serializeRanks());
await writeFile('data.hdt.index.v1-1.ranks', await document.serializeIndexRanks());
```

Note that this rank directory is not part of the standard HDT format, and is only used by this library.
Its purpose and format are explained in [docs/ranks.md](docs/ranks.md).
`fromFile` and `fromUrl` automatically use these files if they exist next to the HDT file.
`fromFile` only reads them if a bitmap is paged.

#### Rank directories of files on other servers

When HDT files are published on servers that you have no access to,
and they do not publish ranks files, you can generate them yourself locally to speed up queries over HTTP.
This can for example be done with the [command line](#command-line),
which reads the bitmaps once and writes `data.hdt.ranks` and `data.hdt.index.v1-1.ranks` to the current directory:

```bash
hdt-js ranks https://example.org/data.hdt
```

Or in code:

```typescript
import { writeFile } from 'node:fs/promises';
import { HdtDocument } from 'hdt-js';

const document = await HdtDocument.fromUrl('https://example.org/data.hdt');
await writeFile('data.hdt.ranks', await document.serializeRanks());
await writeFile('data.hdt.index.v1-1.ranks', await document.serializeIndexRanks());
```

Applications then pass these files as the `ranks` and `indexRanks` options, from wherever they can read them.
In Node.js, they can be local files:

```typescript
import { ByteSourceFile, HdtDocument } from 'hdt-js';

const document = await HdtDocument.fromUrl('https://example.org/data.hdt', {
  ranks: new ByteSourceFile('data.hdt.ranks'),
  indexRanks: new ByteSourceFile('data.hdt.index.v1-1.ranks'),
});
```

Web applications can host them on their own server:

```typescript
import { ByteSourceHttp, HdtDocument } from 'hdt-js';

const document = await HdtDocument.fromUrl('https://example.org/data.hdt', {
  ranks: new ByteSourceHttp('/ranks/data.hdt.ranks'),
  indexRanks: new ByteSourceHttp('/ranks/data.hdt.index.v1-1.ranks'),
});
```

Since ranks files are small, they can also be bundled with an application, which saves their requests when opening.
Their bytes can be loaded like any other asset, and passed with `ByteSourceBuffer`, or as a `Blob` with `ByteSourceBlob`:

```typescript
import { ByteSourceBuffer, HdtDocument } from 'hdt-js';

const document = await HdtDocument.fromUrl('https://example.org/data.hdt', {
  ranks: new ByteSourceBuffer(ranksBytes),
  indexRanks: new ByteSourceBuffer(indexRanksBytes),
});
```

Rank directories are only used for bitmaps of which the size and checksum match.
If the remote file changes, its bitmaps are read again when opening, as without ranks files, until they are generated again.
Ranks files that can not be found are also ignored.

If the server has no index either, it can be generated and hosted the same way, and passed as the `index` option:

```bash
hdt-js index https://example.org/data.hdt -o data.hdt.index.v1-1
hdt-js ranks https://example.org/data.hdt --index data.hdt.index.v1-1
```

For example, WatDiv with 109 million triples has an HDT file of 814 MB and an index of 430 MB,
and ranks files of 102 KB and 8 KB.
Over HTTP with a round trip of 50 ms and 100 Mbit/s, opening it reads 18.9 MB in 1.9 seconds without ranks files,
2.5 MB in 0.3 seconds with ranks files on another server, and 2.4 MB in 0.25 seconds with bundled ranks files.
Opening [LOD-a-lot](http://lod-a-lot.lod.labs.vu.nl/) over HTTP,
with 28 billion triples in 325.7 GB and an index of 236 GB,
reads 6.6 GB of bitmaps in about 3 minutes.
With rank directories, opening takes only 2 to 3 seconds, and triple patterns with an empty cache take 1.5 to 13 seconds,
for example 4 seconds for the first 100 of the 14,989 triples about `dbr:Amsterdam`.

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

The dictionary and triples are the same as hdt-cpp produces from the same N-Triples,
except that object ids take the bits of the largest object id instead of those of the number of triples,
as the Rust hdt crate and the disk-based creation of qEndpoint do, which makes files about 5% smaller.
hdt-cpp, hdt-java and the Rust crate read them.
Graphs are ignored, duplicate triples are removed,
and literals of type `xsd:string` are written without datatype, as RDF/JS does not distinguish them from plain literals.
The header can be configured via the `baseIri` and `issued` options.

Terms and triples are collected in memory up to a `memoryBudget` in bytes,
which defaults to half of the maximum size of the JavaScript heap.
Beyond it, the collected triples are written to a chunk, and all chunks are merged at the end,
`mergeFactor` (default 20) at a time.

### Merging HDT files

Multiple HDT files can be merged into one like this:

```typescript
import { catHdt, HdtDocument } from 'hdt-js';

const documents = await Promise.all([ 'a.hdt', 'b.hdt' ].map(file => HdtDocument.fromFile(file, { index: false })));
await pipeline(Readable.from(catHdt(documents)), createWriteStream('merged.hdt'));
```

Documents can come from any source, such as files, Blobs, or HTTP, and are read once from start to end.
Equal terms are merged, including blank nodes with the same label,
so blank nodes of different files must have different labels to remain distinct.
The merged file is kept in memory until it is written, which for example takes 0.3 GiB for 11M triples of WatDiv,
unless a `storage` is given, such as `new ChunkStorageFile()` in Node.js, to which its parts are written meanwhile.

Quads can be deleted and inserted while merging, which effectively allows you to modify an HDT file:

```typescript
const document = await HdtDocument.fromFile('data.hdt', { index: false });
await pipeline(
  Readable.from(catHdt([ document ], { delete: deletedQuads, insert: insertedQuads })),
  createWriteStream('updated.hdt'),
);
```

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
| `counts` | auto-discovered | A source of the [counts file](docs/counts.md) with the distinct subjects and objects of each predicate, or `false` to never read one. |
| `storeCounts` | writes `<file>.counts` for `fromFile` if it writes the index | A function that stores the counts file once an index is generated, of which failures are ignored. |
| `pageSize` | 256 KiB for files and blobs, 16 KiB otherwise | Number of bytes of triples and indexes that are read at once. Parts of files and blobs of more than 64 MiB are read in pages of 16 KiB, unless `pageSize` or `dictionaryPageSize` is given, since they are mostly read at random. |
| `dictionaryPageSize` | `pageSize` if given, or otherwise 256 KiB for files and blobs, and 64 KiB otherwise | Number of bytes of dictionary strings that are read at once. |
| `cacheSize` | 512 MiB, or a shared cache for `fromFile` | Maximum number of bytes of read pages to keep in memory. Without it, the documents of `fromFile` share one cache of a quarter of the process' available memory. |
| `residentSize` | 1 GiB for `fromFile`, 64 MiB otherwise, or unlimited for buffers and `loadIntoMemory` | Bitmaps and dictionary block offsets of at most this many bytes are loaded completely when opening, and larger ones in pages when they are needed. |
| `ranks` | auto-discovered | A source of the rank directory of the bitmaps of the HDT file, or `false` to never read one. |
| `indexRanks` | auto-discovered | A source of the rank directory of the bitmaps of the index, or `false` to never read one. |
| `onWarning` | none | A function that is called when an index, ranks file, or counts file is invalid. Without it, an error is thrown instead. |
| `batchSize` | 4096 | Number of triples that are produced per batch. |
| `orderedBindings` | `true` for buffers and files with `syncReads`, `false` otherwise | If bindings are produced in the term order of their subject or predicate where possible, so that Comunica can merge-join them. Merge joins over documents that load data asynchronously, such as over HTTP, wait for data each time they skip ahead, which is usually slower. |

`fromFile` additionally accepts `loadIntoMemory` (default `false`),
`syncReads` (default `true`), which reads files synchronously, which is faster, but blocks the event loop while reading,
`writeIndex` (default `true`), which writes an index that is generated next to the file, if none was found or given,
`writeCounts` (default `true`), which also writes a counts file next to the file when it writes an index,
`indexMemoryLimit` (default half of the memory available to the process), beyond which an index is generated on disk when opening,
and `indexMemoryBudget` (default 1 GiB), the memory for generating an index on disk.

`fromUrl` additionally accepts a custom `fetch` function, `headers`,
`readCost` (default 256 KiB), the cost of a request as a number of bytes,
and `maxRequests` (default 64), the maximum number of concurrent requests to each file.
Browsers over HTTP/1.1 are faster with `maxRequests: 6`.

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

For lower-level access, triples can also be matched by dictionary ids, where 0 is a wildcard:

```typescript
import { TripleComponentRole } from 'hdt-js';

const [ subjectId ] = await document.termToIds(DF.namedNode('http://example.org/s'), TripleComponentRole.subject);
for await (const batch of document.matchTripleIds(subjectId, 0, 0)) {
  for (let i = 0; i < batch.length; i++) {
    console.log(batch.subjects[i], batch.predicates[i], batch.objects[i]);
  }
}
```

### Updatable datasets

An HDT file is immutable.
So if you want to update an HDT file, you have to rewrite it completely.
If your use case requires frequent updates, you can create an updatable dataset,
which keeps a directory of HDT files that can be (automatically) merged at a later point in time.
This also still supports SPARQL querying with engines such as Comunica.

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

`dataset.source` is the current state as a source that does not change, `clear()` deletes all triples,
and `HdtDataset.openShared(directory)` opens a dataset once per process, so that all its users share it.

#### How it works

The directory contains files representing the additions and deletions across different generations.

```text
manifest-0000000007.json                        generation 7
seg-0000000001-ab12cd34.hdt                     the initial data
seg-0000000001-ab12cd34.hdt.index.v1-1          its index
seg-0000000001-ab12cd34.hdt.del-0000000005-...  positions of triples deleted from it in generation 5
seg-0000000006-9f8e7d6c.hdt                     triples inserted in generation 6
```

An update writes the positions of the triples it deletes, and a segment with the triples it inserts,
after which it publishes the next generation.
Every triple that is not deleted is in exactly one segment,
so the dataset is the union of the segments without their deleted triples.
Files are never changed once written, and those that recent generations no longer use are removed after a delay.

Increasing numbers of generations will slow down query execution time.
For this reason, segments of a similar size are merged once there are `mergeFactor` of them,
and all segments are merged into one once the changes exceed `compactionRatio` of the largest segment,
or if there are more than `maxSegments` segments.
Queries over a few segments are about as fast as over a single file.

#### Merging in the background

Merging all segments into one takes time linear in the size of the dataset,
which blocks the main thread.
With `backgroundCompaction` enabled, the merge runs in a worker thread instead, while queries and updates can still continue on the main thread.
This background compaction is especially useful for long-running processes, such as SPARQL endpoints, with large datasets.
A merge that is interrupted, for example because the process stops, is lost, and can be safely started again by a later update.

#### Durability and multiple processes

An update is durable once its promise resolves, even if the process or machine crashes afterwards.
Multiple processes, such as the workers of a SPARQL endpoint, can safely query and update the same dataset.
With the default `serializable` isolation, updates run one after another, by holding a lock file.
With `snapshot` isolation, updates run in parallel, and retry if another process committed first.
Updates read their quads from the generation in which they start, and fail without effect with an `UpdateConflictError`
if another process deleted or inserted triples that they delete or insert since, after which they can be run again.
This is snapshot isolation, so two `snapshot` updates can both commit if each one reads triples that the other one changes.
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
| `memoryLimit` | half of the memory available to the process, which respects memory limits of containers | Merges of segments whose files are larger than this write the parts of the merged segment to temporary files, and indexes that would take more memory to generate are generated on disk, which is slower but bounded in memory. |
| `temporaryDirectory` | the directory of the dataset | The directory of temporary files of merges, which is on the same disk as the data by default, while the directory of the system may be in memory. A merge that is interrupted, for example because the process stops, leaves a directory `hdt-js-*` there, which can be removed while no merge runs. |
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

### Unions of documents

Documents that contain different triples, such as the segments of an updatable dataset,
can be queried as one source:

```typescript
import { HdtUnion } from 'hdt-js';

const union = new HdtUnion([ base, delta ]);
const bindingsStream = await engine.queryBindings('SELECT * WHERE { ?s ?p ?o }', { sources: [ union ] });
```

### Limitations of this library

Only HDT files with the default format of hdt-cpp and hdt-java are supported:
a four-section dictionary with Plain Front Coding, and bitmap triples in SPO order.
Compressed (`.hdt.gz`) files must be decompressed first.

HDT files can contain equal literals multiple times, such as `"a"` and `"a"^^xsd:string`, or `"a"@en` and `"a"@EN`.
Like other HDT libraries, triple patterns produce these as separate results.

### Limitations of JavaScript

While hdt.js is highly performant, the following features are missing in the JavaScript language, which could make performance even better:

- **Memory-mapped files.** JavaScript cannot map a file into memory, so hdt.js copies the pages it reads into
  its own cache, next to the copy in the cache of the operating system.
- **Fast comparison of bytes.** Typed arrays have no native comparison like C's `memcmp` or `strcmp`,
  which would compare 16 to 32 bytes per instruction with SIMD.
- **Bit counting.** JavaScript has no instruction to count the ones of a word,
  which bitmaps need for rank and select.
- **64-bit integers**: JavaScript has no 64-bit integers other than the slow `BigInt`. Due to this,
  positions beyond 2^32 need floating-point arithmetic instead of bit operations.

## Performance

The [`comparison/`](comparison/) directory compares hdt.js with [hdt-cpp](https://github.com/rdfhdt/hdt-cpp), [hdt-java](https://github.com/rdfhdt/hdt-java), [qEndpoint](https://github.com/the-qa-company/qEndpoint) and the Rust crate [`hdt`](https://github.com/KonradHoeffner/hdt) on WatDiv datasets of up to 109 million triples.

Summary of findings:

- **Lookups with encoded terms**, the ids of all triples matching 1,286 triple patterns, take 6.09 s, about as long as in hdt-cpp (5.96 s).
  qEndpoint takes 0.93 times as long, hdt-java 1.18 times and the `hdt` crate 1.32 times.
- **Lookups with decoded terms**, the same triples as RDF/JS quads, take 52.1 s.
  hdt-cpp takes 1.14 times as long, qEndpoint and hdt-java 4 to 5 times, and the `hdt` crate 0.72 times.
- **Opening** the file and its index takes 58 ms, against 25 ms for hdt-cpp, about 0.5 s for hdt-java and qEndpoint, and 11.6 s for the `hdt` crate, which builds its index on each open.
- **Creating** an HDT file of WatDiv 300 (33 million triples) takes 19.6 s with 4 threads and 44 s with 1, against 21 s for the `hdt` crate, about 50 s for hdt-java and qEndpoint with their faster parser, and 214 s for hdt-cpp.

## Command line

Installing this package globally provides the `hdt-js` command:

```bash
$ npm install -g hdt-js
```

It reads HDT files, URLs of HDT files, and directories of [updatable datasets](#updatable-datasets):

```bash
# Statistics, or the header of an HDT file
hdt-js info data.hdt
hdt-js info data.hdt --header

# Triples that match a pattern, as N-Triples, where ? and variables such as ?x match any term
hdt-js search data.hdt '<http://example.org/s>' '?' '?'
hdt-js search https://example.org/data.hdt '?' '<http://xmlns.com/foaf/0.1/name>' '?' --limit 10
hdt-js search data.hdt '?x' '?p' '?x' --count
hdt-js dump data.hdt > data.nt

# Create the index, counts file, and rank directories next to an HDT file
hdt-js index data.hdt
hdt-js ranks data.hdt
# Create the counts file from an existing index, such as of hdt-cpp
hdt-js counts data.hdt

# Writing and merging HDT files
hdt-js create data.nt.gz -o data.hdt --index
hdt-js cat a.hdt b.hdt --delete removed.nt --insert added.nt -o merged.hdt

# Updatable datasets
hdt-js dataset create my-dataset data.nt
hdt-js dataset update my-dataset --delete removed.nt --insert added.nt
hdt-js dataset compact my-dataset
```

`hdt-js --help` lists all commands, and `hdt-js <command> --help` explains their options, as does a command without arguments.

N-Triples and N-Quads, also compressed as `.gz`, are read by hdt-js itself.
Standard input is decompressed if it is compressed with gzip, such as with `cat data.nt.gz | hdt-js create - -o data.hdt`.
Other formats are read with [rdf-parse](https://github.com/rubensworks/rdf-parse.js),
which is not a dependency of this package, and is found if it is installed next to hdt-js or in the current directory,
such as with `npm install -g rdf-parse`.
Alternatively, other tools can convert them to N-Triples on standard input:

```bash
rapper -i turtle -o ntriples data.ttl | hdt-js create - -o data.hdt
```

`hdt-js create` supports input reading of N-Triples and N-Quads in multiple threads (at most 8), which defaults to the number of cores, or the CPU limit of a container if that is lower (such as with `docker run --cpus`), and can be overridden using `--threads`.
This includes compressed files and standard input, which the main thread reads, decompresses, and splits into pieces for the other threads.
The threads write terms and triples to tables in shared memory.
Once the table exceeds half of the memory budget, another thread writes it to an HDT file while the threads continue with a second table.
These separate HDT files are merged afterwards.
If some inputs are in other formats, each thread creates a direct HDT file instead, which are merged afterwards.
For example, 4 threads write WatDiv with 10.9 million triples about 1.9 times as fast as one,
with about as much memory.

Commands only write the files they are asked for.
So searches over a file without index generate the index in memory each time it is needed,
which `hdt-js index` avoids for large files.

## Development

`yarn test` runs the tests in Node.js.
`yarn test-browser` checks that the package works in browsers as it is published:
it bundles it with webpack and vite without configuring them for it,
and runs tests of both bundles in Chromium via [Playwright](https://playwright.dev/).
Other browsers can be tested once they are installed, such as via
`npx playwright install firefox webkit` and `yarn test-browser firefox webkit`.

CI tracks performance and bundle sizes, which are stored per branch on the `gh-pages` branch,
with alerts on regressions, and compared with their base commit in a comment on pull requests.
`node perf/scale.js measure` times writing, merging, indexing, opening, searching, scanning, matching bindings, counting,
and updating a generated dataset of a million triples, and `hdt-js create` from its N-Triples, after `yarn run build`.
It runs `hdt-js create` with the default number of threads and with one, and also measures its peak memory.
It also reads the dataset over simulated HTTP, and counts the requests and bytes, which do not vary between runs,
so that pull requests show any change in them.
`node test/browser/sizes.js measure` measures the sizes of bundles of the packed package with webpack and vite.

## License
This software is written by [Ruben Taelman](http://rubensworks.net/) with the help of Claude (every line of code has been validated by a human).

This code is released under the [MIT license](http://opensource.org/licenses/MIT).
