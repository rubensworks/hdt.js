window.BENCHMARK_DATA = {
  "lastUpdate": 1797489202688,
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
          "id": "ca4789e2b4a55b370f4872e1c481a869981ead20",
          "message": "Options for subject prefetching and object count bounds, off by default\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T05:45:28Z",
          "tree_id": "970475a287244664fed09722014ba84907f54d27",
          "url": "https://github.com/rubensworks/hdt.js/commit/ca4789e2b4a55b370f4872e1c481a869981ead20"
        },
        "date": 1797489202395,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1236.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1461.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 297.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 100.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 160,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.082,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.337,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.407,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 41.087,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.785,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}