window.BENCHMARK_DATA = {
  "lastUpdate": 1798573231499,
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
          "id": "4e659c6b3f349d528bece68516218e6bd033458d",
          "message": "Cap the young generation of create workers\n\nV8 lets the young generation of each worker grow to more than 100 MiB,\nwhich parsing fills with garbage, so every thread of hdt-js create took\nthat much memory beside its share of the memory budget.\nWorkers now get at most 16 MiB.\n\nOn WatDiv with 10.9 million triples and 4 threads, the peak memory drops\nfrom 1465 to 987 MiB by default, and from 1161 to 684 MiB with\n--memory-budget 256M, at the same speed. On BSBM with 3.6 million\ntriples, it drops from 1434 to 947 MiB and from 1190 to 727 MiB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T19:36:51Z",
          "tree_id": "a427441de1c8820fbb64768312b49bd715f10510",
          "url": "https://github.com/rubensworks/hdt.js/commit/4e659c6b3f349d528bece68516218e6bd033458d"
        },
        "date": 1798573231252,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1460.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1766.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 384.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 130.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 138.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.284,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.174,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.329,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.506,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.615,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 10.124,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.623,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.226,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2165.873,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.976,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.398,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.181,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.913,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 189.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 45.6,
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
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 341.3,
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
            "value": 973.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1694.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}