window.BENCHMARK_DATA = {
  "lastUpdate": 1797936449079,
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
          "id": "f618ac214d1f00306a80b09275587fbcc655be7a",
          "message": "Say rank directories instead of ranks in the README\n\nThe README called rank directories \"ranks\" in one sentence of the\nsection on large files, while the rest of it and docs/ranks.md say rank\ndirectory, which is the term for such counts in the literature on rank\nand select. Code, option names and file names keep ranks.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:40:00Z",
          "tree_id": "3fe949e16c2b8522aacb660c7aae2041bb6e28f2",
          "url": "https://github.com/rubensworks/hdt.js/commit/f618ac214d1f00306a80b09275587fbcc655be7a"
        },
        "date": 1797936110049,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1579,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2001.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 415.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 140.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 190.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.14,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.545,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.439,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 48.289,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.985,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 6,
            "unit": "ms"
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
          "id": "92f5e1e6921ccc6f71afbcac08c89228f7350014",
          "message": "Limit the retries of the test of conflicting commits\n\nThe test of commits of generations that another writer committed hides\nthe other commit from the first writer, so each retry conflicts again.\nWith the default of 50 retries and their random back-off, the failing\nupdate took 2.6 s of the test's 2.5 to 2.8 s on Node 26 locally, and it\nexceeded Jest's timeout of 5 s on a slower CI runner (Node 26 job of\nfd218e7, which only changed documentation). With 2 retries, the test\nstill covers retrying and giving up, and takes 85 ms. All 782 tests\npass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:45:42Z",
          "tree_id": "bedfbc7a40c6569fdb1df7e89cba1c44f30b76c8",
          "url": "https://github.com/rubensworks/hdt.js/commit/92f5e1e6921ccc6f71afbcac08c89228f7350014"
        },
        "date": 1797936448649,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1582.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1850.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 392.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 135.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 201.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.865,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.37,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.769,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.032,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.347,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.6,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}