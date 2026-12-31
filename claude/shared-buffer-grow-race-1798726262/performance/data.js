window.BENCHMARK_DATA = {
  "lastUpdate": 1798726459769,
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
          "id": "c5b1d4907774cc0004f2d80b79b3d740b01c9e29",
          "message": "Read the length of shared buffers once per attempt to grow them\n\nAnother thread could grow a buffer between the check of its length and the length that a failed grow was compared with. The grow then failed for a buffer that was already large enough, and the error was thrown.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T14:11:23Z",
          "tree_id": "4157e919e78c8df5f80e0f88d479d9d55b8d1c1e",
          "url": "https://github.com/rubensworks/hdt.js/commit/c5b1d4907774cc0004f2d80b79b3d740b01c9e29"
        },
        "date": 1798726458877,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 701.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 892.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 207.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 66.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 84.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.82,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.95,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 24.143,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 21.967,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.325,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 41.3,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 113.9,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 122,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.535,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 30.247,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 16.778,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1269.494,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.949,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.216,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.145,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.287,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 81,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.1,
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
            "value": 317.8,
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
            "value": 962.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 848.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.1,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 744.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 153.4,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}