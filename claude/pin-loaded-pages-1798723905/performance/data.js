window.BENCHMARK_DATA = {
  "lastUpdate": 1798725377485,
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
          "id": "98262090c2b3bb26d55d05fa2a0802009e0d1d1d",
          "message": "Pin loaded pages of arrays directly, and binary search loaded ranges without steps\n\nArrays find the pages of values by multiplying with the inverse of the words per page, pin loaded pages without collecting byte ranges, and pin sets pin each page once. Binary searches over ranges of which all pages are loaded run synchronously, like those of resident arrays.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T13:53:23Z",
          "tree_id": "9e49977613744c5e27ce90389137ce227a1a74bc",
          "url": "https://github.com/rubensworks/hdt.js/commit/98262090c2b3bb26d55d05fa2a0802009e0d1d1d"
        },
        "date": 1798725377024,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 666.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 854.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 195.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 67.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 69.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.949,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.354,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 21.26,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 22.25,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.048,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 39.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 111.7,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 119.7,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 4.945,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 30.81,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 16.148,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1280.009,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.266,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.297,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.181,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.254,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 70.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.7,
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
            "value": 322.1,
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
            "value": 957.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 813.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 228.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 685.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.1,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}