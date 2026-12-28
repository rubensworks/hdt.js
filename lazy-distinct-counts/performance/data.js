window.BENCHMARK_DATA = {
  "lastUpdate": 1798440354613,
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
          "id": "d78e61de27ff1d473fb3848486cb0cfb389f6ce9",
          "message": "Count the distinct objects of each predicate when first needed\n\nThe first count of the distinct objects of a predicate scanned the\nwhole object index, to count them for all predicates at once. On large\nfiles this made the first query that needs one of these counts slow:\nwith Comunica on WatDiv 1000 (109M triples), the first query took\n20.2 s instead of 0.46 s without the counts, almost all of it in the\nscan.\n\nEach predicate is now counted from its own triples, via the predicate\nindex, when it is first needed, and the count is kept as before.\nObjects are marked in a bitmap, or in a set if the bitmap would take\nmore than 4 bytes per triple of the predicate.\n\nWith an equivalent prototype in Comunica, the first query takes 2.8 s\ninstead of 20.2 s on WatDiv 1000, 0.23 s instead of 1.84 s on WatDiv\n100, 0.09 s instead of 0.64 s on BSBM 10k, and 0.61 s instead of\n0.82 s on LDBC SNB SF 0.1. The counts are the same, so plans and\nresults are too.\n\nCounting all predicates this way takes less time than the scan on\nlarge files (15.8 s instead of 22.5 s on WatDiv 1000, 1.2 s instead of\n1.8 s on WatDiv 100), but more on small ones (0.91 s instead of 0.61 s\non BSBM 10k, 1.04 s instead of 0.70 s on LDBC SNB), and 191 ms instead\nof 148 ms for the 6 predicates of the benchmark. A new benchmark of\nthe first count of one predicate takes 45 ms instead of 153 ms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T06:40:47Z",
          "tree_id": "2b8f4994b7ab65d260ec8b857de0353f5bf96f83",
          "url": "https://github.com/rubensworks/hdt.js/commit/d78e61de27ff1d473fb3848486cb0cfb389f6ce9"
        },
        "date": 1798440354391,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 982.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1141.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 267.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 88.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 91.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.683,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.955,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.979,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.549,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.067,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.382,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.447,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.688,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1576.558,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.831,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.276,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.269,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.333,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 138.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 32.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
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
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 337,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 972.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1225.2,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}