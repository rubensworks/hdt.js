window.BENCHMARK_DATA = {
  "lastUpdate": 1798483206222,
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
          "id": "dd185a0bc7216393ad76b94ac3eb1bcfc162ee84",
          "message": "Find files next to URLs with a query string\n\nfromUrl and the info command appended .index.v1-1, .ranks and .counts\nto the whole URL, so for https://example.org/data.hdt?v=1 they fetched\ndata.hdt?v=1.index.v1-1 instead of data.hdt.index.v1-1?v=1. Servers\nthat ignore query strings, as static file servers do, then answered\nwith the HDT file itself. That failed to parse as an index, so every\nlookup that needs the index failed with \"Invalid HDT index: control\ninformation is not of type index\", even with generateIndex. Other\nservers answered 404, so the files were never used.\n\nThe suffixes are now added to the path, before the query string and\nfragment, which are kept, as they may be needed to access the files,\nsuch as a version or a token. This is a string operation, so relative\nURLs in browsers keep working. Local paths are unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T18:29:28Z",
          "tree_id": "214b543c38f8ecd2d1323a17fa155db547357ef1",
          "url": "https://github.com/rubensworks/hdt.js/commit/dd185a0bc7216393ad76b94ac3eb1bcfc162ee84"
        },
        "date": 1798482781160,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 945.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1173.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 276.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 122.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.129,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.114,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.932,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.698,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.656,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.339,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.659,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.59,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1590.428,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.409,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.191,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.812,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.656,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 154.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 34.6,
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
            "value": 330.6,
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
            "value": 962.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1394.2,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "e9a7419b303ff6dd034a0ebd89061b41eedfe995",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-28T19:35:54+01:00",
          "tree_id": "7e1d4cc717df67af1759c84cbd5752de240bd360",
          "url": "https://github.com/rubensworks/hdt.js/commit/e9a7419b303ff6dd034a0ebd89061b41eedfe995"
        },
        "date": 1798483071396,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1424.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1766.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 388.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 128.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 130.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.809,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.628,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 56.412,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 53.345,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.212,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 11.464,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 75.102,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.707,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2197.905,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.119,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.839,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.524,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.995,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 204.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 46.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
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
            "value": 348.4,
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
            "value": 992.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1865.1,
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
          "id": "cee70940a19784a054e21180143923abf36e9524",
          "message": "Remove the README note on URLs with a query string\n\nAs asked in review. The rule stays documented in the comment of\nfromUrl.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T18:36:05Z",
          "tree_id": "7e1d4cc717df67af1759c84cbd5752de240bd360",
          "url": "https://github.com/rubensworks/hdt.js/commit/cee70940a19784a054e21180143923abf36e9524"
        },
        "date": 1798483205790,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 961.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1179.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 275.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 115.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.1,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.067,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.635,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.294,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.78,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.876,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 49.864,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.943,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1589.095,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.319,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.87,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.911,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.663,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 154.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 35.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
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
            "value": 332.9,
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
            "value": 965.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1383.6,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}