window.BENCHMARK_DATA = {
  "lastUpdate": 1798573229898,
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
          "id": "4e659c6b3f349d528bece68516218e6bd033458d",
          "message": "Cap the young generation of create workers\n\nV8 lets the young generation of each worker grow to more than 100 MiB,\nwhich parsing fills with garbage, so every thread of hdt-js create took\nthat much memory beside its share of the memory budget.\nWorkers now get at most 16 MiB.\n\nOn WatDiv with 10.9 million triples and 4 threads, the peak memory drops\nfrom 1465 to 987 MiB by default, and from 1161 to 684 MiB with\n--memory-budget 256M, at the same speed. On BSBM with 3.6 million\ntriples, it drops from 1434 to 947 MiB and from 1190 to 727 MiB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T19:36:51Z",
          "tree_id": "a427441de1c8820fbb64768312b49bd715f10510",
          "url": "https://github.com/rubensworks/hdt.js/commit/4e659c6b3f349d528bece68516218e6bd033458d"
        },
        "date": 1798573229616,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212745,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61387,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215560,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63623,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212772,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61409,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215414,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63571,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}