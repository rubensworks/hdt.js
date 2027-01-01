window.BENCHMARK_DATA = {
  "lastUpdate": 1798811660327,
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
          "id": "1e7fa488fa477cf9408b445bc008ffe4ed4955d4",
          "message": "Remove merged chunks and temporary files before writing merged files\n\nMerging kept its input chunks until the merged file was completely\nwritten, and the temporary files of the merged sections until the end,\nso that the input chunks, the merged sections, and the merged file all\ntook disk space at once.\n\ncatHdt now removes each temporary file once it is read into the result,\nand calls a new release option once the triples are merged, before the\nresult is written. Merging chunks in create uses it to close and remove\nthem.",
          "timestamp": "2027-01-01T09:22:45Z",
          "tree_id": "447d5a649c2f2a3f946e5ac9670077d87e276e7a",
          "url": "https://github.com/rubensworks/hdt.js/commit/1e7fa488fa477cf9408b445bc008ffe4ed4955d4"
        },
        "date": 1798801565644,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1119.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1493.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 347.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 110.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 132,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.735,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.819,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.33,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.327,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.914,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 68,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 203.5,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 184.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.328,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 54.003,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 21.245,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1373.278,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.624,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.552,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.888,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.985,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 91.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 21.8,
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
            "value": 328.8,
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
            "value": 975.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1322.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 229.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1225.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 150.5,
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
          "id": "d0ea82033c1f56e4b23dc32caefcf0eca09783b2",
          "message": "Benchmark the peak disk of merging chunks, and create in chunks\n\nWriting in chunks is benchmarked for time only, and create with the\ndefault budget of CI machines writes no chunks at all. The peak disk of\ntemporary files and results is now counted exactly for writing in\nchunks, and sampled for create in chunks, of which time and peak memory\nare also measured.",
          "timestamp": "2027-01-01T12:41:58Z",
          "tree_id": "91a92cd2f9243dd940c797e69da1207474df9bcd",
          "url": "https://github.com/rubensworks/hdt.js/commit/d0ea82033c1f56e4b23dc32caefcf0eca09783b2"
        },
        "date": 1798807421241,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 701.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 944.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB: peak disk of temporary files and result",
            "value": 8.3,
            "unit": "MiB on disk"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 251.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 84.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 98.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.669,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.317,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.062,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.067,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.382,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 49,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 145,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 122.2,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 4.848,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.707,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.013,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1087.931,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.033,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.523,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.945,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.225,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 67.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 17.1,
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
            "value": 325.1,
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
            "value": 969.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 903.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 228.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 847.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 153.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples in chunks of 16 MB",
            "value": 1263.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples in chunks of 16 MB: peak memory",
            "value": 267.4,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples in chunks of 16 MB: peak disk, sampled every ms",
            "value": 8.4,
            "unit": "MiB on disk"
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
          "id": "f4880fb764fe34a65eab9c03a0bc51879de52d9d",
          "message": "Document that parts of HDT files are read at most once\n\nParts in temporary files are removed once they are read, so a second read\nwould give no bytes, or fail.",
          "timestamp": "2027-01-01T13:51:02Z",
          "tree_id": "89bb5049cdf0d0d45c833bcb912b55c835ccb4f7",
          "url": "https://github.com/rubensworks/hdt.js/commit/f4880fb764fe34a65eab9c03a0bc51879de52d9d"
        },
        "date": 1798811659999,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 720,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1005.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB: peak disk of temporary files and result",
            "value": 8.3,
            "unit": "MiB on disk"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 261.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 85.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 107.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.868,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.423,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.75,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 29.228,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.016,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 52.9,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 154.8,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 139,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.781,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 57.108,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 19.196,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1070.531,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.893,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.499,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.67,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.363,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 67.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 17.5,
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
            "value": 324.4,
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
            "value": 964,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 973.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 229.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 933.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 147.8,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples in chunks of 16 MB",
            "value": 1305.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples in chunks of 16 MB: peak memory",
            "value": 260.5,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples in chunks of 16 MB: peak disk, sampled every ms",
            "value": 8.4,
            "unit": "MiB on disk"
          }
        ]
      }
    ]
  }
}