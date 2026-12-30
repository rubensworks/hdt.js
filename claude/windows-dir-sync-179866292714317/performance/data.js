window.BENCHMARK_DATA = {
  "lastUpdate": 1798663230544,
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
          "id": "1baaae905f0435fdfa4ae8d2448b08ce1fd463e0",
          "message": "Skip synchronizing dataset directories on Windows\n\nWindows refuses to flush a directory with EPERM, so creating or updating\na dataset failed there.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:36:47Z",
          "tree_id": "1de231cd39fb30bc48a1f0b5d4d814b6086d61b1",
          "url": "https://github.com/rubensworks/hdt.js/commit/1baaae905f0435fdfa4ae8d2448b08ce1fd463e0"
        },
        "date": 1798663230260,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1298.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1641.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 370,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 121.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 130.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.331,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.873,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 47.949,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.498,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.136,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.632,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.574,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.636,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2135.898,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.576,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.521,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.01,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.016,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 133.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 29.2,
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
            "value": 970.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1562.6,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}