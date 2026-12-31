window.BENCHMARK_DATA = {
  "lastUpdate": 1798726457357,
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
          "id": "c5b1d4907774cc0004f2d80b79b3d740b01c9e29",
          "message": "Read the length of shared buffers once per attempt to grow them\n\nAnother thread could grow a buffer between the check of its length and the length that a failed grow was compared with. The grow then failed for a buffer that was already large enough, and the error was thrown.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T14:11:23Z",
          "tree_id": "4157e919e78c8df5f80e0f88d479d9d55b8d1c1e",
          "url": "https://github.com/rubensworks/hdt.js/commit/c5b1d4907774cc0004f2d80b79b3d740b01c9e29"
        },
        "date": 1798726456806,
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