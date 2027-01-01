window.BENCHMARK_DATA = {
  "lastUpdate": 1798790872882,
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
          "id": "6d0cca6fe063845652473d0417c4f09bdadfae46",
          "message": "Fix growing shared buffers that other threads grew just before\n\nWhen another thread grew a buffer between the length check and the call\nto grow, the call asked for less than the current length, which throws,\nand the error was rethrown because the length had not changed since it\nwas read. This made multi-threaded create fail with\n\"SharedArrayBuffer.prototype.grow: Invalid length parameter\".",
          "timestamp": "2027-01-01T08:05:01Z",
          "tree_id": "08dca0a17b2e03432c41bc429a63ba98b6231183",
          "url": "https://github.com/rubensworks/hdt.js/commit/6d0cca6fe063845652473d0417c4f09bdadfae46"
        },
        "date": 1798790872577,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}