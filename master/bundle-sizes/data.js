window.BENCHMARK_DATA = {
  "lastUpdate": 1794740579004,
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
          "distinct": false,
          "id": "fa8fa325b3b19a58cf62b2694b54da009ab2a748",
          "message": "Track performance and bundle sizes in CI\n\nLike Comunica, CI now keeps a history of performance and bundle sizes\nwith github-action-benchmark, which alerts on regressions, and compares\npull requests with their base commit in a comment. CodSpeed, the only\nperformance check so far, needs a token for private repositories, and\nits simulated benchmarks of the test files keep no history.\n\n- perf/scale.ts times writing, merging, indexing, opening, searching and\n  updating a generated dataset of a million triples, in about 15 s.\n  Shared machines vary between runs (by up to 25% here), so CI takes the\n  best of 2 runs, and alerts above 150%.\n- test/browser/sizes.js bundles the packed package with webpack and vite,\n  importing everything, or only HdtDocument, and measures the minified\n  and gzipped sizes: 164-167 kB and 49-50 kB. Both imports are equally\n  large, since bundlers can not leave out parts of a CommonJS package.\n  Sizes are deterministic, so CI alerts above 102%.\n- Pull requests measure their base commit with these scripts in the same\n  job, and update one comment per comparison.\n- Results are stored per branch on the gh-pages branch of this\n  repository, which CI creates if needed, by one job, so that two jobs\n  do not push at the same time.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T08:34:02Z",
          "tree_id": "18d8faf72428788ff377111ea4cd9b57c5460e52",
          "url": "https://github.com/rubensworks/hdt.js/commit/fa8fa325b3b19a58cf62b2694b54da009ab2a748"
        },
        "date": 1794732883564,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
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
          "id": "93595f0ed841c30eef295b0f146187de4acc8cce",
          "message": "Document what JavaScript lacks to match hdt-cpp\n\nThe remaining gaps with hdt-cpp come from what JavaScript can not do,\nrather than from the algorithms, which are the same. This lists them\nwith the measurements behind them:\n\n- Memory-mapped files: the mmap branch, with a native addon, made\n  WDBench lookups take 20-32 µs instead of 185-259 µs per subject once\n  the working set exceeded the page cache of hdt.js, with 0.34 GB of\n  private memory instead of 1.06 GB.\n- Fast comparison of bytes: over contiguous copies of the dictionary\n  sections of WatDiv 100, BSBM 10k and WDBench, string-to-id with the\n  same search as hdt.js took 0.65-1.27 µs against 0.2-0.6 µs for\n  hdt-cpp, and comparing with Buffer.compare made it 1.5 to 3 times\n  slower than comparing bytes in JavaScript.\n- Bit counting: the WebAssembly popcount that counts bitmaps at open\n  was measured 4 times faster than the JavaScript loop.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T11:01:24Z",
          "tree_id": "b0bb39a282275c9b772f51bee07d65a4ce6da465",
          "url": "https://github.com/rubensworks/hdt.js/commit/93595f0ed841c30eef295b0f146187de4acc8cce"
        },
        "date": 1794740578709,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}