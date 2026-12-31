window.BENCHMARK_DATA = {
  "lastUpdate": 1798721006313,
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
          "id": "d4126f11ca3d028da09913d684c9f5edf59304cc",
          "message": "Fix the date in the test of chunks written from shared memory\n\nThe test compared two files that each got the current time, to the second, in their header, so it failed when a second passed between both writes.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T12:40:22Z",
          "tree_id": "0094ec82b5eaa9aef1be5c8d796f14137f690059",
          "url": "https://github.com/rubensworks/hdt.js/commit/d4126f11ca3d028da09913d684c9f5edf59304cc"
        },
        "date": 1798721005543,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}