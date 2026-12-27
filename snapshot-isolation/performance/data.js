window.BENCHMARK_DATA = {
  "lastUpdate": 1798405941454,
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
          "id": "8c71cc692f7d917d752e5bd4c9b9191a4b9fbdea",
          "message": "Keep the name applyUpdate for applying the changes of updates\n\nTests of the open fix of the dataset lock mock applyUpdate, which would\notherwise fail once both are merged. With this name, the dataset tests pass on\na merge of both.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T21:08:50Z",
          "tree_id": "19d25f5b9529f62224dd0aeb6e293cc2e659312c",
          "url": "https://github.com/rubensworks/hdt.js/commit/8c71cc692f7d917d752e5bd4c9b9191a4b9fbdea"
        },
        "date": 1798405941240,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1433.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1713.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 380.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 119.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 126.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.299,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.215,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.083,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 50.216,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.355,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.721,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 65.44,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.756,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2190.782,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.761,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.83,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.283,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.96,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 157.7,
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
            "value": 346.3,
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
            "value": 994.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1849.5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}