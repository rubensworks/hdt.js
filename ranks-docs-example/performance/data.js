window.BENCHMARK_DATA = {
  "lastUpdate": 1797934625775,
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
          "id": "25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c",
          "message": "Show how a rank directory helps to look up a triple pattern\n\nThe ranks documentation said what rank directories contain, but not how\na search uses them. It now follows the pattern of one WatDiv subject\nthrough bitmaps Y and Z: the directory locates the superblock that holds\nthe wanted one, so only 8 KiB of each bitmap is read, instead of\ncounting the ones before it. The numbers come from the WatDiv file and\nits rank directory. It also says that rank directories contain only\ncounts, so they can always be generated again.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:15:29Z",
          "tree_id": "7399fd766d32349042a8e38c6aee433a09fbf5a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c"
        },
        "date": 1797934625290,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1102.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1148.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 219.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 62.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 116.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.898,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.327,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.934,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 27.292,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.225,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}