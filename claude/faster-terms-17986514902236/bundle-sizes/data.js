window.BENCHMARK_DATA = {
  "lastUpdate": 1798664057913,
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
          "id": "a4cce7cb31d2967198671aa20a3157fd62ea6b9a",
          "message": "Decode the terms of scans in one pass\n\nIf the dictionary data of a role loads synchronously, resolveTerms\nnow checks the cache and decodes missing terms in one loop, instead of\ncollecting misses first, and reuses the term of an id equal to the\nprevious one. idToString no longer allocates a pair per string, and\nPFC blocks are read from their page instead of a view per block.\n\n?P? patterns on WatDiv 100 take about 30% less time.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T17:51:14Z",
          "tree_id": "1ec860535f674d42d15ba18874d0f612a19f8f41",
          "url": "https://github.com/rubensworks/hdt.js/commit/a4cce7cb31d2967198671aa20a3157fd62ea6b9a"
        },
        "date": 1798653250389,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213480,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61574,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216300,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63778,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213507,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61595,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216154,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63724,
            "unit": "bytes"
          }
        ]
      },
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
          "id": "2d71382e3538f641a128182afe69a69cff7d2c06",
          "message": "Benchmark scans of whole patterns\n\nThe lookups in CI stop after 100 quads, so they mostly time setting up a pattern rather than turning ids into terms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:50:38Z",
          "tree_id": "16fe3be0d10d34a2e49ee9e4376ea81fc5f01fdd",
          "url": "https://github.com/rubensworks/hdt.js/commit/2d71382e3538f641a128182afe69a69cff7d2c06"
        },
        "date": 1798664057259,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213480,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61574,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216300,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63778,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213507,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61595,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216154,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63724,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}