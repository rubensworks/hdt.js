window.BENCHMARK_DATA = {
  "lastUpdate": 1798623974635,
  "repoUrl": "https://github.com/rubensworks/hdt.js",
  "entries": {
    "Bundle sizes": [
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
        "date": 1798623974033,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211962,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61134,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214799,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63341,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211989,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61159,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214653,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63290,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}