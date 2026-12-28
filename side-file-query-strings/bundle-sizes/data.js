window.BENCHMARK_DATA = {
  "lastUpdate": 1798483204364,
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
          "id": "dd185a0bc7216393ad76b94ac3eb1bcfc162ee84",
          "message": "Find files next to URLs with a query string\n\nfromUrl and the info command appended .index.v1-1, .ranks and .counts\nto the whole URL, so for https://example.org/data.hdt?v=1 they fetched\ndata.hdt?v=1.index.v1-1 instead of data.hdt.index.v1-1?v=1. Servers\nthat ignore query strings, as static file servers do, then answered\nwith the HDT file itself. That failed to parse as an index, so every\nlookup that needs the index failed with \"Invalid HDT index: control\ninformation is not of type index\", even with generateIndex. Other\nservers answered 404, so the files were never used.\n\nThe suffixes are now added to the path, before the query string and\nfragment, which are kept, as they may be needed to access the files,\nsuch as a version or a token. This is a string operation, so relative\nURLs in browsers keep working. Local paths are unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T18:29:28Z",
          "tree_id": "214b543c38f8ecd2d1323a17fa155db547357ef1",
          "url": "https://github.com/rubensworks/hdt.js/commit/dd185a0bc7216393ad76b94ac3eb1bcfc162ee84"
        },
        "date": 1798482779594,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211443,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60923,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214270,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63169,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211470,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60946,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214125,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63091,
            "unit": "bytes"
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
        "date": 1798483069416,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211443,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60923,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214270,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63169,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211470,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60946,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214125,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63091,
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
          "id": "cee70940a19784a054e21180143923abf36e9524",
          "message": "Remove the README note on URLs with a query string\n\nAs asked in review. The rule stays documented in the comment of\nfromUrl.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T18:36:05Z",
          "tree_id": "7e1d4cc717df67af1759c84cbd5752de240bd360",
          "url": "https://github.com/rubensworks/hdt.js/commit/cee70940a19784a054e21180143923abf36e9524"
        },
        "date": 1798483203921,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211443,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60923,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214270,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63169,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211470,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60946,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214125,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63091,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}