# Rank directories

A `.ranks` file holds the rank directory of the bitmaps of an HDT file or of its index,
so that hdt.js can open large files without first reading their bitmaps.
It only contains counts, and no terms, triples or bits of the bitmaps, so it can always be generated again.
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
It is only read if a bitmap is paged.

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

## Benefits

- Opening reads the rank directory instead of the bitmaps, which is about 2,000 times smaller:
  4 bytes per 8 KiB of bitmap.
- This matters most over HTTP.
  Opening [LOD-a-lot](http://lod-a-lot.lod.labs.vu.nl/), with 28 billion triples,
  reads 6.6 GB of bitmaps in about 3 minutes without rank directories, and takes 2 to 3 seconds with them.
  For WatDiv, with 10.9 million triples and a `residentSize` of 64 KiB,
  opening reads 1.89 MB in 13 requests without rank directories, and 236 KB in 11 requests with them.
- Local files open faster too if their bitmaps are larger than `residentSize`, which is 1 GiB by default for them.

## Files

| File | Bitmaps | Written by |
| --- | --- | --- |
| `data.hdt.ranks` | Y and Z of the triples | `serializeRanks()` |
| `data.hdt.index.v1-1.ranks` | The object and predicate bitmaps of the index | `serializeIndexRanks()` |

`fromFile` and `fromUrl` use these files if they exist next to the HDT file and its index.
The `ranks` and `indexRanks` options give other sources instead, or `false` to use none.
`serializeIndexRanks()` needs an index that was read from a file or URL, rather than generated.
The [README](../README.md#large-files) shows how to make rank directories for files on servers that you can not write to.

## Format

All numbers are little-endian.
Counts and offsets are 64-bit floats, which hold integers exactly up to 2<sup>53</sup>, like JavaScript numbers.

| Bytes | Content |
| --- | --- |
| 8 | The magic number `HDTRANKS` |
| 1 | The format version, 1 |
| 8 | The number of bitmaps, as a float |
| | Per bitmap: |
| 8 | The offset of the bitmap's header in its HDT or index file, as a float |
| 8 | The number of bits, as a float |
| 4 | The CRC-32C that the HDT or index file stores after the bitmap's data, as an unsigned integer |
| 8 | The number of superblocks, as a float |
| 4 per superblock | The number of ones in the superblock, as an unsigned integer |
| | Finally: |
| 4 | The CRC-32C of all preceding bytes, as an unsigned integer |

A superblock is 2,048 words of 32 bits of the bitmap, so 65,536 bits, of which the last one may be partial.

## Validation

- A file with another magic number or version, or with a wrong CRC, is an error, instead of being ignored.
- Directories are matched to bitmaps by the offset of their header,
  and only used if their number of bits and their CRC equal those of the bitmap in its file,
  which costs a read of 4 bytes per bitmap.
  Otherwise, such as for the rank directory of an older version of a file, the bitmap is read as without rank directory.

## Example file

The rank directory of [`test/assets/synthetic.hdt`](../test/assets/synthetic.hdt), of 85 bytes:

```
0x00  48 44 54 52 41 4e 4b 53 01   HDTRANKS, version 1
0x09  00 00 00 00 00 00 00 40      2 bitmaps
      Bitmap Y
0x11  00 00 00 00 80 94 dd 40      header at offset 30290
0x19  00 00 00 00 00 ac a0 40      2134 bits
0x21  f4 35 f0 5b                  CRC-32C of its data
0x25  00 00 00 00 00 00 f0 3f      1 superblock
0x2d  90 01 00 00                  400 ones
      Bitmap Z
0x31  00 00 00 00 40 d9 dd 40      header at offset 30565
0x39  00 00 00 00 00 7c ab 40      3518 bits
0x41  08 17 2a 00                  CRC-32C of its data
0x45  00 00 00 00 00 00 f0 3f      1 superblock
0x4d  56 08 00 00                  2134 ones
0x51  67 54 45 38                  CRC-32C of all preceding bytes
```

Bitmap Y has a one per subject, and bitmap Z a one per pair of a subject and a predicate,
which are as many as the bits of bitmap Y.
