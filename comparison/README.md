# Comparison with other HDT implementations

This directory compares hdt.js with [hdt-cpp](https://github.com/rdfhdt/hdt-cpp), [hdt-java](https://github.com/rdfhdt/hdt-java), [qEndpoint](https://github.com/the-qa-company/qEndpoint) and the Rust crate [`hdt`](https://github.com/KonradHoeffner/hdt) in looking up triple patterns, opening files and creating them, on [WatDiv](https://dsg.uwaterloo.ca/watdiv/) datasets.
Its tools are not dependencies of hdt.js, so installing hdt.js does not install them.

## Running

With Docker, which builds hdt.js and all other tools:

```sh
docker build -f comparison/Dockerfile -t hdt-comparison .
docker run --rm -v "$PWD/comparison/work:/hdt.js/comparison/work" hdt-comparison bash -c '
  ./data.sh 1 10 100 300
  for rep in 1 2 3; do
    ./lookups.sh $rep watdiv100 watdiv300
    ./startup.sh $rep watdiv1 watdiv10 watdiv100 watdiv300
    ./create.sh $rep watdiv1 watdiv10 watdiv100 watdiv300
  done
  node summarize.js'
```

Without Docker, run `yarn install` in the root of this repository and `./setup.sh` here, which needs git, curl, a C++ toolchain with autotools, pkg-config, serd and zlib (hdt-cpp), a JDK and Maven (hdt-java, qEndpoint), Rust, and Boost with `/usr/share/dict/words` (WatDiv).
Generated files go to `work/`, and environment variables can change the paths in `common.sh`, such as to use tools that are already built.

| Script | |
| --- | --- |
| `setup.sh` | Builds hdt-cpp, downloads hdt-java and qEndpoint from Maven Central, installs the CLI of the `hdt` crate, and builds WatDiv and the runners |
| `data.sh <scale>...` | Generates WatDiv datasets, creates their HDT files and indexes with hdt-cpp, and samples patterns (`patterns.js`) |
| `lookups.sh <rep> <dataset>...` | Runs the patterns with the runners in `runners/`, which have the same arguments and output |
| `startup.sh <rep> <dataset>...` | Opens each HDT file |
| `create.sh <rep> <dataset>...` | Creates and indexes HDT files, and checks that they have the same triples |
| `summarize.js` | Prints the tables below |

## Versions

Lookups and startup were measured on hdt.js 24a347e, and creation on f354448, which changes how `hdt-js create` uses threads and nothing that reads files.
The others are hdt-cpp v1.3.3, hdt-java 3.0.10, qEndpoint 2.5.4 (`qendpoint-core`) and the `hdt` crate 0.8.0, with Node.js 24.22.3, OpenJDK 21.0.13 and Rust 1.97.0.

## Results

WatDiv 100, 300 and 1000 have 10.9, 32.8 and 109 million triples.
Each pattern shape has 200 patterns from random triples, except `?P?`, which has one pattern per predicate (86).
Numbers in parentheses are relative to hdt.js, where less than 1 is faster than hdt.js.

### Lookups with encoded terms

This is what query engines mostly need: the ids of the terms of each pattern (term lookups), and the ids of all matching triples, of which the runners sum the subject, predicate and object.
The times of the scans exclude term lookups.

| Dataset | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WatDiv 100 | 625 ms | 616 ms (0.99) | 634 ms (1.02) | 532 ms (0.85) | 795 ms (1.27) | 782 ms (1.25) |
| WatDiv 300 | 1.88 s | 1.81 s (0.97) | 2.11 s (1.12) | 1.67 s (0.89) | 2.38 s (1.27) | 2.38 s (1.27) |
| WatDiv 1000 | 6.09 s | 5.96 s (0.98) | 7.21 s (1.18) | 5.65 s (0.93) | 8.02 s (1.32) | not run |

Result counts and sums of ids agree across implementations and reps. With `matchBindings` and `encodedTerms: true`, which creates a binding of encoded terms per triple, hdt.js takes 2.66 s (4.2x) on WatDiv 100, 7.54 s (4.0x) on WatDiv 300, 24.6 s (4.0x) on WatDiv 1000, relative to its id scan with term lookups.

<details>
<summary>Per shape on WatDiv 100</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 24428 | 1.37 ms | 0.50 ms (0.37) | 0.86 ms (0.63) | 0.59 ms (0.43) | 1.84 ms (1.34) | 1.81 ms (1.32) |
| SP? | 14901 | 1.15 ms | 0.25 ms (0.22) | 0.51 ms (0.45) | 0.35 ms (0.31) | 1.03 ms (0.90) | 1.03 ms (0.89) |
| S?O | 200 | 1.39 ms | 0.44 ms (0.32) | 0.82 ms (0.59) | 0.75 ms (0.54) | 0.35 ms (0.25) | 0.36 ms (0.26) |
| SPO | 200 | 0.84 ms | 0.16 ms (0.19) | 0.35 ms (0.41) | 0.22 ms (0.26) | 0.18 ms (0.21) | 0.18 ms (0.21) |
| ?PO | 373407 | 8.98 ms | 4.37 ms (0.49) | 7.28 ms (0.81) | 6.98 ms (0.78) | 3.22 ms (0.36) | 3.23 ms (0.36) |
| ??O | 453960 | 30.5 ms | 7.21 ms (0.24) | 12.6 ms (0.41) | 12.7 ms (0.42) | 32.7 ms (1.07) | 32.5 ms (1.07) |
| ?P? | 10913935 | 581 ms | 603 ms (1.04) | 612 ms (1.05) | 510 ms (0.88) | 756 ms (1.30) | 743 ms (1.28) |
| **All** |  | **625 ms** | **616 ms** (0.99) | **634 ms** (1.02) | **532 ms** (0.85) | **795 ms** (1.27) | **782 ms** (1.25) |
| Term lookups |  | 2.86 ms | 1.30 ms (0.46) | 10.9 ms (3.82) | 9.12 ms (3.19) | 2.69 ms (0.94) | 2.55 ms (0.89) |
| Peak RSS |  | 205 MiB | 103 MiB | 228 MiB | 231 MiB | 365 MiB | 109 MiB |

</details>

<details>
<summary>Per shape on WatDiv 300</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 22745 | 1.25 ms | 0.62 ms (0.49) | 1.12 ms (0.90) | 0.68 ms (0.55) | 1.91 ms (1.53) | 1.96 ms (1.57) |
| SP? | 14794 | 1.10 ms | 0.28 ms (0.25) | 0.61 ms (0.55) | 0.37 ms (0.34) | 1.13 ms (1.03) | 1.12 ms (1.01) |
| S?O | 200 | 1.26 ms | 0.46 ms (0.36) | 1.01 ms (0.80) | 0.72 ms (0.57) | 0.48 ms (0.38) | 0.50 ms (0.39) |
| SPO | 200 | 0.90 ms | 0.17 ms (0.19) | 0.39 ms (0.43) | 0.30 ms (0.34) | 0.25 ms (0.28) | 0.24 ms (0.27) |
| ?PO | 903841 | 18.7 ms | 11.9 ms (0.64) | 17.7 ms (0.95) | 17.3 ms (0.93) | 7.33 ms (0.39) | 7.39 ms (0.40) |
| ??O | 1238394 | 81.6 ms | 21.8 ms (0.27) | 36.4 ms (0.45) | 35.8 ms (0.44) | 93.4 ms (1.14) | 93.3 ms (1.14) |
| ?P? | 32799405 | 1.77 s | 1.78 s (1.00) | 2.05 s (1.16) | 1.62 s (0.91) | 2.28 s (1.28) | 2.27 s (1.28) |
| **All** |  | **1.88 s** | **1.81 s** (0.97) | **2.11 s** (1.12) | **1.67 s** (0.89) | **2.38 s** (1.27) | **2.38 s** (1.27) |
| Term lookups |  | 3.70 ms | 1.87 ms (0.51) | 14.7 ms (3.96) | 10.3 ms (2.78) | 3.29 ms (0.89) | 3.33 ms (0.90) |
| Peak RSS |  | 316 MiB | 213 MiB | 351 MiB | 345 MiB | 1059 MiB | 331 MiB |

</details>

#### Per shape on WatDiv 1000

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 21214 | 1.40 ms | 0.72 ms (0.51) | 0.89 ms (0.63) | 0.69 ms (0.49) | 1.93 ms (1.37) |
| SP? | 13475 | 1.04 ms | 0.35 ms (0.34) | 0.72 ms (0.69) | 0.37 ms (0.36) | 1.06 ms (1.02) |
| S?O | 200 | 0.93 ms | 0.52 ms (0.56) | 1.11 ms (1.20) | 0.73 ms (0.78) | 0.53 ms (0.57) |
| SPO | 200 | 0.69 ms | 0.23 ms (0.33) | 0.52 ms (0.74) | 0.26 ms (0.37) | 0.29 ms (0.42) |
| ?PO | 2880983 | 48.6 ms | 33.5 ms (0.69) | 56.2 ms (1.16) | 56.3 ms (1.16) | 21.5 ms (0.44) |
| ??O | 3890629 | 249 ms | 70.2 ms (0.28) | 125 ms (0.50) | 124 ms (0.50) | 299 ms (1.20) |
| ?P? | 109160503 | 5.79 s | 5.85 s (1.01) | 7.02 s (1.21) | 5.46 s (0.94) | 7.69 s (1.33) |
| **All** |  | **6.09 s** | **5.96 s** (0.98) | **7.21 s** (1.18) | **5.65 s** (0.93) | **8.02 s** (1.32) |
| Term lookups |  | 3.96 ms | 2.59 ms (0.65) | 18.6 ms (4.69) | 11.5 ms (2.91) | 4.78 ms (1.21) |
| Peak RSS |  | 782 MiB | 592 MiB | 787 MiB | 749 MiB | 3098 MiB |

- `?P?` takes most of the time. There, hdt.js is as fast as hdt-cpp, qEndpoint is 6 to 12% faster, and hdt-java and the `hdt` crate are slower.
- Patterns with few results (`S??` to `SPO`) take 3 to 7 µs each in hdt.js, about 2 to 5 times as long as in hdt-cpp.
- `??O` takes about 4 times as long in hdt.js and the `hdt` crate as in hdt-cpp.

### Lookups with decoded terms

The same patterns, with each matching triple decoded to strings, of which the runners sum the lengths.
hdt.js decodes them to RDF/JS quads.

| Dataset | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WatDiv 100 | 4.37 s | 4.96 s (1.13) | 23.5 s (5.37) | 19.3 s (4.42) | 3.27 s (0.75) | 3.20 s (0.73) |
| WatDiv 300 | 14.3 s | 15.6 s (1.09) | 73.5 s (5.15) | 60.4 s (4.23) | 10.0 s (0.70) | 9.81 s (0.69) |
| WatDiv 1000 | 52.1 s | 59.1 s (1.14) | 236.0 s (4.53) | 201.1 s (3.86) | 37.6 s (0.72) | not run |

Result counts agree across implementations and reps.

<details>
<summary>Per shape on WatDiv 100</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 24428 | 11.9 ms | 10.0 ms (0.84) | 49.5 ms (4.16) | 46.2 ms (3.88) | 7.14 ms (0.60) | 6.85 ms (0.58) |
| SP? | 14901 | 5.98 ms | 5.91 ms (0.99) | 30.1 ms (5.03) | 28.5 ms (4.77) | 3.63 ms (0.61) | 3.63 ms (0.61) |
| S?O | 200 | 1.74 ms | 0.79 ms (0.45) | 10.6 ms (6.08) | 12.3 ms (7.06) | 1.06 ms (0.61) | 1.03 ms (0.59) |
| SPO | 200 | 1.40 ms | 0.47 ms (0.34) | 12.2 ms (8.67) | 11.4 ms (8.15) | 0.70 ms (0.50) | 0.70 ms (0.50) |
| ?PO | 373407 | 84.2 ms | 128 ms (1.53) | 611 ms (7.26) | 447 ms (5.31) | 62.2 ms (0.74) | 58.4 ms (0.69) |
| ??O | 453960 | 126 ms | 161 ms (1.28) | 741 ms (5.87) | 550 ms (4.36) | 115 ms (0.91) | 110 ms (0.87) |
| ?P? | 10913935 | 4.14 s | 4.65 s (1.12) | 22.1 s (5.32) | 18.2 s (4.40) | 3.08 s (0.74) | 3.02 s (0.73) |
| **All** |  | **4.37 s** | **4.96 s** (1.13) | **23.5 s** (5.37) | **19.3 s** (4.42) | **3.27 s** (0.75) | **3.20 s** (0.73) |
| Peak RSS |  | 373 MiB | 112 MiB | 717 MiB | 525 MiB | 376 MiB | 109 MiB |

</details>

<details>
<summary>Per shape on WatDiv 300</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 22745 | 11.4 ms | 11.2 ms (0.98) | 49.1 ms (4.31) | 44.5 ms (3.91) | 7.84 ms (0.69) | 8.01 ms (0.70) |
| SP? | 14794 | 6.06 ms | 6.53 ms (1.08) | 30.9 ms (5.09) | 28.7 ms (4.73) | 3.98 ms (0.66) | 3.99 ms (0.66) |
| S?O | 200 | 1.72 ms | 0.90 ms (0.52) | 11.2 ms (6.51) | 12.8 ms (7.45) | 1.19 ms (0.69) | 1.19 ms (0.69) |
| SPO | 200 | 1.58 ms | 0.59 ms (0.37) | 11.1 ms (7.03) | 12.1 ms (7.67) | 0.83 ms (0.53) | 0.82 ms (0.52) |
| ?PO | 903841 | 213 ms | 314 ms (1.48) | 1.48 s (6.97) | 1.13 s (5.30) | 144 ms (0.68) | 140 ms (0.66) |
| ??O | 1238394 | 365 ms | 450 ms (1.23) | 2.03 s (5.54) | 1.60 s (4.38) | 304 ms (0.83) | 301 ms (0.82) |
| ?P? | 32799405 | 13.7 s | 14.8 s (1.08) | 69.9 s (5.11) | 57.5 s (4.21) | 9.58 s (0.70) | 9.35 s (0.68) |
| **All** |  | **14.3 s** | **15.6 s** (1.09) | **73.5 s** (5.15) | **60.4 s** (4.23) | **10.0 s** (0.70) | **9.81 s** (0.69) |
| Peak RSS |  | 589 MiB | 299 MiB | 900 MiB | 764 MiB | 1056 MiB | 331 MiB |

</details>

#### Per shape on WatDiv 1000

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 21214 | 13.2 ms | 14.2 ms (1.08) | 45.1 ms (3.42) | 45.4 ms (3.44) | 9.54 ms (0.72) |
| SP? | 13475 | 6.93 ms | 7.38 ms (1.06) | 29.3 ms (4.23) | 31.8 ms (4.59) | 4.50 ms (0.65) |
| S?O | 200 | 2.07 ms | 1.11 ms (0.54) | 10.7 ms (5.19) | 14.1 ms (6.82) | 1.51 ms (0.73) |
| SPO | 200 | 1.58 ms | 0.78 ms (0.49) | 10.1 ms (6.40) | 12.2 ms (7.73) | 1.01 ms (0.64) |
| ?PO | 2880983 | 677 ms | 1.03 s (1.53) | 4.38 s (6.47) | 3.48 s (5.13) | 459 ms (0.68) |
| ??O | 3890629 | 1.17 s | 1.43 s (1.23) | 6.05 s (5.18) | 4.72 s (4.05) | 987 ms (0.84) |
| ?P? | 109160503 | 50.2 s | 56.7 s (1.13) | 225.5 s (4.49) | 192.8 s (3.84) | 36.2 s (0.72) |
| **All** |  | **52.1 s** | **59.1 s** (1.14) | **236.0 s** (4.53) | **201.1 s** (3.86) | **37.6 s** (0.72) |
| Peak RSS |  | 1291 MiB | 932 MiB | 1643 MiB | 1308 MiB | 3142 MiB |

- hdt-cpp takes 1.1 times as long as hdt.js, hdt-java and qEndpoint 4 to 5 times, and the `hdt` crate 0.7 times.

### Startup

Opening an HDT file and its index in a new process, and the memory in use after opening.

| Dataset | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WatDiv 1 | 7.80 ms, 63 MiB | 0.36 ms (0.05), 6 MiB | 225 ms (28.88), 65 MiB | 295 ms (37.81), 99 MiB | 11.3 ms (1.45), 6 MiB | 1.94 ms (0.25), 4 MiB |
| WatDiv 10 | 14.0 ms, 66 MiB | 0.61 ms (0.04), 7 MiB | 247 ms (17.71), 73 MiB | 314 ms (22.49), 101 MiB | 103 ms (7.38), 33 MiB | 14.2 ms (1.01), 15 MiB |
| WatDiv 100 | 17.6 ms, 71 MiB | 2.52 ms (0.14), 15 MiB | 265 ms (15.05), 78 MiB | 330 ms (18.73), 104 MiB | 1.02 s (57.79), 266 MiB | 139 ms (7.91), 109 MiB |
| WatDiv 300 | 25.0 ms, 80 MiB | 7.21 ms (0.29), 26 MiB | 327 ms (13.10), 94 MiB | 368 ms (14.72), 122 MiB | 3.24 s (129.68), 637 MiB | 434 ms (17.36), 330 MiB |
| WatDiv 1000 | 57.9 ms, 117 MiB | 24.5 ms (0.42), 50 MiB | 495 ms (8.56), 162 MiB | 550 ms (9.51), 171 MiB | 11.6 s (200.51), 1697 MiB | not run |

Starting and exiting the process adds, for WatDiv 1: hdt.js 66.2 ms, hdt-cpp 6.64 ms, hdt-java 74.7 ms, qEndpoint 99.9 ms, `hdt` crate 4.72 ms, `hdt` crate (cache) 5.06 ms.

The `hdt` crate opens slowly because each time it reads the whole file into memory and builds a wavelet matrix of the predicates and an object index, which it sorts on all cores. It does not read `.index.v1-1` files.
With its `cache` feature, `Hdt::read_from_path` writes these structures to `<file>.index.v1-rust-cache` on the first open and reads them afterwards, which makes opening 7 times as fast. The cache file is about as large as the HDT file.

### Creation

Creating an HDT file from N-Triples, and then its index, with each command line tool: `hdt-js create` (with 4 threads, the default on this machine, and with 1), hdt-cpp `rdf2hdt`, `RDF2HDT` of hdt-java and qEndpoint, and `hdt convert` of the `hdt` crate.
Their `-canonicalntfile` option uses a faster parser for canonical N-Triples, and `-disk` creates the file on disk to use less memory.
The index is created by `hdt-js index`, hdt-cpp `hdtSearch`, opening the file with hdt-java or qEndpoint, and for the `hdt` crate, writing its cache file.
CPU is user and system time.

<details>
<summary>WatDiv 1</summary>

| Configuration | Time (s) | CPU (s) | Peak RSS (MiB) | File (MB) | Index time (s) | Index RSS (MiB) | Index (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| hdt.js | 0.22 | 0.34 | 76 | 0.68 | 0.13 | 79 | 0.26 |
| hdt.js, 1 thread | 0.23 (1.02) | 0.33 | 77 | 0.68 | 0.13 | 78 | 0.26 |
| hdt-cpp | 0.24 (1.09) | 0.23 | 11 | 0.72 | 0.03 | 6 | 0.26 |
| hdt-java | 1.58 (7.09) | 3.09 | 257 | 0.71 | 0.39 | 80 | 0.26 |
| hdt-java, `-canonicalntfile` | 0.83 (3.71) | 1.23 | 139 | 0.71 | 0.39 | 79 | 0.26 |
| qEndpoint | 1.78 (8.00) | 3.49 | 225 | 0.71 | 0.47 | 107 | 0.26 |
| qEndpoint, `-canonicalntfile` | 0.61 (2.75) | 1.43 | 136 | 0.71 | 0.50 | 106 | 0.26 |
| qEndpoint, `-canonicalntfile -disk` | 1.65 (7.39) | 5.04 | 254 | 0.68 | 0.46 | 108 | 0.26 |
| `hdt` crate | 0.06 (0.25) | 0.15 | 11 | 0.68 | 0.02 | 7 | 0.47 |

</details>

<details>
<summary>WatDiv 10</summary>

| Configuration | Time (s) | CPU (s) | Peak RSS (MiB) | File (MB) | Index time (s) | Index RSS (MiB) | Index (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| hdt.js | 1.03 | 2.63 | 226 | 7.00 | 0.20 | 109 | 3.15 |
| hdt.js, 1 thread | 1.26 (1.23) | 1.50 | 140 | 7.00 | 0.20 | 108 | 3.15 |
| hdt-cpp | 2.61 (2.55) | 2.60 | 77 | 7.55 | 0.26 | 12 | 3.15 |
| hdt-java | 6.30 (6.14) | 9.14 | 601 | 7.54 | 0.80 | 125 | 3.15 |
| hdt-java, `-canonicalntfile` | 1.98 (1.93) | 3.62 | 496 | 7.54 | 0.79 | 126 | 3.15 |
| qEndpoint | 6.18 (6.01) | 8.82 | 614 | 7.54 | 0.86 | 153 | 3.15 |
| qEndpoint, `-canonicalntfile` | 1.99 (1.94) | 3.69 | 498 | 7.54 | 0.88 | 153 | 3.15 |
| qEndpoint, `-canonicalntfile -disk` | 6.32 (6.16) | 15.8 | 1315 | 7.00 | 0.87 | 157 | 3.15 |
| `hdt` crate | 0.55 (0.53) | 1.81 | 65 | 7.00 | 0.10 | 42 | 5.87 |

</details>

<details>
<summary>WatDiv 100</summary>

| Configuration | Time (s) | CPU (s) | Peak RSS (MiB) | File (MB) | Index time (s) | Index RSS (MiB) | Index (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| hdt.js | 7.55 | 20.5 | 572 | 72 | 0.94 | 270 | 38 |
| hdt.js, 1 thread | 14.8 (1.96) | 15.6 | 566 | 72 | 0.87 | 270 | 38 |
| hdt-cpp | 42.3 (5.60) | 42.2 | 599 | 78 | 3.42 | 82 | 38 |
| hdt-java | 52.9 (7.01) | 67.3 | 1474 | 78 | 6.14 | 302 | 38 |
| hdt-java, `-canonicalntfile` | 18.0 (2.38) | 23.9 | 2004 | 78 | 5.73 | 291 | 38 |
| qEndpoint | 55.3 (7.33) | 69.3 | 1535 | 78 | 4.90 | 325 | 38 |
| qEndpoint, `-canonicalntfile` | 17.5 (2.32) | 24.2 | 1931 | 78 | 4.77 | 320 | 38 |
| qEndpoint, `-canonicalntfile -disk` | 53.1 (7.04) | 114.3 | 3690 | 72 | 5.08 | 318 | 38 |
| `hdt` crate | 7.00 (0.93) | 24.1 | 440 | 72 | 1.04 | 295 | 69 |

</details>

#### WatDiv 300

| Configuration | Time (s) | CPU (s) | Peak RSS (MiB) | File (MB) | Index time (s) | Index RSS (MiB) | Index (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| hdt.js | 19.6 | 53.0 | 1200 | 225 | 2.37 | 576 | 119 |
| hdt.js, 1 thread | 44.3 (2.26) | 46.2 | 1320 | 225 | 2.40 | 583 | 119 |
| hdt-cpp | 213.9 (10.90) | 213.8 | 1460 | 237 | 14.7 | 244 | 119 |
| hdt-java | 160.7 (8.19) | 233.4 | 3518 | 237 | 19.9 | 475 | 119 |
| hdt-java, `-canonicalntfile` | 49.6 (2.53) | 73.0 | 3421 | 237 | 19.7 | 486 | 119 |
| qEndpoint | 164.3 (8.37) | 242.7 | 3603 | 237 | 17.1 | 524 | 119 |
| qEndpoint, `-canonicalntfile` | 50.9 (2.59) | 78.8 | 3480 | 237 | 15.7 | 512 | 119 |
| qEndpoint, `-canonicalntfile -disk` | out of disk space |  |  |  |  |  |  |
| `hdt` crate | 21.4 (1.09) | 70.0 | 1288 | 225 | 3.12 | 1148 | 222 |

hdt-cpp dumps the same triples in the same order from the files of all configurations: WatDiv 1: 104097 triples from 9 configurations; WatDiv 10: 1095190 triples from 9 configurations; WatDiv 100: 10913935 triples from 9 configurations; WatDiv 300: 32799405 triples from 8 configurations.

- hdt.js with 4 threads creates WatDiv 300 fastest, ahead of the `hdt` crate, which also uses all cores. With 1 thread, it takes 2.3 times as long.
- `-canonicalntfile` makes hdt-java and qEndpoint 3 times as fast, which then use about 3 times as much memory as hdt.js.
- hdt-cpp uses one thread and takes 11 times as long as hdt.js on WatDiv 300.

## Method and caveats

- One machine with 4 vCPUs and 16 GB of RAM, running one measurement at a time.
- The speed of the host drifted by 20 to 40% over hours, so each rep runs the implementations in another order. Lookups run 3 passes per process, of which the faster of passes 2 and 3 counts. Tables show the median of 3 reps.
- Input files are in the page cache of the OS before each run.
- For lookups and startup, all implementations read the same HDT files and `.index.v1-1` indexes, which hdt-cpp created for WatDiv 1 to 300 and hdt.js for WatDiv 1000.
- Patterns run one at a time on one thread.
- hdt.js uses its default cache settings: documents opened with `fromFile` share a page cache of 512 MiB or a quarter of the memory, whichever is larger. The JVMs use their default options. Peak RSS includes these caches.
- Startup times are measured within the process, so they exclude starting Node.js, the JVM or the binary, which the line below the table shows.
- hdt.js can also read HDT files over HTTP with range requests, which the others cannot, so that is not compared.
- The machine had about 1.3 GB of free disk space, so neither creation nor the `hdt` crate with its cache ran on WatDiv 1000, and qEndpoint with `-disk` ran out of space on WatDiv 300.
- WatDiv seeds its generator with the clock, so each run of `data.sh` generates slightly different datasets. The measured patterns were sampled like `patterns.js` does, but with another random number generator.
