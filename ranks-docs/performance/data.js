window.BENCHMARK_DATA = {
  "lastUpdate": 1797926559077,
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
          "id": "5df18257299a6f4214c656777070f939685aa002",
          "message": "Document the format and purpose of rank directories\n\nThe README tells how to write and use .ranks files, but not what they\ncontain, why paged bitmaps need them, or when they are ignored, which\nwas only in the doc comments of RankDirectory and PagedBitmap.\n\ndocs/ranks.md now explains why paged bitmaps would otherwise be read\nonce when opening, what that saves (6.6 GB in about 3 minutes against 2\nto 3 seconds for LOD-a-lot over HTTP, and 1.89 MB against 236 KB for\nWatDiv with a residentSize of 64 KiB), which files and methods are\ninvolved, the byte layout, how directories are validated against their\nbitmaps, and the decoded rank directory of test/assets/synthetic.hdt,\nwhich equals what serializeRanks produces for it. The README links to it.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T08:01:00Z",
          "tree_id": "1f8b0fd3303c9a4309fcb25925671b8a65a58472",
          "url": "https://github.com/rubensworks/hdt.js/commit/5df18257299a6f4214c656777070f939685aa002"
        },
        "date": 1797926558768,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1330.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1459.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 231.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 71.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 128.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.598,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.021,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 35.683,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 30.96,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.406,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}