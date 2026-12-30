window.BENCHMARK_DATA = {
  "lastUpdate": 1798623976825,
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
          "id": "875d4046ae3b2917f2c217ba3a86e6abfdf9bf48",
          "message": "Write object ids with the bits of the largest object id\n\nThe object ids of bitmap triples took the bits of the number of\ntriples, as hdt-cpp writes them. They now take the bits of the largest\nobject id, as the Rust hdt crate and the disk-based creation of\nqEndpoint do, which makes WatDiv files 5 to 7% smaller. hdt-cpp,\nhdt-java, qEndpoint and the Rust crate read these files with the same\nresults.\n\nSince the width is known upfront, merges no longer copy the object ids\ninto a narrower array once duplicates are removed.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T09:42:08Z",
          "tree_id": "c007a71f65cdc2d3e75c0c1e6bad30458b4e7394",
          "url": "https://github.com/rubensworks/hdt.js/commit/875d4046ae3b2917f2c217ba3a86e6abfdf9bf48"
        },
        "date": 1798623976254,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1447.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1721.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 354.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 120.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 121.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.451,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.879,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.461,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.82,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.276,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.769,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.213,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 29.408,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2090.919,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.702,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.075,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.612,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.103,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 200.5,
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
            "value": 332.8,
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
            "value": 977.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1656.5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}