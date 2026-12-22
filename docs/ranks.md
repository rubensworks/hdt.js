# Rank directories

A `.ranks` file holds the rank directory of the bitmaps of an HDT file or of its index,
so that hdt.js can open large files without first reading their bitmaps.
Since format version 2, it also holds the byte ranges that opening reads and sampled keys of the dictionary,
so that reading over HTTP needs fewer round trips.
It only contains counts, offsets and short prefixes of some terms, and no triples or bits of the bitmaps,
so it can always be generated again.
It is specific to hdt.js: it is not part of the HDT standard, and other HDT tools ignore it.

## Purpose

The triples of HDT and its index are encoded with sequences and bitmaps.
For example, sequence Y lists the predicates of all subjects, subject after subject,
and bitmap Y has a one at the last predicate of each subject.
Subjects are not stored, but follow from the positions of their predicates:

```
position    0   1   2   3   4   5
sequence Y  p1  p2  p1  p2  p3  p4
bitmap Y    0   1   1   0   0   1
subject     1   1   2   3   3   3
```

Bitmaps are searched with two operations:

- select(n) is the position of the n-th one, which leads from a subject to its positions.
  The predicates of subject 3 are at positions select(2) + 1 = 3 to select(3) = 5.
- rank(i) is the number of ones before position i, which leads from a position to its subject.
  The subject at position 4 is rank(4) + 1 = 3, which is how patterns with an unbound subject find their subjects.

Bitmap Z does the same for objects: it has a one at the last object of each position in sequence Y,
so of each pair of a subject and a predicate.

Both operations count ones, so they need to know how many ones each part of a bitmap contains.

Bitmaps of at most `residentSize` bytes are loaded completely when a document is opened,
and these counts are computed in memory.
Larger bitmaps are read in pages when they are needed, but the counts are still needed upfront,
so each paged bitmap is read completely once when the document is opened.
A rank directory stores exactly these counts, so the bitmaps no longer have to be read when opening.
Local files only read it if a bitmap is paged.
Over HTTP, where each request costs a round trip, bitmaps that have a rank directory are read in pages
whatever their size, so that opening reads none of their data.

## Example lookup

In WatDiv, the subject `<http://db.uwaterloo.ca/~galuc/wsdbm/Offer5383>` has id 30,000.
For the pattern `<…Offer5383> ?p ?o`, its predicates are in sequence Y after the 29,999th one of bitmap Y,
which has a one for the last predicate of each subject.

- The rank directory of bitmap Y starts with 12,065, 11,942 and 11,910 ones,
  so 24,007 ones come before superblock 2, and 35,917 before superblock 3.
  The 29,999th one is the 5,992nd of superblock 2, so only those 8 KiB of the 288 KB bitmap are read,
  which gives Y positions 163,953 to 163,958 for the 6 predicates of the subject.
- Likewise, its objects are in sequence Z after the 163,953rd one of bitmap Z, in its superblock 3,
  which gives Z positions 209,653 to 209,661 for the 9 objects of the subject.

Without rank directory, finding the 29,999th one needs the ones of all of bitmap Y before it,
which is why paged bitmaps are otherwise read completely when opening.

## Reading over HTTP

Opening a file reads its structures one after another, since each one points to the next,
and over HTTP each of these reads costs a round trip.
Version 2 adds two sections for this:

- The open ranges are the byte ranges that opening reads with default options.
  `fromUrl` fetches them in parallel, together with the `.ranks` files and the start of the HDT file.
  Ranges of the data of bitmaps that are loaded in pages are skipped.
- The samples are a key of about every 64 KiB of text of each dictionary section,
  so that looking up a term reads the blocks between two keys at once, instead of searching in several rounds.
  Each key is the shortest prefix of the first string of a sample that sorts after the last string before it.
  Samples are only used for files that are read asynchronously, such as over HTTP or with `syncReads: false`.

## Benefits

- Opening reads the rank directory instead of the bitmaps, which is about 2,000 times smaller:
  4 bytes per 8 KiB of bitmap.
- This matters most over HTTP.
  Opening [LOD-a-lot](http://lod-a-lot.lod.labs.vu.nl/), with 28 billion triples,
  reads 6.6 GB of bitmaps in about 3 minutes without rank directories, and takes 2 to 3 seconds with them.
  For WatDiv, with 10.9 million triples and a `residentSize` of 64 KiB,
  opening reads 1.89 MB in 14 requests without `.ranks` files, and 335 KB in 7 requests with them.
  With the default `residentSize`, opening it needs 2 round trips instead of 10.
- Local files open faster too if their bitmaps are larger than `residentSize`, which is 1 GiB by default for them.

## Files

| File | Contents | Written by |
| --- | --- | --- |
| `data.hdt.ranks` | Rank directories of bitmaps Y and Z, open ranges, and samples of the dictionary | `serializeRanks()` |
| `data.hdt.index.v1-1.ranks` | Rank directories of the object and predicate bitmaps of the index, and open ranges | `serializeIndexRanks()` |

`fromFile` and `fromUrl` use these files if they exist next to the HDT file and its index.
The `ranks` and `indexRanks` options give other sources instead, or `false` to use none.
`serializeIndexRanks()` needs an index that was read from a file or URL, rather than generated.
The [README](../README.md#large-files) shows how to make rank directories for files on servers that you can not write to.

## Format

All numbers are little-endian.
Counts and offsets are 64-bit floats, which hold integers exactly up to 2<sup>53</sup>, like JavaScript numbers.

A file starts with the magic number `HDTRANKS` (8 bytes) and the format version (1 byte),
and ends with the CRC-32C of all preceding bytes, as an unsigned integer (4 bytes).
In version 2, the bytes in between are sections, each of a tag (1 byte),
the length of its content as an unsigned integer (4 bytes), and its content.
Sections with an unknown tag are skipped, so that later versions can add sections.

| Tag | Section | Content |
| --- | --- | --- |
| 4 | File | The size of the HDT file, the length of its start up to the end of its header (floats), and the CRC-32C of that start (unsigned integer) |
| 1 | Directories | The number of bitmaps (float), followed by the rank directory of each bitmap |
| 2 | Open ranges | The number of ranges, followed by the start and end of each range, and the offset of the header of the bitmap of which it is data, or -1 (floats) |
| 3 | Samples | The number of dictionary sections, followed per section by the offset of its text, its number of strings, the length of its text, the number of blocks per sample, and the number of keys (floats), and each key as its length (unsigned 16-bit integer) and its bytes |

Only the `.ranks` file of an HDT file has the file and samples sections.

The rank directory of a bitmap is:

| Bytes | Content |
| --- | --- |
| 8 | The offset of the bitmap's header in its HDT or index file, as a float |
| 8 | The number of bits, as a float |
| 4 | The CRC-32C that the HDT or index file stores after the bitmap's data, as an unsigned integer |
| 8 | The number of superblocks, as a float |
| 4 per superblock | The number of ones in the superblock, as an unsigned integer |

A superblock is 2,048 words of 32 bits of the bitmap, so 65,536 bits, of which the last one may be partial.

Files of version 1, which earlier versions of hdt.js wrote, are still read.
They have no sections: the number of bitmaps and their rank directories directly follow the version.

## Validation

- A file with another magic number, a version other than 1 or 2, or a wrong CRC is invalid.
  Opening only fails on an invalid file if its rank directories are needed.
- Directories are matched to bitmaps by the offset of their header,
  and only used if their number of bits and their CRC equal those of the bitmap in its file,
  which costs a read of 4 bytes per bitmap.
  Otherwise, such as for the rank directory of an older version of a file, the bitmap is read as without rank directory.
- Samples are only used if the file section matches the HDT file,
  and if their dictionary section has the offset, length and number of strings of the section in the file.
- Open ranges are only fetched in advance, so ranges that do not match the file only cost reads.

## Example file

The `.ranks` file of [`test/assets/synthetic.hdt`](../test/assets/synthetic.hdt), of 541 bytes:

```
0x000  48 44 54 52 41 4e 4b 53 02   HDTRANKS, version 2
0x009  04 14 00 00 00               File section, 20 bytes
0x00e  00 00 00 00 a0 82 e2 40      file of 37909 bytes
0x016  00 00 00 00 00 f0 9a 40      header ends at byte 1724
0x01e  6e f4 83 6b                  CRC-32C of the first 1724 bytes
0x022  01 48 00 00 00               Directories section, 72 bytes
0x027  00 00 00 00 00 00 00 40      2 bitmaps
       Bitmap Y
0x02f  00 00 00 00 80 94 dd 40      header at offset 30290
0x037  00 00 00 00 00 ac a0 40      2134 bits
0x03f  f4 35 f0 5b                  CRC-32C of its data
0x043  00 00 00 00 00 00 f0 3f      1 superblock
0x04b  90 01 00 00                  400 ones
       Bitmap Z
0x04f  00 00 00 00 40 d9 dd 40      header at offset 30565
0x057  00 00 00 00 00 7c ab 40      3518 bits
0x05f  08 17 2a 00                  CRC-32C of its data
0x063  00 00 00 00 00 00 f0 3f      1 superblock
0x06b  56 08 00 00                  2134 ones
0x06f  02 f8 00 00 00               Open ranges section, 248 bytes
0x074  00 00 00 00 00 00 24 40      10 ranges
       ...
0x16c  03 a8 00 00 00               Samples section, 168 bytes
0x171  00 00 00 00 00 00 10 40      4 dictionary sections
       ...
0x219  d0 ef cb 3c                  CRC-32C of all preceding bytes
```

Bitmap Y has a one per subject, and bitmap Z a one per pair of a subject and a predicate,
which are as many as the bits of bitmap Y.
Two of the open ranges, from byte 0 to 16,392 and from 16,384 to 37,909, together cover the whole file,
so that opening this small file remotely fetches all of it at once.
Two others are the data of bitmaps Y and Z, and two the CRCs after that data.
The dictionary sections have no keys, since each has less than 64 KiB of text,
so that a lookup reads a whole section at once.
