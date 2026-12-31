window.BENCHMARK_DATA = {
  "lastUpdate": 1798724756237,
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
          "id": "01346293bb7479fcdc64257dc49cb7d3e1ba1150",
          "message": "Rank and select loaded bitmaps with counts per block of 8 words\n\nselect1 binary searches over the counts of blocks between two samples, and then scans at most 8 words, instead of binary searching over the counts of every word.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T13:43:01Z",
          "tree_id": "1bda59b8f55f4bd1ae454c003035ce6a909940b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/01346293bb7479fcdc64257dc49cb7d3e1ba1150"
        },
        "date": 1798724755748,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 838.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1083.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 252.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 80.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 108.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.783,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.875,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 31.096,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.157,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.169,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 55.3,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 154,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 144.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.463,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 41.889,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 19.462,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1133.37,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.832,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.219,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.407,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.524,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 93.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 18.4,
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
            "value": 321.9,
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
            "value": 969.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1022.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 232.1,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 920.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 150.9,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}