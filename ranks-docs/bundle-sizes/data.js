window.BENCHMARK_DATA = {
  "lastUpdate": 1797926557313,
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
          "id": "5df18257299a6f4214c656777070f939685aa002",
          "message": "Document the format and purpose of rank directories\n\nThe README tells how to write and use .ranks files, but not what they\ncontain, why paged bitmaps need them, or when they are ignored, which\nwas only in the doc comments of RankDirectory and PagedBitmap.\n\ndocs/ranks.md now explains why paged bitmaps would otherwise be read\nonce when opening, what that saves (6.6 GB in about 3 minutes against 2\nto 3 seconds for LOD-a-lot over HTTP, and 1.89 MB against 236 KB for\nWatDiv with a residentSize of 64 KiB), which files and methods are\ninvolved, the byte layout, how directories are validated against their\nbitmaps, and the decoded rank directory of test/assets/synthetic.hdt,\nwhich equals what serializeRanks produces for it. The README links to it.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T08:01:00Z",
          "tree_id": "1f8b0fd3303c9a4309fcb25925671b8a65a58472",
          "url": "https://github.com/rubensworks/hdt.js/commit/5df18257299a6f4214c656777070f939685aa002"
        },
        "date": 1797926557001,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163536,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48673,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167126,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50386,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163563,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48683,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 166978,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50306,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}