window.BENCHMARK_DATA = {
  "lastUpdate": 1798792747538,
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
          "id": "98262090c2b3bb26d55d05fa2a0802009e0d1d1d",
          "message": "Pin loaded pages of arrays directly, and binary search loaded ranges without steps\n\nArrays find the pages of values by multiplying with the inverse of the words per page, pin loaded pages without collecting byte ranges, and pin sets pin each page once. Binary searches over ranges of which all pages are loaded run synchronously, like those of resident arrays.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T13:53:23Z",
          "tree_id": "9e49977613744c5e27ce90389137ce227a1a74bc",
          "url": "https://github.com/rubensworks/hdt.js/commit/98262090c2b3bb26d55d05fa2a0802009e0d1d1d"
        },
        "date": 1798725375204,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 218779,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63315,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 221562,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65369,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 218806,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63337,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 221419,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65320,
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
          "id": "3bbfe3d40b4aaafa12780176ea85adce261751db",
          "message": "Pin pages per value as before, which was as fast as pinning them once per set\n\nPin sets that pinned each page once gave no measurable gain, on their own or\nwith the other changes, so they are not needed.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T16:11:24Z",
          "tree_id": "77d7430b0e4a284d07119149d1b2487feba28095",
          "url": "https://github.com/rubensworks/hdt.js/commit/3bbfe3d40b4aaafa12780176ea85adce261751db"
        },
        "date": 1798733679014,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 218687,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63285,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 221470,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65342,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 218714,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63307,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 221327,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65294,
            "unit": "bytes"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "64c2f055245b9eaee3fcfe472bcd0af4623b8d91",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2027-01-01T09:37:24+01:00",
          "tree_id": "f167e9671f3324d8345426dc00297272fa42a609",
          "url": "https://github.com/rubensworks/hdt.js/commit/64c2f055245b9eaee3fcfe472bcd0af4623b8d91"
        },
        "date": 1798792747163,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 218687,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63285,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 221470,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65342,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 218714,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63307,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 221327,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65294,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}