window.BENCHMARK_DATA = {
  "lastUpdate": 1798314861955,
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
          "id": "0fadc55f92f16dc2b351686383126e021274fd25",
          "message": "Prototype batched bindings lookups and request time estimates\n\ngetBindingsBatch looks up the bindings of several patterns at once. For\nremote documents, it advances all lookups until each one needs data, loads\nthe pages of all of them together, and returns arrays without waiting when\nnothing has to be loaded. Comunica's prototype index nested-loop join hands\nit blocks of bound patterns.\n\nestimateRequestTime estimates the time to read the results of a pattern from\nthe bytes and requests it needs, so that query engines can weigh reads against\niterations. It is 0 for local and in-memory documents.\n\nOver emulated HTTP (50 ms, 100 Mbit/s), with the Comunica prototype, one-off\nqueries took 37.6 s instead of 71.8 s on WatDiv 100, 13.3 s instead of 35.5 s\non BSBM 10k, and 233 s instead of 554 s on WatDiv 1000. Second passes of BSBM\nquery sequences took 0.6 s instead of 12.4 s.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T19:51:09Z",
          "tree_id": "6d761ddcd3b61d69da33696da36968abc06e8aab",
          "url": "https://github.com/rubensworks/hdt.js/commit/0fadc55f92f16dc2b351686383126e021274fd25"
        },
        "date": 1798314861710,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 196513,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57292,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 199610,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59555,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 196540,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57314,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 199461,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59485,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}