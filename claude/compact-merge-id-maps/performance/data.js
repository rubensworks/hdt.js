window.BENCHMARK_DATA = {
  "lastUpdate": 1798820186170,
  "repoUrl": "https://github.com/rubensworks/hdt.js",
  "entries": {
    "Performance": [
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "distinct": true,
          "id": "b96e2515a0d4c635136d1de455e1169b6b1682b4",
          "message": "Map ids compactly when merging documents whose id maps exceed a budget\n\nMerging kept a map from the ids of each section of each document to merged\nids, as an Int32Array, or a Float64Array once the documents have 2^31 ids,\nwhich is most of the memory of merging large documents.\n\ncatHdt takes a new maxIdMapBytes option. If the arrays would take more,\nthe maps are compact instead: per section, an Elias-Fano sequence of the\npositions of its terms among all merged terms, which increase with the ids,\nand for all positions, bitmaps of which terms are shared and which are\nobjects, from whose ranks the merged ids follow. Merging chunks in create,\nand in serializeHdt with a memory budget, passes the budget.",
          "timestamp": "2027-01-01T11:07:06Z",
          "tree_id": "8c9917bbdfc71e1b90868487de86e4fd9eca88a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/b96e2515a0d4c635136d1de455e1169b6b1682b4"
        },
        "date": 1798801738337,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 886.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1127.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 260.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 81.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 110,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.926,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.64,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.047,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.475,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.902,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 52.2,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 154.9,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 138.4,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.589,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 42.533,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 17.957,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1086.989,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.583,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.829,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.74,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.584,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 71.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 16.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 321.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 967.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1025,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.2,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 936,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 161.1,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "distinct": true,
          "id": "55d6dcdd5d908c4e61e563b5ad9fb58e144cf9fc",
          "message": "Test merging with compact maps of ids in tests of their own\n\nMerging all test files with both kinds of maps in one test took twice as\nlong, which exceeded the timeout of 5 s on CI. Compact maps do not depend\non the storage, so they are tested once per split instead.",
          "timestamp": "2027-01-01T11:16:58Z",
          "tree_id": "fa9967fc4b6752c9a2cc1dd32f407ce3bafb9fd3",
          "url": "https://github.com/rubensworks/hdt.js/commit/55d6dcdd5d908c4e61e563b5ad9fb58e144cf9fc"
        },
        "date": 1798802388728,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 653.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 839.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 179.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 58.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 78.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.22,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.111,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 20.953,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 21.104,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 10.624,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 36.6,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 107.4,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 104,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 4.437,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 39.166,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 13.521,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 799.899,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.836,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.169,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.674,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.048,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 52.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 12.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 315.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 958.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 809.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 229.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 671.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.7,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "distinct": true,
          "id": "abff2c79eb4ad34c678d74b6677a069a12457b0f",
          "message": "Benchmark merging with compact maps of ids\n\nCompact maps of ids are only used for merges of which the arrays would\nexceed half of the memory, which the benchmarks never reach.",
          "timestamp": "2027-01-01T13:11:45Z",
          "tree_id": "bf1737a0a13668ff0e290b590eec8b2f396567c3",
          "url": "https://github.com/rubensworks/hdt.js/commit/abff2c79eb4ad34c678d74b6677a069a12457b0f"
        },
        "date": 1798809279704,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 707.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 874.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 185.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples, with compact maps of ids",
            "value": 255.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 65.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 69.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.524,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.44,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 21.347,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 21.207,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 11.223,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 36.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 108.7,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 111.2,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 4.931,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 30.305,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 13.779,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 830.546,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.058,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.291,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.878,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.145,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 55.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 12.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 320.1,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 963.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 831,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.5,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 728.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 158.9,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "distinct": true,
          "id": "7ef9f31f661f8d01c4259f394267d0082ee8b991",
          "message": "Allow arrays of ids half of the memory budget, and size bitmaps by merged terms\n\nThe documents and the merged result take memory beside the maps of ids,\nso arrays may now take half of the memory budget, or half of the memory\nof the system if that is more. Compact maps are not bounded by it, which\nthe option now says. The bitmaps of the categories of merged terms grow\nwith the merged terms, instead of being sized by the terms of all\ndocuments, which are more where documents share terms.",
          "timestamp": "2027-01-01T13:57:13Z",
          "tree_id": "befacb28a9f699e00f858a901da9b135ceeabe05",
          "url": "https://github.com/rubensworks/hdt.js/commit/7ef9f31f661f8d01c4259f394267d0082ee8b991"
        },
        "date": 1798812008662,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 651.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 818,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 184.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples, with compact maps of ids",
            "value": 237.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 60.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 77.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.341,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 1.967,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 20.523,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 20.849,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 10.921,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 36.4,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 106.3,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 112.4,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 4.549,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 29.099,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 13.481,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 798.362,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.576,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.253,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.915,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.086,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 53.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 12.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 321.2,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 962.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 797.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 235.4,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 691.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 146.7,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "distinct": true,
          "id": "728118f98c8c345f9006d986d442b55d3552018e",
          "message": "Share the memory for arrays of ids among files of threads written at once\n\nWithout shared buffers, each thread writes a file from its share of the\nmemory budget, and merges its chunks, at about the same time as the other\nthreads. Each merge allowed arrays of ids of half of the memory of the\nsystem, so together they could take that per thread. serializeHdtStrings\nnow takes maxIdMapBytes, which writePart passes on, set to an equal share\nof the memory for arrays of ids per thread.",
          "timestamp": "2027-01-01T16:13:12Z",
          "tree_id": "8d823e8a7f4fb62853c3b6cf9a76a26517c8d7a7",
          "url": "https://github.com/rubensworks/hdt.js/commit/728118f98c8c345f9006d986d442b55d3552018e"
        },
        "date": 1798820185776,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1110.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1426.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 337.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples, with compact maps of ids",
            "value": 446.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 106.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.014,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.443,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.627,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.54,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.124,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 67.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 200.3,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 176,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.264,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 76.504,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.746,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1376.585,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.467,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.919,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.186,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.041,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 89.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 21.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 327.3,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 976.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1299.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 228.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1216.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.2,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}