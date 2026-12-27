window.BENCHMARK_DATA = {
  "lastUpdate": 1798405940031,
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
          "id": "8c71cc692f7d917d752e5bd4c9b9191a4b9fbdea",
          "message": "Keep the name applyUpdate for applying the changes of updates\n\nTests of the open fix of the dataset lock mock applyUpdate, which would\notherwise fail once both are merged. With this name, the dataset tests pass on\na merge of both.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T21:08:50Z",
          "tree_id": "19d25f5b9529f62224dd0aeb6e293cc2e659312c",
          "url": "https://github.com/rubensworks/hdt.js/commit/8c71cc692f7d917d752e5bd4c9b9191a4b9fbdea"
        },
        "date": 1798405939772,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}