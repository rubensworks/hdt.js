window.BENCHMARK_DATA = {
  "lastUpdate": 1798621479542,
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
          "id": "677109f9091db3dc228e615c68dee52be76dff4a",
          "message": "Touch and pin pages that consecutive ranges share once\n\nensureRanges added a page to the needed pages once per range that it\ncovers. Scans pass many ranges that share pages, so after a miss, the\ncache touched and pinned the same page up to thousands of times.\nTouching deletes and re-adds a page in the cache's set, which took 10%\nof the CPU time of predicate scans of WatDiv 1000, of which the arrays\ndo not fit in the default cache. The pages that are read are the same.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T09:00:51Z",
          "tree_id": "aa01a7a9c80897c9e7f28782d93cc3d1f4f780c0",
          "url": "https://github.com/rubensworks/hdt.js/commit/677109f9091db3dc228e615c68dee52be76dff4a"
        },
        "date": 1798621479327,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212776,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61397,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215587,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63632,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212803,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61419,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215441,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63581,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}