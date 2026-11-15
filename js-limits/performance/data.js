window.BENCHMARK_DATA = {
  "lastUpdate": 1794740054466,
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
          "id": "027a4e5daa738552585a7c3b1721e4c2afe9db19",
          "message": "Document what JavaScript lacks to match hdt-cpp\n\nThe remaining gaps with hdt-cpp come from what JavaScript can not do,\nrather than from the algorithms, which are the same. This lists them\nwith the measurements behind them:\n\n- Memory-mapped files: the mmap branch, with a native addon, made\n  WDBench lookups 185-259 µs instead of 20-32 µs per subject once the\n  working set exceeded the page cache of hdt.js, with 0.34 GB of\n  private memory instead of 1.06 GB.\n- Fast comparison of bytes: over contiguous copies of the dictionary\n  sections of WatDiv 100, BSBM 10k and WDBench, string-to-id with the\n  same search as hdt.js took 0.65-1.27 µs against 0.2-0.6 µs for\n  hdt-cpp, and comparing with Buffer.compare made it 1.5 to 3 times\n  slower than comparing bytes in JavaScript.\n- Bit counting: the WebAssembly popcount that counts bitmaps at open\n  was measured 4 times faster than the JavaScript loop.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T10:51:32Z",
          "tree_id": "b0bb39a282275c9b772f51bee07d65a4ce6da465",
          "url": "https://github.com/rubensworks/hdt.js/commit/027a4e5daa738552585a7c3b1721e4c2afe9db19"
        },
        "date": 1794740054199,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 986.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1133.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 225.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 60,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 110.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.687,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.255,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.009,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.094,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.037,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}