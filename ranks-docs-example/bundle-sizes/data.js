window.BENCHMARK_DATA = {
  "lastUpdate": 1797934623810,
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
          "id": "25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c",
          "message": "Show how a rank directory helps to look up a triple pattern\n\nThe ranks documentation said what rank directories contain, but not how\na search uses them. It now follows the pattern of one WatDiv subject\nthrough bitmaps Y and Z: the directory locates the superblock that holds\nthe wanted one, so only 8 KiB of each bitmap is read, instead of\ncounting the ones before it. The numbers come from the WatDiv file and\nits rank directory. It also says that rank directories contain only\ncounts, so they can always be generated again.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:15:29Z",
          "tree_id": "7399fd766d32349042a8e38c6aee433a09fbf5a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c"
        },
        "date": 1797934623434,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}