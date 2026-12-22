window.BENCHMARK_DATA = {
  "lastUpdate": 1797936446981,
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
          "id": "f618ac214d1f00306a80b09275587fbcc655be7a",
          "message": "Say rank directories instead of ranks in the README\n\nThe README called rank directories \"ranks\" in one sentence of the\nsection on large files, while the rest of it and docs/ranks.md say rank\ndirectory, which is the term for such counts in the literature on rank\nand select. Code, option names and file names keep ranks.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:40:00Z",
          "tree_id": "3fe949e16c2b8522aacb660c7aae2041bb6e28f2",
          "url": "https://github.com/rubensworks/hdt.js/commit/f618ac214d1f00306a80b09275587fbcc655be7a"
        },
        "date": 1797936107109,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "id": "92f5e1e6921ccc6f71afbcac08c89228f7350014",
          "message": "Limit the retries of the test of conflicting commits\n\nThe test of commits of generations that another writer committed hides\nthe other commit from the first writer, so each retry conflicts again.\nWith the default of 50 retries and their random back-off, the failing\nupdate took 2.6 s of the test's 2.5 to 2.8 s on Node 26 locally, and it\nexceeded Jest's timeout of 5 s on a slower CI runner (Node 26 job of\nfd218e7, which only changed documentation). With 2 retries, the test\nstill covers retrying and giving up, and takes 85 ms. All 782 tests\npass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:45:42Z",
          "tree_id": "bedfbc7a40c6569fdb1df7e89cba1c44f30b76c8",
          "url": "https://github.com/rubensworks/hdt.js/commit/92f5e1e6921ccc6f71afbcac08c89228f7350014"
        },
        "date": 1797936446467,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}