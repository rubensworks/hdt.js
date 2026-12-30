window.BENCHMARK_DATA = {
  "lastUpdate": 1798621481093,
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
          "id": "677109f9091db3dc228e615c68dee52be76dff4a",
          "message": "Touch and pin pages that consecutive ranges share once\n\nensureRanges added a page to the needed pages once per range that it\ncovers. Scans pass many ranges that share pages, so after a miss, the\ncache touched and pinned the same page up to thousands of times.\nTouching deletes and re-adds a page in the cache's set, which took 10%\nof the CPU time of predicate scans of WatDiv 1000, of which the arrays\ndo not fit in the default cache. The pages that are read are the same.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T09:00:51Z",
          "tree_id": "aa01a7a9c80897c9e7f28782d93cc3d1f4f780c0",
          "url": "https://github.com/rubensworks/hdt.js/commit/677109f9091db3dc228e615c68dee52be76dff4a"
        },
        "date": 1798621480892,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1273.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1465.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 319.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 107.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 126.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.186,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.078,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 43.652,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 40.306,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.326,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.355,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 56.084,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.545,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1816.815,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.804,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.513,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.285,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.933,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 139.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 25.6,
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
            "value": 335.5,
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
            "value": 978,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1501.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}