# Comparison with other HDT implementations

This directory compares hdt.js with [hdt-cpp](https://github.com/rdfhdt/hdt-cpp), [hdt-java](https://github.com/rdfhdt/hdt-java), [qEndpoint](https://github.com/the-qa-company/qEndpoint) and the Rust crate [`hdt`](https://github.com/KonradHoeffner/hdt) in looking up triple patterns, opening files and creating them, on [WatDiv](https://dsg.uwaterloo.ca/watdiv/) datasets.

## Running

With Docker:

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

The versions are hdt.js at commit b98cbfa for lookups and startup and 0.2.0 for creation, hdt-cpp v1.3.3, hdt-java 3.0.10, qEndpoint 2.5.4 (`qendpoint-core`) and the `hdt` crate 0.8.0, with Node.js 24.22.3, OpenJDK 21.0.13 and Rust 1.97.0.

## Results

WatDiv 100, 300 and 1000 have 10.9, 32.8 and 109 million triples.
Each pattern shape has 200 patterns from random triples, except `?P?`, which has one pattern per predicate (86).
Numbers in parentheses are relative to hdt.js, where less than 1 is faster than hdt.js.

### Lookups with encoded terms

Encoded terms are what query engines typically rely on:

| Dataset | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WatDiv 100 | 550 ms | 762 ms (1.38) | 881 ms (1.60) | 700 ms (1.27) | 1.05 s (1.90) | 1.02 s (1.86) |
| WatDiv 300 | 1.66 s | 2.19 s (1.32) | 2.80 s (1.69) | 2.17 s (1.31) | 3.16 s (1.91) | 3.18 s (1.92) |
| WatDiv 1000 | 5.57 s | 7.40 s (1.33) | 9.35 s (1.68) | 7.10 s (1.27) | 10.8 s (1.94) | 10.6 s (1.90) |

Result counts and sums of ids agree across implementations and reps. With `matchBindings` and `encodedTerms: true`, which creates a binding of encoded terms per triple, hdt.js takes 2.87 s (5.2x) on WatDiv 100, 8.63 s (5.2x) on WatDiv 300, 28.2 s (5.1x) on WatDiv 1000, relative to its id scan with term lookups.

<details>
<summary>Per shape on WatDiv 100</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 24428 | 1.08 ms | 0.67 ms (0.62) | 0.96 ms (0.89) | 0.70 ms (0.65) | 2.31 ms (2.14) | 2.27 ms (2.10) |
| SP? | 14901 | 0.51 ms | 0.36 ms (0.70) | 0.61 ms (1.20) | 0.46 ms (0.90) | 1.34 ms (2.61) | 1.34 ms (2.62) |
| S?O | 200 | 0.59 ms | 0.60 ms (1.01) | 1.03 ms (1.73) | 0.89 ms (1.50) | 0.46 ms (0.77) | 0.46 ms (0.77) |
| SPO | 200 | 0.40 ms | 0.23 ms (0.58) | 0.48 ms (1.19) | 0.29 ms (0.72) | 0.22 ms (0.54) | 0.22 ms (0.54) |
| ?PO | 373407 | 9.60 ms | 5.88 ms (0.61) | 9.11 ms (0.95) | 9.99 ms (1.04) | 4.20 ms (0.44) | 4.23 ms (0.44) |
| ??O | 453960 | 18.7 ms | 9.46 ms (0.50) | 16.4 ms (0.88) | 17.2 ms (0.92) | 42.4 ms (2.26) | 42.6 ms (2.28) |
| ?P? | 10913935 | 519 ms | 745 ms (1.43) | 853 ms (1.64) | 670 ms (1.29) | 997 ms (1.92) | 970 ms (1.87) |
| **All** |  | **550 ms** | **762 ms** (1.38) | **881 ms** (1.60) | **700 ms** (1.27) | **1.05 s** (1.90) | **1.02 s** (1.86) |
| Term lookups |  | 5.19 ms | 1.58 ms (0.30) | 13.1 ms (2.53) | 11.8 ms (2.28) | 2.84 ms (0.55) | 2.76 ms (0.53) |
| Peak RSS |  | 202 MiB | 67 MiB | 188 MiB | 194 MiB | 404 MiB | 109 MiB |

</details>

<details>
<summary>Per shape on WatDiv 300</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 22745 | 0.92 ms | 0.76 ms (0.82) | 1.18 ms (1.28) | 0.89 ms (0.97) | 2.36 ms (2.57) | 2.35 ms (2.57) |
| SP? | 14794 | 0.68 ms | 0.38 ms (0.56) | 0.83 ms (1.23) | 0.49 ms (0.73) | 1.40 ms (2.08) | 1.43 ms (2.12) |
| S?O | 200 | 0.62 ms | 0.62 ms (1.00) | 1.25 ms (2.01) | 1.11 ms (1.80) | 0.53 ms (0.86) | 0.53 ms (0.85) |
| SPO | 200 | 0.38 ms | 0.23 ms (0.59) | 0.53 ms (1.38) | 0.28 ms (0.73) | 0.27 ms (0.70) | 0.28 ms (0.73) |
| ?PO | 903841 | 20.1 ms | 15.8 ms (0.78) | 23.2 ms (1.15) | 24.9 ms (1.24) | 9.41 ms (0.47) | 9.63 ms (0.48) |
| ??O | 1238394 | 50.2 ms | 28.1 ms (0.56) | 47.7 ms (0.95) | 47.0 ms (0.94) | 119 ms (2.38) | 123 ms (2.45) |
| ?P? | 32799405 | 1.59 s | 2.15 s (1.35) | 2.73 s (1.72) | 2.10 s (1.32) | 3.03 s (1.91) | 3.05 s (1.92) |
| **All** |  | **1.66 s** | **2.19 s** (1.32) | **2.80 s** (1.69) | **2.17 s** (1.31) | **3.16 s** (1.91) | **3.18 s** (1.92) |
| Term lookups |  | 5.98 ms | 1.98 ms (0.33) | 17.9 ms (2.99) | 12.7 ms (2.12) | 3.66 ms (0.61) | 3.58 ms (0.60) |
| Peak RSS |  | 312 MiB | 213 MiB | 340 MiB | 357 MiB | 1043 MiB | 331 MiB |

</details>

#### Per shape on WatDiv 1000

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 21214 | 0.95 ms | 0.81 ms (0.85) | 1.07 ms (1.13) | 0.83 ms (0.87) | 2.48 ms (2.62) | 2.29 ms (2.43) |
| SP? | 13475 | 0.63 ms | 0.41 ms (0.65) | 0.80 ms (1.26) | 0.47 ms (0.74) | 1.38 ms (2.18) | 1.35 ms (2.13) |
| S?O | 200 | 0.68 ms | 0.64 ms (0.95) | 1.19 ms (1.76) | 1.29 ms (1.91) | 0.57 ms (0.85) | 0.59 ms (0.88) |
| SPO | 200 | 0.41 ms | 0.27 ms (0.66) | 0.55 ms (1.35) | 0.39 ms (0.96) | 0.32 ms (0.78) | 0.32 ms (0.78) |
| ?PO | 2880983 | 58.7 ms | 45.6 ms (0.78) | 70.4 ms (1.20) | 71.6 ms (1.22) | 28.7 ms (0.49) | 27.6 ms (0.47) |
| ??O | 3890629 | 160 ms | 89.3 ms (0.56) | 152 ms (0.95) | 152 ms (0.95) | 390 ms (2.43) | 387 ms (2.41) |
| ?P? | 109160503 | 5.35 s | 7.27 s (1.36) | 9.13 s (1.71) | 6.87 s (1.28) | 10.4 s (1.94) | 10.2 s (1.90) |
| **All** |  | **5.57 s** | **7.40 s** (1.33) | **9.35 s** (1.68) | **7.10 s** (1.27) | **10.8 s** (1.94) | **10.6 s** (1.90) |
| Term lookups |  | 6.87 ms | 2.58 ms (0.38) | 21.0 ms (3.06) | 15.1 ms (2.20) | 5.82 ms (0.85) | 5.01 ms (0.73) |
| Peak RSS |  | 774 MiB | 665 MiB | 853 MiB | 827 MiB | 3199 MiB | 1137 MiB |

- `?P?` takes most of the time. There, qEndpoint takes 1.28 to 1.32 times as long as hdt.js, hdt-cpp 1.35 to 1.43 times, hdt-java 1.6 to 1.7 times and the `hdt` crate 1.9 times.
- Patterns with few results (`S??` to `SPO`) take 2 to 5 µs each in hdt.js, up to 1.8 times as long as in hdt-cpp.
- `?PO` takes 0.6 to 0.8 times as long in hdt-cpp as in hdt.js, and half as long in the `hdt` crate.
- `??O` takes 1.8 to 2 times as long in hdt.js as in hdt-cpp, and 2.3 to 2.4 times as long in the `hdt` crate as in hdt.js.
- Term lookups in hdt.js include building the combinations of the ids of the constants, since a term can have several.

### Lookups with decoded terms

The same patterns, with each matching triple decoded to strings, of which the runners sum the lengths.
hdt.js decodes them to RDF/JS quads.

| Dataset | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WatDiv 100 | 4.98 s | 6.76 s (1.36) | 27.0 s (5.42) | 23.0 s (4.62) | 4.15 s (0.83) | 4.08 s (0.82) |
| WatDiv 300 | 16.1 s | 19.6 s (1.21) | 84.0 s (5.20) | 69.4 s (4.30) | 12.1 s (0.75) | 12.0 s (0.74) |
| WatDiv 1000 | 57.3 s | 67.8 s (1.18) | 283.9 s (4.95) | 226.8 s (3.96) | 43.3 s (0.76) | 42.5 s (0.74) |

Result counts agree across implementations and reps.

<details>
<summary>Per shape on WatDiv 100</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 24428 | 12.4 ms | 13.8 ms (1.11) | 54.9 ms (4.42) | 52.8 ms (4.26) | 8.72 ms (0.70) | 8.59 ms (0.69) |
| SP? | 14901 | 5.89 ms | 8.22 ms (1.40) | 32.9 ms (5.59) | 33.3 ms (5.65) | 4.45 ms (0.75) | 4.51 ms (0.77) |
| S?O | 200 | 1.56 ms | 1.02 ms (0.65) | 10.9 ms (6.99) | 12.4 ms (7.91) | 1.12 ms (0.72) | 1.15 ms (0.74) |
| SPO | 200 | 1.30 ms | 0.68 ms (0.52) | 10.3 ms (7.94) | 11.3 ms (8.73) | 0.80 ms (0.62) | 0.81 ms (0.62) |
| ?PO | 373407 | 101 ms | 177 ms (1.76) | 686 ms (6.82) | 543 ms (5.39) | 73.0 ms (0.73) | 71.4 ms (0.71) |
| ??O | 453960 | 133 ms | 221 ms (1.67) | 838 ms (6.31) | 670 ms (5.04) | 138 ms (1.04) | 139 ms (1.04) |
| ?P? | 10913935 | 4.73 s | 6.34 s (1.34) | 25.4 s (5.36) | 21.7 s (4.59) | 3.92 s (0.83) | 3.86 s (0.82) |
| **All** |  | **4.98 s** | **6.76 s** (1.36) | **27.0 s** (5.42) | **23.0 s** (4.62) | **4.15 s** (0.83) | **4.08 s** (0.82) |
| Peak RSS |  | 387 MiB | 99 MiB | 723 MiB | 438 MiB | 404 MiB | 109 MiB |

</details>

<details>
<summary>Per shape on WatDiv 300</summary>

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 22745 | 12.2 ms | 13.5 ms (1.11) | 53.9 ms (4.43) | 51.5 ms (4.23) | 9.40 ms (0.77) | 9.17 ms (0.75) |
| SP? | 14794 | 6.07 ms | 8.06 ms (1.33) | 35.0 ms (5.76) | 31.5 ms (5.19) | 4.76 ms (0.78) | 4.77 ms (0.79) |
| S?O | 200 | 1.41 ms | 0.98 ms (0.70) | 10.9 ms (7.73) | 12.6 ms (8.94) | 1.27 ms (0.90) | 1.27 ms (0.90) |
| SPO | 200 | 1.17 ms | 0.68 ms (0.58) | 10.7 ms (9.20) | 12.5 ms (10.76) | 0.90 ms (0.77) | 0.89 ms (0.76) |
| ?PO | 903841 | 242 ms | 409 ms (1.69) | 1.62 s (6.68) | 1.26 s (5.21) | 167 ms (0.69) | 166 ms (0.69) |
| ??O | 1238394 | 363 ms | 593 ms (1.63) | 2.28 s (6.28) | 1.74 s (4.79) | 358 ms (0.98) | 355 ms (0.98) |
| ?P? | 32799405 | 15.5 s | 18.6 s (1.20) | 80.0 s (5.15) | 66.3 s (4.28) | 11.6 s (0.74) | 11.5 s (0.74) |
| **All** |  | **16.1 s** | **19.6 s** (1.21) | **84.0 s** (5.20) | **69.4 s** (4.30) | **12.1 s** (0.75) | **12.0 s** (0.74) |
| Peak RSS |  | 583 MiB | 299 MiB | 905 MiB | 719 MiB | 941 MiB | 331 MiB |

</details>

#### Per shape on WatDiv 1000

| Shape | Results | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S?? | 21214 | 13.3 ms | 14.8 ms (1.11) | 53.5 ms (4.03) | 47.5 ms (3.58) | 10.8 ms (0.81) | 10.5 ms (0.79) |
| SP? | 13475 | 6.18 ms | 8.11 ms (1.31) | 33.4 ms (5.41) | 30.5 ms (4.94) | 5.23 ms (0.85) | 4.95 ms (0.80) |
| S?O | 200 | 1.56 ms | 1.23 ms (0.79) | 11.9 ms (7.64) | 13.4 ms (8.61) | 1.54 ms (0.99) | 1.58 ms (1.01) |
| SPO | 200 | 1.23 ms | 0.75 ms (0.61) | 11.1 ms (9.04) | 11.7 ms (9.49) | 1.06 ms (0.86) | 1.09 ms (0.88) |
| ?PO | 2880983 | 811 ms | 1.33 s (1.63) | 5.11 s (6.29) | 3.89 s (4.79) | 553 ms (0.68) | 550 ms (0.68) |
| ??O | 3890629 | 1.22 s | 1.78 s (1.46) | 6.92 s (5.67) | 5.32 s (4.36) | 1.21 s (0.99) | 1.20 s (0.99) |
| ?P? | 109160503 | 55.3 s | 64.7 s (1.17) | 271.7 s (4.92) | 217.5 s (3.94) | 41.5 s (0.75) | 40.8 s (0.74) |
| **All** |  | **57.3 s** | **67.8 s** (1.18) | **283.9 s** (4.95) | **226.8 s** (3.96) | **43.3 s** (0.76) | **42.5 s** (0.74) |
| Peak RSS |  | 1266 MiB | 932 MiB | 1611 MiB | 1310 MiB | 3099 MiB | 1137 MiB |

- hdt-cpp takes 1.2 to 1.4 times as long as hdt.js, qEndpoint 4 to 4.6 times, hdt-java 5 to 5.4 times, and the `hdt` crate 0.75 to 0.83 times.

### Startup

Opening an HDT file and its index in a new process, and the memory in use after opening.

| Dataset | hdt.js | hdt-cpp | hdt-java | qEndpoint | `hdt` crate | `hdt` crate (cache) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| WatDiv 1 | 9.14 ms, 62 MiB | 0.41 ms (0.04), 6 MiB | 227 ms (24.87), 66 MiB | 291 ms (31.83), 98 MiB | 13.0 ms (1.42), 6 MiB | 2.05 ms (0.22), 4 MiB |
| WatDiv 10 | 13.6 ms, 65 MiB | 0.57 ms (0.04), 7 MiB | 237 ms (17.39), 72 MiB | 301 ms (22.06), 99 MiB | 108 ms (7.90), 34 MiB | 16.5 ms (1.21), 15 MiB |
| WatDiv 100 | 17.6 ms, 70 MiB | 2.20 ms (0.13), 10 MiB | 277 ms (15.76), 78 MiB | 342 ms (19.49), 106 MiB | 1.02 s (58.20), 207 MiB | 179 ms (10.17), 109 MiB |
| WatDiv 300 | 27.7 ms, 78 MiB | 5.41 ms (0.20), 26 MiB | 335 ms (12.13), 94 MiB | 395 ms (14.27), 123 MiB | 3.21 s (116.17), 566 MiB | 545 ms (19.72), 330 MiB |
| WatDiv 1000 | 63.5 ms, 112 MiB | 17.0 ms (0.27), 57 MiB | 514 ms (8.10), 161 MiB | 607 ms (9.56), 172 MiB | 11.1 s (175.46), 1816 MiB | 1.98 s (31.22), 1137 MiB |

Starting and exiting the process adds, for WatDiv 1: hdt.js 74.9 ms, hdt-cpp 6.59 ms, hdt-java 70.6 ms, qEndpoint 76.0 ms, `hdt` crate 4.01 ms, `hdt` crate (cache) 4.95 ms.

The `hdt` crate opens slowly because each time it reads the whole file into memory and builds a wavelet matrix of the predicates and an object index, which it sorts on all cores. It does not read `.index.v1-1` files.
With its `cache` feature, `Hdt::read_from_path` writes these structures to `<file>.index.v1-rust-cache` on the first open and reads them afterwards, which makes opening about 6 times as fast. The cache file is about as large as the HDT file.

### Creation

Each configuration creates an HDT file from N-Triples, and then its index:

- **hdt.js**: `hdt-js create <file.nt> -o <file.hdt>`, with 4 threads, the default on this machine, then `hdt-js index <file.hdt>`.
- **hdt.js, 1 thread**: the same with `--threads 1`.
- **hdt-cpp**: `rdf2hdt <file.nt> <file.hdt>`, then `hdtSearch`, which creates the index when it opens the file.
- **hdt-java**: `RDF2HDT -rdftype ntriples <file.nt> <file.hdt>`, then opening the file with `HDTManager.mapIndexedHDT`, which creates the index.
- **hdt-java, `-canonicalntfile`**: the same with `-canonicalntfile`, a faster parser for canonical N-Triples.
- **qEndpoint**: `RDF2HDT` of `qendpoint-core`, with the same options and index as hdt-java.
- **qEndpoint, `-canonicalntfile`**: the same with `-canonicalntfile`.
- **qEndpoint, `-canonicalntfile -disk`**: also with `-disk`, which creates the file on disk to use less memory.
- **`hdt` crate**: `hdt convert <file.nt> <file.hdt>`. It has no index file, so its index is the cache file that it writes on the first open with its `cache` feature.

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

- hdt.js with 4 threads creates WatDiv 300 fastest, which also uses all cores. With 1 thread, it takes 2.3 times as long.
- `-canonicalntfile` makes hdt-java and qEndpoint 3 times as fast, which then use about 3 times as much memory as hdt.js.
- hdt-cpp uses one thread and takes 11 times as long as hdt.js on WatDiv 300.

## Method

- Two machines with 4 vCPUs and 16 GB of RAM, each running one measurement at a time: one for lookups and startup, with hdt.js at commit b98cbfa, and one for creation, with hdt.js 0.2.0.
- In a separate run of 3 reps on the machine of lookups, encoded lookups on WatDiv 1000 took 7.59 s with hdt.js 0.2.0, 5.49 s with b98cbfa, 7.15 s with qEndpoint and 7.37 s with hdt-cpp.
  On the machine of creation, they took 6.09 s with hdt.js 0.2.0, 5.65 s with qEndpoint and 5.96 s with hdt-cpp.
- For lookups and startup, all implementations read the same HDT files and `.index.v1-1` indexes, which hdt-cpp created for WatDiv 1 to 300 and hdt.js for WatDiv 1000.
