window.BENCHMARK_DATA = {
  "lastUpdate": 1798805180784,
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
          "id": "e103679fff6651c0c380eb791efc9ec0198ea595",
          "message": "Rerun the lookups and opening times of the comparison on the current master\n\nThe JavaScript runner built the combinations of the ids of a pattern within\nthe time of its scan. They now count as term lookups.\n\nLookups and startup were rerun with all implementations on another machine\nwith 4 vCPUs and 16 GB of RAM. Creation keeps its results with hdt.js 0.2.0.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2027-01-01T12:02:56Z",
          "tree_id": "7a6ee722aeb580b7a4afa0bc193f1c6872a4d9db",
          "url": "https://github.com/rubensworks/hdt.js/commit/e103679fff6651c0c380eb791efc9ec0198ea595"
        },
        "date": 1798805180376,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 220104,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63809,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 222838,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65893,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 220131,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63831,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 222695,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65850,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}