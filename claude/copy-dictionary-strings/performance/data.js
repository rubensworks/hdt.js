window.BENCHMARK_DATA = {
  "lastUpdate": 1798524274994,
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
          "id": "917f407d73a85720e2dcb0f4f43860a2d592f5db",
          "message": "Copy the strings of new terms, so they do not keep chunks of input in memory\n\nThe strings of terms are often slices of the chunks of text they were\nparsed from, which JavaScript engines such as V8 represent as references\ninto those chunks. The dictionary kept these slices, and so whole chunks,\nwhich made memory use about twice what the memory budget estimates. With\none thread and the default budget of half the heap, creating an HDT file\nfrom LDBC SNB scale 1 ran out of memory. The dictionary now copies the\nstrings of new terms, and keeps those copies as its last terms.",
          "timestamp": "2026-12-29T06:00:59Z",
          "tree_id": "120bd3159f16902af64d20f3cf92989b294683b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/917f407d73a85720e2dcb0f4f43860a2d592f5db"
        },
        "date": 1798524274172,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1007.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1208.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 274.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 88.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 92.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.263,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.936,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.029,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.432,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.038,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.172,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.727,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.851,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1576.159,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.222,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.246,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.184,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.261,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 137,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 32.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 335.3,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 969.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1143.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}