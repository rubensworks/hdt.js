window.BENCHMARK_DATA = {
  "lastUpdate": 1798524272868,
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
          "id": "917f407d73a85720e2dcb0f4f43860a2d592f5db",
          "message": "Copy the strings of new terms, so they do not keep chunks of input in memory\n\nThe strings of terms are often slices of the chunks of text they were\nparsed from, which JavaScript engines such as V8 represent as references\ninto those chunks. The dictionary kept these slices, and so whole chunks,\nwhich made memory use about twice what the memory budget estimates. With\none thread and the default budget of half the heap, creating an HDT file\nfrom LDBC SNB scale 1 ran out of memory. The dictionary now copies the\nstrings of new terms, and keeps those copies as its last terms.",
          "timestamp": "2026-12-29T06:00:59Z",
          "tree_id": "120bd3159f16902af64d20f3cf92989b294683b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/917f407d73a85720e2dcb0f4f43860a2d592f5db"
        },
        "date": 1798524272228,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211555,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60967,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214393,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63216,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211582,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60987,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214248,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63137,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}