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

### Evaluating basic graph patterns

Triple patterns can be joined within the document, on term ids,
so that only the terms of the projected variables are created:

```typescript
const person = DF.variable('person');
const name = DF.variable('name');
for await (const [ personTerm, nameTerm ] of document.queryBgp([
  [ person, DF.namedNode('http://xmlns.com/foaf/0.1/knows'), DF.namedNode('http://example.org/alice') ],
  [ person, DF.namedNode('http://xmlns.com/foaf/0.1/name'), name ],
], [ person, name ])) {
  console.log(personTerm, nameTerm);
}
```

Patterns are ordered by their estimated number of solutions,
and each next pattern is joined by looking up the bound terms of a batch of solutions at once,
so that over HTTP, the parts of the file that a batch needs are read together.
A pattern with a constant predicate and object, of which the subject is bound, can instead be semi-joined:
its subjects are read once via the index, which over HTTP takes fewer round trips than looking up each subject.
Over HTTP, the first pattern is scanned while the statistics of the others are read,
and semi-joins that the plan likely needs are read in the background.
Solutions contain duplicates, as in SPARQL without `DISTINCT`.
Variables that occur once and are not projected are counted instead of enumerated.
A variable can not be both a predicate and a subject or object.
Projected variables that are not in the patterns are `undefined`.
The options of the third argument are documented by `IBgpOptions`.

### Querying with SPARQL

Documents are [RDF/JS sources](https://rdf.js.org/stream-spec/#source-interface), so they can be queried with [Comunica](https://comunica.dev/):

```typescript
import { QueryEngine } from '@comunica/query-sparql';

const engine = new QueryEngine();
const bindingsStream = await engine.queryBindings('SELECT * { ?s ?p ?o } LIMIT 10', { sources: [ document ] });
```

Documents also implement Comunica's extended RDF/JS source interface,
which lets Comunica obtain bindings, counts, nodes, and distinct terms directly.
Their `matchBgp` and `countBgp` let a query engine have a basic graph pattern of the default graph
evaluated and estimated by the document, as `queryBgp` does.
The evaluation of `matchBgp` starts right away, until its first solutions,
since an engine may wait for the estimate of `countBgp` before reading them.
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

Generating an index in memory needs about the size of the index and more, see [Limitations](#limitations).
If that would take more than `indexMemoryLimit` (default half of the memory available to the process,
which is that of the system, or the memory limit of a container if lower),
`fromFile` instead generates the index on disk when opening, in bounded memory, writes it to `<file>.index.v1-1`,
and reads it from there, as hdt-cpp's `mapIndexedHDT` does. If it can not be written, it is generated in memory.
`document.generateIndexFile(path, { memoryBudget })` does the same explicitly, for any document in Node.js.
It reads the triples in chunks, and sorts ranges of objects and predicates within the budget (default 1 GiB),
taking more passes over the triples for smaller budgets, and writes the result to its final positions.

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
and which is stored in a ranks file that can be written next to the HDT file and its index:

```typescript
import { writeFile } from 'node:fs/promises';

await writeFile('data.hdt.ranks', await document.serializeRanks());
await writeFile('data.hdt.index.v1-1.ranks', await document.serializeIndexRanks());
```

`fromFile` and `fromUrl` automatically use these files if they exist next to the HDT file.
`fromFile` only reads them if a bitmap is paged.
Entries that do not match the bitmaps, for example because the HDT file was replaced, are ignored,
in which case those bitmaps are read once when opening, as without a rank directory.
`serializeIndexRanks` requires the index to be read from a file or URL, not generated.

Ranks files also make reading over HTTP need fewer round trips, of which each costs the latency of the server:
- They contain the byte ranges that opening reads, which `fromUrl` reads in parallel,
  together with the ranks files and the start of the HDT file,
  instead of one after another as the structures of the file point to each other.
- Over HTTP, bitmaps that have a rank directory are read in pages whatever their size,
  so that opening reads none of their data.
- The ranks file of the HDT file contains a key of about every 64 KiB of each dictionary section,
  so that looking up a term reads the blocks between two keys at once, instead of searching in several rounds.
  These keys are only used if the HDT file is the one they were made for,
  which is checked via its size and the CRC of its start up to the end of its header.

For example, for [WatDiv](https://dsg.uwaterloo.ca/watdiv/) with 10.9 million triples (78 MB, with an index of 38 MB),
of which the ranks files are 10 KB and 1 KB,
opening it over HTTP needs 2 round trips instead of 10.
With 50 ms of latency and 100 Mbit/s, opening it and matching one triple pattern takes 0.3 to 0.7 seconds
instead of 0.9 to 2 seconds.

Over HTTP, every request also costs a round trip, which `fromUrl` assumes to cost as much as reading `readCost` bytes
(256 KiB by default, which is about 20 ms at 100 Mbit/s):
- A part of the file that was read in pages for as much as it would cost to read the rest of it,
  such as a bitmap, an array, or the text of a dictionary section, is read completely in one request,
  if it is at most 64 MiB and takes at most half of the cache.
  Reading a part in pages then costs at most about twice as much as reading it completely upfront would have.
  Larger parts are mostly read at random, so reading them completely would read much more than queries need.
  Bitmaps of which all pages are loaded are used as if they were loaded completely, which is faster.
- While a subject or object is located, the data that its search needs next is read along with it,
  if that costs less than another round trip.

`readCost: 0` disables both.

At most `maxRequests` requests (64 by default) are made at once to each file,
so that queries that need thousands of pages do not open as many connections, which servers may refuse.
Further reads wait, and waiting reads that are less than `readCost / maxRequests` bytes apart are joined into one request.
Browsers make at most 6 requests at once to servers over HTTP/1.1, and queue the others without joining them,
so `maxRequests: 6` is faster there.

For files on servers that you can not write to, rank directories can be kept locally,
and passed as the `ranks` and `indexRanks` options, such as `new ByteSourceFile('lod-a-lot.hdt.ranks')`.
For example, opening [LOD-a-lot](http://lod-a-lot.lod.labs.vu.nl/) over HTTP,
with 28 billion triples in 325.7 GB and an index of 236 GB,
reads 6.6 GB of bitmaps in about 3 minutes, and so does loading its index,
of which the rank directories are 3.2 MB each.
With them, opening takes 2 to 3 seconds, and triple patterns with an empty cache take 1.5 to 13 seconds,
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
Merges write the parts of their result to the same storage until it is complete,
so that the memory of the final merge does not grow with the size of the result.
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
The merged file is kept in memory until it is written, which for example takes 0.3 GiB for 11M triples of WatDiv,
unless a `storage` is given, such as `new ChunkStorageFile()` in Node.js, to which its parts are written meanwhile.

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
| `cacheSize` | 512 MiB | Maximum number of bytes of read pages to keep in memory. |
| `residentSize` | 1 GiB for `fromFile`, 64 MiB otherwise, or unlimited for buffers and `loadIntoMemory` | Bitmaps and dictionary block offsets of at most this many bytes are loaded completely when opening, and larger ones in pages when they are needed. |
| `ranks` | auto-discovered | A source of the rank directory of the bitmaps of the HDT file, or `false` to never read one. |
| `indexRanks` | auto-discovered | A source of the rank directory of the bitmaps of the index, or `false` to never read one. |
| `batchSize` | 4096 | Number of triples that are produced per batch. |
| `orderedBindings` | `true` for buffers and files with `syncReads`, `false` otherwise | If bindings are produced in the term order of their subject or predicate where possible, so that Comunica can merge-join them. Merge joins over documents that load data asynchronously, such as over HTTP, wait for data each time they skip ahead, which is usually slower. |

`fromFile` additionally accepts `loadIntoMemory` (default `false`),
`syncReads` (default `true`), which reads files synchronously, which is faster, but blocks the event loop while reading,
`writeIndex` (default `true`), which writes an index that is generated next to the file, if none was found or given,
`indexMemoryLimit` (default half of the memory available to the process), beyond which an index is generated on disk when opening,
and `indexMemoryBudget` (default 1 GiB), the memory for generating an index on disk.

`fromUrl` additionally accepts a custom `fetch` function, `headers`,
`readCost` (default 256 KiB), the cost of a request as a number of bytes,
and `maxRequests` (default 64), the maximum number of concurrent requests to each file,
as described under [Large files](#large-files).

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

#### Batching updates

Every update writes and synchronizes its files and publishes a generation,
so its cost hardly depends on how many quads it changes.
On a Linux VM with an SSD, an update of one quad of a dataset of 100,000 quads takes about 12 ms,
including the merges of small segments that updates cause,
while a single update that inserts 1,000 quads and deletes 1,000 others takes about 30 ms in total.
Streams of changes, such as the recent changes of Wikidata, are therefore best applied in batches,
for example once a second or every 10,000 changes,
in which only the last change of each quad is kept, since an update deletes its quads before it inserts its quads.
Concurrent updates are not combined, but run one after another, so batching is up to the caller.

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

Views share the data, caches, and index of their document, and behave like a file without the deleted triples,
including their counts.
Deletions are kept as sorted positions while they are sparse, so that their memory grows with their number,
and as a bitmap over all triples once more than 1 in 64 are deleted. Merging views with `catHdt` merges the remaining triples.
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

Merging HDT files loads the bitmaps of the inputs, and keeps the new id of every term of every input in memory,
which takes 4 bytes per term (8 beyond 2^31 terms), while the result is written to a `storage` if one is given.
Generating an index in memory keeps the index in memory, and reads the triples in chunks.
Besides the index, it needs the predicates of the triples, a position per object, and at most 1 GiB to sort,
which for the 1.25 billion triples of WDBench, with an index of 8 GB, peaks at 12 GB.
Generating it on disk, with `generateIndexFile` or by `fromFile` beyond `indexMemoryLimit`,
peaks at 2.9 GB for WDBench with the default budget of 1 GiB.

HDT files can contain equal literals multiple times, such as `"a"` and `"a"^^xsd:string`, or `"a"@en` and `"a"@EN`.
Like other HDT libraries, triple patterns produce these as separate results,
but nodes and distinct terms only produce them once.

### What JavaScript lacks

hdt.js is slower than hdt-cpp where JavaScript lacks the following, as measured on WatDiv, BSBM and WDBench:

- **Memory-mapped files.** JavaScript cannot map a file into memory, so hdt.js copies the pages it reads into
  its own cache, next to the copy in the cache of the operating system.
  Mapping files via a native addon made lookups up to 8 times faster once they touched more of WDBench than fits
  in that cache, with a third of the private memory.
- **Fast comparison of bytes.** Typed arrays have no native comparison like C's `memcmp` or `strcmp`,
  which compare 16 to 32 bytes per instruction with SIMD.
  `Buffer.compare` of Node.js is native, but calling it per comparison is 1.5 to 3 times slower than comparing
  bytes in JavaScript, and it does not return where the bytes differ.
  SIMD in JavaScript was abandoned for WebAssembly, which only works on its own memory.
  Even over one contiguous copy of the dictionary, finding the id of a string takes 2 to 4 times as long as in hdt-cpp.
- **Bit counting and 64-bit integers.** JavaScript has no instruction to count the ones of a word,
  which bitmaps need for rank and select, and no 64-bit integers other than the slow `BigInt`.
  Bitmaps are counted in WebAssembly when opening files, which is 4 times faster than in JavaScript,
  and positions beyond 2^32 need floating-point arithmetic instead of bit operations.

## Development

`yarn test` runs the tests in Node.js.
`yarn test-browser` checks that the package works in browsers as it is published:
it bundles it with webpack and vite without configuring them for it,
and runs tests of both bundles in Chromium via [Playwright](https://playwright.dev/).
Other browsers can be tested once they are installed, such as via
`npx playwright install firefox webkit` and `yarn test-browser firefox webkit`.

CI tracks performance and bundle sizes, which are stored per branch on the `gh-pages` branch,
with alerts on regressions, and compared with their base commit in a comment on pull requests.
`node perf/scale.js measure` times writing, merging, indexing, opening, searching, and updating
a generated dataset of a million triples, after `yarn run build`.
`node test/browser/sizes.js measure` measures the sizes of bundles of the packed package with webpack and vite.

## License
This software is written by [Ruben Taelman](http://rubensworks.net/).

This code is released under the [MIT license](http://opensource.org/licenses/MIT).
