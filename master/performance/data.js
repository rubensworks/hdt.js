window.BENCHMARK_DATA = {
  "lastUpdate": 1794740580747,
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
          "distinct": false,
          "id": "fa8fa325b3b19a58cf62b2694b54da009ab2a748",
          "message": "Track performance and bundle sizes in CI\n\nLike Comunica, CI now keeps a history of performance and bundle sizes\nwith github-action-benchmark, which alerts on regressions, and compares\npull requests with their base commit in a comment. CodSpeed, the only\nperformance check so far, needs a token for private repositories, and\nits simulated benchmarks of the test files keep no history.\n\n- perf/scale.ts times writing, merging, indexing, opening, searching and\n  updating a generated dataset of a million triples, in about 15 s.\n  Shared machines vary between runs (by up to 25% here), so CI takes the\n  best of 2 runs, and alerts above 150%.\n- test/browser/sizes.js bundles the packed package with webpack and vite,\n  importing everything, or only HdtDocument, and measures the minified\n  and gzipped sizes: 164-167 kB and 49-50 kB. Both imports are equally\n  large, since bundlers can not leave out parts of a CommonJS package.\n  Sizes are deterministic, so CI alerts above 102%.\n- Pull requests measure their base commit with these scripts in the same\n  job, and update one comment per comparison.\n- Results are stored per branch on the gh-pages branch of this\n  repository, which CI creates if needed, by one job, so that two jobs\n  do not push at the same time.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T08:34:02Z",
          "tree_id": "18d8faf72428788ff377111ea4cd9b57c5460e52",
          "url": "https://github.com/rubensworks/hdt.js/commit/fa8fa325b3b19a58cf62b2694b54da009ab2a748"
        },
        "date": 1794732885110,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1594,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1793.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 390.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 178.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.196,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.968,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.869,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.151,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.836,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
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
          "id": "93595f0ed841c30eef295b0f146187de4acc8cce",
          "message": "Document what JavaScript lacks to match hdt-cpp\n\nThe remaining gaps with hdt-cpp come from what JavaScript can not do,\nrather than from the algorithms, which are the same. This lists them\nwith the measurements behind them:\n\n- Memory-mapped files: the mmap branch, with a native addon, made\n  WDBench lookups take 20-32 µs instead of 185-259 µs per subject once\n  the working set exceeded the page cache of hdt.js, with 0.34 GB of\n  private memory instead of 1.06 GB.\n- Fast comparison of bytes: over contiguous copies of the dictionary\n  sections of WatDiv 100, BSBM 10k and WDBench, string-to-id with the\n  same search as hdt.js took 0.65-1.27 µs against 0.2-0.6 µs for\n  hdt-cpp, and comparing with Buffer.compare made it 1.5 to 3 times\n  slower than comparing bytes in JavaScript.\n- Bit counting: the WebAssembly popcount that counts bitmaps at open\n  was measured 4 times faster than the JavaScript loop.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T11:01:24Z",
          "tree_id": "b0bb39a282275c9b772f51bee07d65a4ce6da465",
          "url": "https://github.com/rubensworks/hdt.js/commit/93595f0ed841c30eef295b0f146187de4acc8cce"
        },
        "date": 1794740580467,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1311.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1567.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 308.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 100.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 169.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.839,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.627,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 43.052,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 38.841,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.634,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}