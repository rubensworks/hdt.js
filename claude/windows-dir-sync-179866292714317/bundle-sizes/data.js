window.BENCHMARK_DATA = {
  "lastUpdate": 1798663229017,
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
          "id": "1baaae905f0435fdfa4ae8d2448b08ce1fd463e0",
          "message": "Skip synchronizing dataset directories on Windows\n\nWindows refuses to flush a directory with EPERM, so creating or updating\na dataset failed there.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:36:47Z",
          "tree_id": "1de231cd39fb30bc48a1f0b5d4d814b6086d61b1",
          "url": "https://github.com/rubensworks/hdt.js/commit/1baaae905f0435fdfa4ae8d2448b08ce1fd463e0"
        },
        "date": 1798663228715,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212808,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61385,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215642,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63593,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212835,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215496,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63540,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}