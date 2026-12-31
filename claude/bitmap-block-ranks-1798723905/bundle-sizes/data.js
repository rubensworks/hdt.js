window.BENCHMARK_DATA = {
  "lastUpdate": 1798724754366,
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
          "id": "01346293bb7479fcdc64257dc49cb7d3e1ba1150",
          "message": "Rank and select loaded bitmaps with counts per block of 8 words\n\nselect1 binary searches over the counts of blocks between two samples, and then scans at most 8 words, instead of binary searching over the counts of every word.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T13:43:01Z",
          "tree_id": "1bda59b8f55f4bd1ae454c003035ce6a909940b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/01346293bb7479fcdc64257dc49cb7d3e1ba1150"
        },
        "date": 1798724753771,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217853,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63065,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220666,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65156,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217880,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63087,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220523,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65110,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}