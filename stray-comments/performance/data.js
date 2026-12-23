window.BENCHMARK_DATA = {
  "lastUpdate": 1798014932494,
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
          "id": "1b6727c66e85f0d5aa014e4bcef6aaab67bf9d4a",
          "message": "Remove and move doc comments that lost their code\n\nIn catHdt, the comment of isDeleted stayed behind when TripleDeletions.has\nreplaced it, which has the same comment. In SubjectOrderedSearch, the\ncomment of IKeyedBatch ended up above LazyBindings when that type was\ninserted between them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T08:33:38Z",
          "tree_id": "e69431906e70727e2a8065d6b975e9988f9c7836",
          "url": "https://github.com/rubensworks/hdt.js/commit/1b6727c66e85f0d5aa014e4bcef6aaab67bf9d4a"
        },
        "date": 1798014931495,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1151,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1382,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 291.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 99,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 132.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.774,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.803,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.504,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.628,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.119,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}