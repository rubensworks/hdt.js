window.BENCHMARK_DATA = {
  "lastUpdate": 1798721008012,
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
          "id": "d4126f11ca3d028da09913d684c9f5edf59304cc",
          "message": "Fix the date in the test of chunks written from shared memory\n\nThe test compared two files that each got the current time, to the second, in their header, so it failed when a second passed between both writes.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T12:40:22Z",
          "tree_id": "0094ec82b5eaa9aef1be5c8d796f14137f690059",
          "url": "https://github.com/rubensworks/hdt.js/commit/d4126f11ca3d028da09913d684c9f5edf59304cc"
        },
        "date": 1798721007526,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 615.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 802.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 187.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 59.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 78.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.198,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.25,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 21.826,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 19.995,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.419,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 38.6,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 104.4,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 109.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.169,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 27.97,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 15.122,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1203.169,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.199,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.323,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.843,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.152,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 78.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 14.7,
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
            "value": 315.6,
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
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 758.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 226.8,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 641.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 159,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}