# Counts files

A `.counts` file holds the number of distinct subjects and distinct objects of each predicate of an HDT file,
which query engines such as [Comunica](https://comunica.dev/) use to estimate the results of joins.
hdt.js writes it together with an index, and reads it next to local files and over HTTP.
It only contains counts, so it can always be generated again from the index.
This counts file is not part of the HDT standard, so other HDT tools will ignore it.

## Purpose

A join of `?x <p> ?y` with another pattern on `?y` has about as many results per value of `?y`
as `<p>` has triples per distinct object.
Without the number of distinct objects of `<p>`, an engine has to guess,
and can then for example choose a join order that is many times slower.

The number of distinct subjects of a predicate follows from the index,
which has a one in its predicate bitmap for each pair of a subject and a predicate, sorted by predicate.
The number of distinct objects does not:
it requires marking the objects of all triples of the predicate in the index and in the triples,
which takes time in the number of pairs of a subject and the predicate, and reads all of them.
For WatDiv with 108 million triples, counting the 1,000 distinct objects of the 2.4 million triples of `price`
the first time takes 3.3 seconds, and the 1 million distinct objects of the 45 million triples of `friendOf` 2.2 seconds.
Of 13 of its 86 predicates that were measured, 8 took more than 0.2 seconds,
while those with less than 25,000 triples took at most 16 ms.
Documents cache these counts, so they are only computed once while they are open.
Larger files take longer: for WatDiv with 10.9 million triples, `price` takes 121 ms.
So the first query over a large file that needs such a count is slower.
Documents that are not synchronous, such as over HTTP, do not count them at all,
since that would read all triples of the predicate.

A counts file stores these counts, so that they are looked up instead of counted.
Since index generation already sorts the triples by object and predicate,
it counts the distinct objects of each predicate as it goes,
so that writing the counts file takes no measurable time:
generating the index of WatDiv takes about 13 seconds with or without it.

## Files

| File | Contents | Written by |
| --- | --- | --- |
| `data.hdt.counts` | The distinct subjects and objects of each predicate | `serializeCounts()`, `fromFile` when it writes an index, `hdt-js index` and `hdt-js counts` |

`fromFile` and `fromUrl` use this file if it exists next to the HDT file.
The `counts` option gives another source instead, or `false` to use none.
`fromFile` writes it next to the HDT file when it writes a generated index there,
unless `writeCounts` is `false`, and `storeCounts` stores it in another way.

## Reading over HTTP

`fromUrl` fetches `<url>.counts` in parallel with the start of the HDT file, so it costs a request, but no round trip.
If the file does not exist, that request fails, and nothing else changes.

Engines ask for counts by the IRI of a predicate, so a document needs the id of each predicate.
Looking each one up over HTTP would cost round trips while planning a query,
so if a valid counts file is found, opening reads the whole predicate section of the dictionary,
if its text is at most `residentSize` bytes, and keeps the id of each predicate in memory.
For WatDiv with 108 million triples, these are 86 predicates in 1,091 bytes.
A [ranks file](ranks.md) that is written while the document has a counts file
includes this section in its open ranges, so that it is fetched in parallel with the rest of opening.

Remote documents only count the distinct subjects or objects of a bound predicate
of which the subject and object are not bound, in the default graph, which is what Comunica asks for.

## Benefits

- Local documents, and documents over HTTP, have the counts of each predicate from the moment they are opened,
  instead of after seconds of counting for large files, or never over HTTP.
- Over HTTP, with a round trip of 50 ms and 100 Mbit/s, the 20 queries of Comunica over WatDiv with 108 million triples,
  each on a newly opened document, take 156 to 160 instead of 172 to 173 seconds,
  and read 1.48 instead of 1.64 GB in 22,400 instead of 24,400 requests, since their join orders are better.
  The benefit is largest for S4, which takes 16.8 instead of 27.8 seconds,
  followed by C2 (13.0 instead of 16.9) and F4 (4.4 instead of 6.0).
  For smaller datasets, such as WatDiv with 10.9 million triples, BSBM, and LDBC, the total is about the same,
  with some queries faster and others slower.
- Opening over HTTP takes as long with a counts file as without one: 293 ms for this WatDiv with a round trip of 50 ms.
- The file is small: 16 bytes per predicate, plus 59 bytes, which is 1,435 bytes for WatDiv.

## Format

All numbers are little-endian.
Counts are 64-bit floats, which hold integers exactly up to 2<sup>53</sup>, like JavaScript numbers.

A file starts with the magic number `HDTCOUNT` (8 bytes) and the format version (1 byte),
and ends with the CRC-32C of all preceding bytes, as an unsigned integer (4 bytes).
The bytes in between are sections, each of a tag (1 byte),
the length of its content as an unsigned integer (4 bytes), and its content.
Sections with an unknown tag are skipped, so that later versions can add sections.

| Tag | Section | Content |
| --- | --- | --- |
| 1 | File | The size of the HDT file, the length of its start up to the end of its header (floats), and the CRC-32C of that start (unsigned integer), as in the file section of a ranks file |
| 2 | Predicates | The number of triples and the number of predicates, followed by the number of distinct subjects and distinct objects of each predicate, in the order of their ids (floats) |

## Validation

- A file with another magic number, a version other than 1, a wrong CRC, sections that do not end at the CRC,
  without file or predicates section, or with a predicates section of another length than its number of predicates,
  is invalid, and ignored.
- The counts are only used if the file section matches the HDT file,
  and if its number of triples and predicates equal those of the HDT file.
  Otherwise, such as for the counts file of an older version of the file, they are counted from the index as without counts file.
- Documents with deleted triples, such as those of datasets, do not use them, since they would no longer be exact.

## Example file

The `.counts` file of [`test/assets/edge.hdt`](../test/assets/edge.hdt), of 107 bytes:

```
0x000  48 44 54 43 4f 55 4e 54 01   HDTCOUNT, version 1
0x009  01 14 00 00 00               File section, 20 bytes
0x00e  00 00 00 00 00 a8 a0 40      file of 2132 bytes
0x016  00 00 00 00 00 f8 99 40      header ends at byte 1662
0x01e  07 6f 14 3d                  CRC-32C of the first 1662 bytes
0x022  02 40 00 00 00               Predicates section, 64 bytes
0x027  00 00 00 00 00 00 28 40      12 triples
0x02f  00 00 00 00 00 00 08 40      3 predicates
0x037  00 00 00 00 00 00 08 40      <http://ex.org/p1>: 3 distinct subjects
0x03f  00 00 00 00 00 00 08 40                          3 distinct objects
0x047  00 00 00 00 00 00 00 40      <http://ex.org/p2>: 2 distinct subjects
0x04f  00 00 00 00 00 00 18 40                          6 distinct objects
0x057  00 00 00 00 00 00 f0 3f      <http://ex.org/p3>: 1 distinct subject
0x05f  00 00 00 00 00 00 00 40                          2 distinct objects
0x067  cd 07 ee e8                  CRC-32C of all preceding bytes
```

The predicates are those of the dictionary, with ids 1 to 3 in the sort order of their IRIs.
`<http://ex.org/p2>` has 6 distinct objects, since `"x"` and `"x"^^xsd:string` are different strings in HDT.
