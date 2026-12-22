window.BENCHMARK_DATA = {
  "lastUpdate": 1797942013591,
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
          "id": "73ece489fd19ab311151c56c4eeda671f6f53812",
          "message": "Alert on performance regressions beyond 3x after pushes\n\nAfter pushes, results are compared with the previous push to the same\nbranch, which usually ran on another shared CI machine. Across the 36\nconsecutive pairs of pushes stored since Nov 15, over all 23 branches,\n47 of the 432 values were more than 1.5x slower, 4 more than 2x, and\nnone more than 3x, the worst being 2.27x for generating an index in\nmemory. Commits that change no code, such as 92f5e1e, c3a7a6e and\n713314e, were alerted with 1.5x to 2.1x on all benchmarks. With 300%,\nnone of these would have been alerted, while regressions beyond about\n7x always are. Pull requests still compare with their base on the same\nmachine, which reports changes beyond 20%.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T12:18:30Z",
          "tree_id": "080b11facc6f348fa3c1e2e495753ead5f11ffa8",
          "url": "https://github.com/rubensworks/hdt.js/commit/73ece489fd19ab311151c56c4eeda671f6f53812"
        },
        "date": 1797942013283,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1618.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1873.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 407.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 117.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 166.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.004,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.279,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 54.401,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.839,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 24.138,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}