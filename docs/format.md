# The HDT format of hdt-cpp

This document describes, byte by byte, the HDT files that [hdt-cpp](https://github.com/rdfhdt/hdt-cpp) writes by default,
which are the files that hdt.js reads and writes, and their `.hdt.index.v1-1` index files.

**Status: draft.**
It was written from the code of hdt.js and checked against files that hdt-cpp wrote,
as [Verification](#verification) explains.
It has not been reviewed by the maintainers of hdt-cpp or hdt-java, and it has not been checked against files of hdt-java.
Where hdt-cpp and hdt.js behave differently, or where the behavior of hdt-cpp looks accidental,
this document says so, and [Open questions](#open-questions) lists what a final specification would have to decide.

## Contents

- [Scope](#scope)
- [Relation to the W3C Member Submission](#relation-to-the-w3c-member-submission)
- [Conventions](#conventions)
- [Building blocks](#building-blocks): VByte, checksums, control information, log sequences, bitmaps
- [HDT files](#hdt-files): global control information, header, dictionary, triples
- [Index files](#index-files)
- [Choices of hdt-cpp](#choices-of-hdt-cpp)
- [Open questions](#open-questions)
- [Verification](#verification)

## Scope

This document covers:

- the container of HDT files, with the global format `<http://purl.org/HDT/hdt#HDTv1>`;
- the header in N-Triples;
- the four-section dictionary `<http://purl.org/HDT/hdt#dictionaryFour>` with Plain Front Coding sections;
- bitmap triples `<http://purl.org/HDT/hdt#triplesBitmap>` in SPO order;
- index files `<http://purl.org/HDT/hdt#indexFoQ>`, which are stored next to HDT files with the extension `.index.v1-1`.

It does not cover other dictionaries, other triple orders, or other types of sequences and bitmaps,
which hdt-cpp and hdt-java can also read or write, nor compressed `.hdt.gz` files.
It also does not cover files that only hdt.js uses, such as [rank directories](ranks.md).

## Relation to the W3C Member Submission

HDT was published in 2011 as a [W3C Member Submission](https://www.w3.org/submissions/2011/SUBM-HDT-20110330/),
which is a proposal, not a W3C standard.
The submission introduced the concepts that this format still uses: a header, a dictionary of four sections,
and bitmap triples.
Its binary layout differs from the one that hdt-cpp writes, so hdt.js cannot read files that follow the submission:

| | W3C Member Submission | hdt-cpp |
|-|-|-|
| Control information | `$HDT`, a version in groups of 4 bits, 3 bits for the component, options as `property:value;` | `$HDT`, a type byte, a format IRI, properties as `key=value;`, a CRC-16 |
| Default dictionary | `hdt#dictionaryPlain`: strings ending with byte 2, IRIs in `<>` | `hdt#dictionaryFour`: sections with Plain Front Coding, IRIs without `<>` |
| Triples | bitmap triples, without a byte layout | bitmap triples, as described below |
| Global format and index | not defined | `hdt#HDTv1` and `.hdt.index.v1-1` |

## Conventions

- Numbers of a fixed size, which are the CRCs, are stored in little-endian order.
- Strings are encoded in UTF-8.
- Ids of terms start at 1. Positions in sequences, bitmaps and texts start at 0.
  "The `k`-th one" of a bitmap counts ones from 1.
- `bitsFor(n)` is the number of bits of the binary representation of `n`, with `bitsFor(0) = 0`,
  so `bitsFor(1) = 1`, `bitsFor(19) = 5`, and `bitsFor(255) = 8`.
- Byte order is the unsigned lexicographic order of bytes,
  in which a string comes before every longer string that starts with it.
  For UTF-8 strings, this is the order of their code points.
- `hdt#` abbreviates `http://purl.org/HDT/hdt#`.
- Bytes in examples are hexadecimal.

## Building blocks

### VByte

VBytes store the number of entries of log sequences and bitmaps, the three numbers in the header of a dictionary section,
and the lengths of shared prefixes of strings in dictionary sections.
A VByte stores 7 bits per byte, the least significant bits first.
Unlike LEB128, the high bit is set on the **last** byte, and is clear on all other bytes.

| Value | Bytes |
|-|-|
| 0 | `80` |
| 1 | `81` |
| 127 | `ff` |
| 128 | `00 81` |
| 300 | `2c 82` |

Writers use the shortest encoding, so a VByte never ends with `80` unless it is the single byte `80`.
Values fit in 64 bits, so a VByte has at most 10 bytes.

### Checksums

Three CRCs are used. Their parameters follow the
[catalogue of CRC algorithms](https://reveng.sourceforge.io/crc-catalogue/all.htm),
and the check value is the CRC of the 9 ASCII bytes `123456789`.

| CRC | Used for | Catalogue name | Polynomial | Initial value | Input and output reflected | Final XOR | Stored as | Check value |
|-|-|-|-|-|-|-|-|-|
| CRC-8 | headers of sequences, bitmaps and dictionary sections | CRC-8/SMBUS | `0x07` | `0x00` | no | `0x00` | 1 byte | `0xf4` |
| CRC-16 | control information | CRC-16/ARC | `0x8005` | `0x0000` | yes | `0x0000` | 2 bytes, little-endian | `0xbb3d` |
| CRC-32C | data of sequences, bitmaps and dictionary sections | CRC-32/ISCSI | `0x1edc6f41` | `0xffffffff` | yes | `0xffffffff` | 4 bytes, little-endian | `0xe3069283` |

The CRC-32C of an empty input is `00 00 00 00`.
Each CRC covers the bytes as they are stored, including any bits after the last entry.

### Control information

The global part, the header, the dictionary and the triples of an HDT file each start with control information,
and so does an index file:

| Field | Size | Content |
|-|-|-|
| Cookie | 4 bytes | `24 48 44 54`, which is `$HDT` |
| Type | 1 byte | 1: global, 2: header, 3: dictionary, 4: triples, 5: index |
| Format | variable | The format, in UTF-8, followed by a zero byte |
| Properties | variable | Properties, in UTF-8, followed by a zero byte |
| CRC | 2 bytes | CRC-16 of all bytes from the cookie up to and including the zero byte after the properties |

Each property is written as `key=value;`, with numbers in decimal and a `;` after every property, including the last.
Without properties, this field is only the zero byte.
Keys and values cannot contain `;` or zero bytes, and keys cannot contain `=`.
Readers accept properties in any order, and ignore properties that they do not know.
Readers reject a file in which the type or format of control information is not the one that this document gives for its place.

For example, the control information of bitmap triples, with the format `<http://purl.org/HDT/hdt#triplesBitmap>`
and the property `order=1`:

```
24 48 44 54                                      $HDT
04                                               type 4: triples
3c 68 74 74 70 ... 6d 61 70 3e 00                <http://purl.org/HDT/hdt#triplesBitmap>, zero byte
6f 72 64 65 72 3d 31 3b 00                       order=1;, zero byte
59 e9                                            CRC-16
```

### Log sequences

A log sequence stores `n` unsigned integers of `w` bits each:

| Field | Size | Content |
|-|-|-|
| Type | 1 byte | `01` |
| Bits per entry | 1 byte | `w`, from 0 to 64 |
| Number of entries | VByte | `n` |
| Header CRC | 1 byte | CRC-8 of the previous fields |
| Data | `ceil(w * n / 8)` bytes | The entries |
| Data CRC | 4 bytes | CRC-32C of the data |

The data is a stream of bits in which entry `i` occupies bits `i * w` to `i * w + w - 1`,
with its least significant bit first, and bit `j` of the stream is bit `j mod 8` of byte `floor(j / 8)`,
where bit 0 is the least significant bit of a byte.
This is the same as packing the entries into 64-bit little-endian words, and storing only the bytes that hold entries.

Readers ignore the bits after the last entry, which hdt-cpp does not always set to zero.
A sequence with `w = 0` or `n = 0` has no data bytes.

For example, the entries 0 and 19 with 5 bits each are the bits `00000` and `11001`, least significant first,
which are stored as the bytes `60 02`.

### Bitmaps

A bitmap stores `n` bits:

| Field | Size | Content |
|-|-|-|
| Type | 1 byte | `01` |
| Number of bits | VByte | `n` |
| Header CRC | 1 byte | CRC-8 of the previous fields |
| Data | `ceil(n / 8)` bytes, or 1 byte with value `00` if `n = 0` | The bits |
| Data CRC | 4 bytes | CRC-32C of the data |

Bit `i` is bit `i mod 8` of byte `floor(i / 8)` of the data, where bit 0 is the least significant bit of a byte.
Readers ignore the bits after the last bit.

## HDT files

An HDT file consists of these parts, in this order, without anything between or after them:

1. the global control information;
2. the header: its control information, followed by its text;
3. the dictionary: its control information, followed by four sections;
4. the triples: their control information, followed by two bitmaps and two log sequences.

### Global control information

| Field | Value |
|-|-|
| Type | 1 |
| Format | `<http://purl.org/HDT/hdt#HDTv1>` |
| Properties | none written by hdt-cpp or hdt.js |

### Header

The header is an RDF graph in N-Triples that describes the file.
Its control information has type 2, the format `ntriples`, and the property `length`,
which is the number of bytes of the text that follows.
The text has no checksum.
Readers need the `length` property to find the dictionary, but they do not need the text:
every number that is needed to read the file is also stored in the dictionary and the triples.

hdt-cpp writes these triples, each on a line that ends with a line feed, including the last,
where `<dataset>` is the base IRI given at conversion, and the blank node labels are always the same:

```
<dataset> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <http://purl.org/HDT/hdt#Dataset> .
<dataset> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <http://rdfs.org/ns/void#Dataset> .
<dataset> <http://rdfs.org/ns/void#triples> "T" .
<dataset> <http://rdfs.org/ns/void#properties> "P" .
<dataset> <http://rdfs.org/ns/void#distinctSubjects> "S" .
<dataset> <http://rdfs.org/ns/void#distinctObjects> "O" .
<dataset> <http://purl.org/HDT/hdt#statisticalInformation> _:statistics .
<dataset> <http://purl.org/HDT/hdt#publicationInformation> _:publicationInformation .
<dataset> <http://purl.org/HDT/hdt#formatInformation> _:format .
_:format <http://purl.org/HDT/hdt#dictionary> _:dictionary .
_:format <http://purl.org/HDT/hdt#triples> _:triples .
_:dictionary <http://purl.org/dc/terms/format> <http://purl.org/HDT/hdt#dictionaryFour> .
_:dictionary <http://purl.org/HDT/hdt#dictionarynumSharedSubjectObject> "H" .
_:dictionary <http://purl.org/HDT/hdt#dictionarymapping> "1" .
_:dictionary <http://purl.org/HDT/hdt#dictionarysizeStrings> "a size" .
_:dictionary <http://purl.org/HDT/hdt#dictionaryblockSize> "16" .
_:triples <http://purl.org/dc/terms/format> <http://purl.org/HDT/hdt#triplesBitmap> .
_:triples <http://purl.org/HDT/hdt#triplesnumTriples> "T" .
_:triples <http://purl.org/HDT/hdt#triplesOrder> "SPO" .
_:statistics <http://purl.org/HDT/hdt#originalSize> "the size of the input in bytes" .
_:statistics <http://purl.org/HDT/hdt#hdtSize> "a size" .
_:publicationInformation <http://purl.org/dc/terms/issued> "2026-11-13T10:04:00+00:00" .
```

With the numbers of strings of the [dictionary sections](#sections-and-ids), `T` is the number of triples,
`P` is `predicates`, `S` is `shared + subjects`, `O` is `shared + objects`, and `H` is `shared`.
All values are literals without a datatype.

hdt.js writes the same triples, except that it omits `hdt#originalSize`,
and that its `hdt#dictionarysizeStrings` and `hdt#hdtSize` have other values, as [Open questions](#open-questions) explains.

### Dictionary

The dictionary maps terms to ids.
Its control information has type 3, the format `<http://purl.org/HDT/hdt#dictionaryFour>`, and the properties:

| Property | Value |
|-|-|
| `mapping` | `1`, the assignment of ids that this section describes |
| `sizeStrings` | The sum of the lengths in bytes of all strings of the four sections, each counted in full and not front-coded, without their zero bytes |

The control information is followed by four [Plain Front Coding sections](#plain-front-coding-sections),
in this order: shared, subjects, predicates, objects.

#### Terms as strings

Each term is stored as a string:

| Term | String |
|-|-|
| IRI | The IRI, without `<>` and without escapes, such as `http://example.org/a` |
| Blank node | `_:` followed by the label, such as `_:b1` |
| Literal without a datatype or language tag in the input | `"`, the lexical form, `"`, such as `"abc"` |
| Literal with a language tag | `"`, the lexical form, `"@`, the language tag, such as `"abc"@en` |
| Literal with a datatype | `"`, the lexical form, `"^^<`, the datatype IRI, `>`, such as `"1"^^<http://www.w3.org/2001/XMLSchema#integer>` |

hdt-cpp stores literals as they are written in its input.
So `"abc"^^<http://www.w3.org/2001/XMLSchema#string>` is stored with its datatype, as a different string than `"abc"`,
and language tags keep their case.
hdt.js stores literals of type `xsd:string` without their datatype, and language tags in lowercase.
[Open questions](#open-questions) discusses this.

Lexical forms are stored without N-Triples escapes, so they can contain quotes, backslashes, newlines and tabs as they are.
IRIs cannot contain `"`, since RDF IRIs follow RFC 3987, and language tags cannot contain `"` either,
so a reader finds the end of a lexical form at the last `"` of the string.
A string that starts with `"` is a literal, a string that starts with `_:` is a blank node, and any other string is an IRI.
hdt.js also reads datatypes that are not enclosed in `<>`, such as `"1"^^http://www.w3.org/2001/XMLSchema#integer`.

#### Sections and ids

Each subject and object is in exactly one of the shared, subjects and objects sections,
and each predicate is in the predicates section, whether or not it is also a subject or object:

| Section | Terms | Ids |
|-|-|-|
| Shared | Terms that are both subjects and objects | Subject and object ids 1 to `shared` |
| Subjects | Other subjects | Subject ids `shared + 1` to `shared + subjects` |
| Predicates | All predicates | Predicate ids 1 to `predicates` |
| Objects | Other objects, including all literals | Object ids `shared + 1` to `shared + objects` |

Here `shared`, `subjects`, `predicates` and `objects` are the numbers of strings of the sections.
So a shared term has the same id as subject and as object, and a term that is a predicate and a subject has two ids.
The strings of each section are sorted in byte order, without duplicates.
The string at position `j` of a section has id `j + 1`, plus `shared` in the subjects and objects sections.
The dictionary only holds terms that occur in the triples.

#### Plain Front Coding sections

A section stores its sorted strings in blocks of `blockSize` strings, which is 16 in files of hdt-cpp and hdt.js:

| Field | Size | Content |
|-|-|-|
| Type | 1 byte | `02` |
| Number of strings | VByte | `numStrings` |
| Length of the text | VByte | `textLength`, the number of bytes of the text |
| Block size | VByte | `blockSize` |
| Header CRC | 1 byte | CRC-8 of the previous fields |
| Block offsets | log sequence | `numBlocks + 1` entries, where `numBlocks = ceil(numStrings / blockSize)` |
| Text | `textLength` bytes | The strings |
| Text CRC | 4 bytes | CRC-32C of the text |

Block `b` holds the strings at positions `b * blockSize` to `b * blockSize + blockSize - 1`.
Entry `b` of the block offsets is the position in the text where block `b` starts,
and the last entry is `textLength`.
hdt-cpp and hdt.js store the block offsets with `bitsFor(textLength)` bits per entry.

In the text, the first string of a block is stored completely, followed by a zero byte.
Each other string of the block is stored as a VByte of the length in bytes of its longest common prefix with the previous string,
followed by its remaining bytes, followed by a zero byte.
That prefix can be the whole previous string, and it can end within a character.
Strings cannot contain zero bytes.

For example, a section with the strings `http://ex.org/a` and `http://ex.org/b`:

```
02 82 93 90 d6                                   type 2, 2 strings, 19 bytes of text, blocks of 16, CRC-8
01 05 82 ad  60 02  23 22 c6 90                  block offsets 0 and 19, with 5 bits each
68 74 74 70 3a 2f 2f 65 78 2e 6f 72 67 2f 61 00  http://ex.org/a, zero byte
8e 62 00                                         14 shared bytes, b, zero byte
e3 ac ac 91                                      CRC-32C of the text
```

An empty section is `02 80 80 90 68`, followed by the block offsets `01 00 81 e5 00 00 00 00`,
which have one entry of 0 bits, followed by no text and its CRC `00 00 00 00`.

### Triples

The triples are stored in SPO order as two levels of lists, as in this example of 4 triples:

```
triples      (1 1 1) (1 1 2) (1 2 3) (2 1 2)
position     0 1 2             positions of sequence Y, which are pairs of a subject and a predicate
sequence Y   1 2 1             the predicates of each subject
bitmap Y     0 1 1             a one at the last predicate of each subject
sequence Z   1 2 3 2           the objects of each pair
bitmap Z     0 1 1 1           a one at the last object of each pair
```

The control information of the triples has type 4, the format `<http://purl.org/HDT/hdt#triplesBitmap>`,
and the property `order` with the value `1`, which is SPO.
It is followed by bitmap Y, bitmap Z, sequence Y, and sequence Z, in this order.

Without triples, both sequences have no entries, and both bitmaps have a single bit, which is one.
The rest of this section is about files with at least one triple.

- Sequence Y holds predicate ids, and bitmap Y has as many bits as sequence Y has entries.
- Subjects are not stored. The predicates of subject `s` start at position 0 of sequence Y if `s = 1`,
  and otherwise just after the `(s - 1)`-th one of bitmap Y, and they end at its `s`-th one.
  Position `y` of sequence Y is the pair of that subject and the predicate at position `y`.
- Sequence Z holds object ids, one per triple, and bitmap Z has as many bits as sequence Z has entries.
  The objects of the pair at position `y` start at position 0 of sequence Z if `y = 0`,
  and otherwise just after the `y`-th one of bitmap Z, and they end at its `(y + 1)`-th one.

The triples satisfy these conditions:

- the entries of sequence Y are from 1 to `predicates`, and the entries of sequence Z are from 1 to `shared + objects`;
- every subject id from 1 to `shared + subjects` has at least one triple,
  so bitmap Y has `shared + subjects` ones;
- every predicate id and every object id occurs in at least one triple;
- bitmap Z has as many ones as sequence Y has entries;
- the last bit of each bitmap is one;
- the predicates of a subject are in strictly ascending order, and so are the objects of a pair,
  so the triples are a set, and writers remove duplicate triples.

The number of triples is the number of entries of sequence Z.
hdt-cpp and hdt.js store sequence Y with `bitsFor(predicates)` bits per entry,
and sequence Z with `bitsFor(number of triples)` bits per entry,
which is never less than `bitsFor(shared + objects)`, since every object occurs in a triple.

## Index files

An index file adds the lists that patterns without a subject need:
which positions of sequence Y have a given predicate, and which have a given object.
It is stored next to its HDT file, with `.index.v1-1` appended to the name, such as `data.hdt.index.v1-1`.

An index file starts with control information, without global control information before it.
That control information has type 5, the format `<http://purl.org/HDT/hdt#indexFoQ>`, and the properties:

| Property | Value |
|-|-|
| `numTriples` | The number of triples of the HDT file, which readers check |
| `order` | `1`, SPO |

It is followed by these five structures, in this order, and nothing after them:

| Structure | Type | Entries |
|-|-|-|
| Object bitmap | bitmap | One bit per triple, with a one at the last entry of each object in the object sequence |
| Object sequence | log sequence | One entry per triple: per object, the positions `y` of sequence Y of its triples, sorted by the predicate at position `y` of sequence Y, and then by `y` |
| Predicate bitmap | bitmap | One bit per entry of sequence Y, with a one at the last entry of each predicate in the predicate sequence |
| Predicate sequence | log sequence | One entry per entry of sequence Y: per predicate, the positions of sequence Y that have it, in ascending order |
| Predicate counts | log sequence | One entry per predicate: its number of triples |

Objects and predicates are listed in the order of their ids, and are delimited like the lists of the triples:
the entries of object `o` start at position 0 if `o = 1`, and otherwise just after the `(o - 1)`-th one
of the object bitmap, and they end at its `o`-th one, and likewise for predicates.
hdt-cpp and hdt.js store both sequences of positions with `bitsFor(entries of sequence Y)` bits per entry,
and the predicate counts with `bitsFor(largest count)` bits per entry.

For the example of 4 triples above, the positions of sequence Y are 0 for the pair (1 1), 1 for (1 2), and 2 for (2 1),
so the index is:

```
object bitmap        1 0 1 1         object 1 at position 0, object 2 at positions 0 and 2, object 3 at position 1
object sequence      0 0 2 1
predicate bitmap     0 1 1           predicate 1 at positions 0 and 2, predicate 2 at position 1
predicate sequence   0 2 1
predicate counts     3 1             predicate 1 in 3 triples, predicate 2 in 1 triple
```

For a file without triples, hdt.js writes both bitmaps with 0 bits, and the three sequences with no entries and 0 bits per entry.
It is not known what hdt-cpp writes in that case.

## Choices of hdt-cpp

Writers produce the same bytes as hdt-cpp, apart from the header and the bits after the last entry of log sequences,
and so their CRC-32C, if they make the same choices as hdt-cpp:

- the properties of control information in the order of the tables above:
  `mapping=1;sizeStrings=n;` for the dictionary, and `numTriples=n;order=1;` for the index, where `n` is a number;
- blocks of 16 strings in dictionary sections;
- the numbers of bits per entry that the sections above give;
- a single bit with value one in each bitmap of the triples if there are no triples.

Readers accept other numbers of bits, as long as the entries fit, and other block sizes.

## Open questions

These are the questions that a final specification would have to decide.

1. **Literals of type `xsd:string` with an explicit datatype.**
   hdt-cpp stores `"x"^^<http://www.w3.org/2001/XMLSchema#string>` as written in its input,
   so a file can contain both `"x"` and that string, although they are the same RDF term.
   hdt.js always writes `"x"`, and finds both forms when it searches.
2. **Case of language tags.**
   hdt-cpp keeps the case of language tags, so `"hallo"@nl-BE` and `"hallo"@nl-be` can both be in a file.
   hdt.js writes language tags in lowercase.
   Since strings are compared bytewise, a reader cannot find a literal if it does not use the same case.
3. **Bits after the end.**
   hdt-cpp does not always set the bits after the last entry of a log sequence to zero,
   so files with the same content can differ in those bits and in the CRC-32C of their data.
   In the files that were checked, this did not happen in bitmaps.
   Should writers be required to set them to zero?
4. **Header statistics.**
   The values of `hdt#hdtSize` and `hdt#dictionarysizeStrings` that hdt-cpp writes do not match the file:
   for a file of 1961 bytes with one triple, hdt-cpp writes an `hdt#hdtSize` of 808,
   and an `hdt#dictionarysizeStrings` of 582, while the `sizeStrings` property of its dictionary is 45.
   hdt.js writes the size of the file and the `sizeStrings` property.
   Should the header be informative only, or define these values?
5. **No checksum on the header.**
   Changes to the text of the header cannot be detected, unless they change its length.
6. **Zero characters in literals.**
   N-Triples allows a literal to contain U+0000, as `\u0000`, but strings in dictionary sections end with a zero byte.
7. **RDF 1.2.**
   hdt.js writes literals with a base direction as `"abc"@en--ltr`, which hdt-cpp would read as the language tag `en--ltr`.
   Triple terms cannot be stored.
   A new dictionary format would let readers reject files that they cannot read, instead of misreading them.
8. **Strictness of readers.**
   hdt.js does not check the `mapping` property, accepts any global format that starts with `<http://purl.org/HDT/hdt#HDTv1`,
   checks the format but not the type of the header, dictionary and triples,
   and accepts VBytes that are longer than needed and a missing `;` after the last property.
   Which of these should readers reject?
9. **Limits.**
   Entries of log sequences and VBytes can have 64 bits, but hdt.js reads at most 53 bits,
   since JavaScript numbers are exact up to 2^53.
10. **Empty files.**
    No index of a file without triples by hdt-cpp was available to check.
11. **hdt-java.**
    This draft has not been checked against files of hdt-java.

## Verification

This draft was written from the code of hdt.js, which reads the files of hdt-cpp and writes files of which the dictionary
and triples are identical to those of hdt-cpp for the same input, apart from the differences above.
The examples of bytes in this document were produced with hdt.js.

To check that the description is complete, a parser was written from this document alone, without the code of hdt.js.
It decoded the 6 HDT files and 4 index files that hdt-cpp wrote for the tests of hdt.js,
and 4 HDT files and 3 index files that hdt.js wrote for the same data, with all CRCs and conditions met,
and every file read exactly to its end.
Its dictionaries and the results of 1004 triple patterns were identical to those of hdt-cpp,
and the order in which hdt-cpp returns triples for patterns with only an object follows from the object sequence.
Encoding the decoded files again with the choices above gave the bytes of hdt-cpp,
apart from the bits after the last entry of 6 log sequences.

These cases did not occur in the files that were checked:
shared prefixes that end within a character, IRIs with escapes, block sizes other than 16, entries of 64 bits,
bitmaps with 0 bits from hdt-cpp, and datatypes without `<>`.
