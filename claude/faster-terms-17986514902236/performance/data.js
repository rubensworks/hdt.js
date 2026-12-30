window.BENCHMARK_DATA = {
  "lastUpdate": 1798664059936,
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
          "id": "a4cce7cb31d2967198671aa20a3157fd62ea6b9a",
          "message": "Decode the terms of scans in one pass\n\nIf the dictionary data of a role loads synchronously, resolveTerms\nnow checks the cache and decodes missing terms in one loop, instead of\ncollecting misses first, and reuses the term of an id equal to the\nprevious one. idToString no longer allocates a pair per string, and\nPFC blocks are read from their page instead of a view per block.\n\n?P? patterns on WatDiv 100 take about 30% less time.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T17:51:14Z",
          "tree_id": "1ec860535f674d42d15ba18874d0f612a19f8f41",
          "url": "https://github.com/rubensworks/hdt.js/commit/a4cce7cb31d2967198671aa20a3157fd62ea6b9a"
        },
        "date": 1798653252583,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 972.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1086,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 200.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 72.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 90.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.304,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.027,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 24.445,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 22.027,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.402,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.213,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.821,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 24.178,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1259.205,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.685,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.551,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.112,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.282,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 85.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.9,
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
            "value": 325.8,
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
            "value": 985,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1088.6,
            "unit": "ms"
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
          "id": "2d71382e3538f641a128182afe69a69cff7d2c06",
          "message": "Benchmark scans of whole patterns\n\nThe lookups in CI stop after 100 quads, so they mostly time setting up a pattern rather than turning ids into terms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:50:38Z",
          "tree_id": "16fe3be0d10d34a2e49ee9e4376ea81fc5f01fdd",
          "url": "https://github.com/rubensworks/hdt.js/commit/2d71382e3538f641a128182afe69a69cff7d2c06"
        },
        "date": 1798664059348,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1041.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1314,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 300.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 111,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.459,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.362,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 35.03,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 31.92,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.706,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 59.2,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 162.9,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 147.7,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.496,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 45.892,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.513,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1814.194,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.131,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.218,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.48,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.689,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 110.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 22,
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
            "value": 323.8,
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
            "value": 959.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1271,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}