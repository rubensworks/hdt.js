window.BENCHMARK_DATA = {
  "lastUpdate": 1798792801636,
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
          "id": "f02ff53b86f43ec53d301b7664cbe6f6d30e4c08",
          "message": "Decode the triples of small subject results at once, and scan for the lists of nearby positions\n\nS?? and SP? patterns of which all triples fit the first batch decode them at once instead of scanning them. ?P? patterns find the start of a list shortly after the previous one by counting ones in a few words of a loaded bitmap, instead of selecting it.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T14:03:25Z",
          "tree_id": "8fe6a280eb9b00c77710a19f5b9496acac54e001",
          "url": "https://github.com/rubensworks/hdt.js/commit/f02ff53b86f43ec53d301b7664cbe6f6d30e4c08"
        },
        "date": 1798725989576,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 219316,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63457,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 222082,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65550,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 219343,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63479,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 221939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65500,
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
          "id": "d2b95c49ea438bcf22a5409feffa62309d641f38",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2027-01-01T09:38:22+01:00",
          "tree_id": "8153b4348eef753c688b92c5c6752e94e9cb896c",
          "url": "https://github.com/rubensworks/hdt.js/commit/d2b95c49ea438bcf22a5409feffa62309d641f38"
        },
        "date": 1798792801331,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 219316,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63457,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 222082,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65550,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 219343,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63479,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 221939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65500,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}