window.BENCHMARK_DATA = {
  "lastUpdate": 1798462902938,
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
          "id": "96b5712588bec624d98f44a890c94af43a60690d",
          "message": "Explain how to use rank directories of files on other servers\n\nHDT files and indexes are often published on servers that applications\ncan not write ranks files to, so opening them over HTTP reads all their\nbitmaps. The README only showed generating ranks files from Node.js and\nreading them from local files.\n\nIt now shows generating them with hdt-js ranks for a URL, and passing\nthem from local files, from the application's own server, or as bundled\nbytes, and what happens if they are stale or missing. On WatDiv with 109\nmillion triples (814 MB, index of 430 MB, ranks files of 102 KB and\n8 KB), opening over emulated HTTP (50 ms, 100 Mbit/s) reads 18.9 MB in\n1.9 s without ranks files, 2.5 MB in 0.3 s with ranks files on another\nserver, and 2.4 MB in 0.25 s with bundled ones. Stale and missing ranks\nfiles fell back to reading the bitmaps, with the same results.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T12:35:07Z",
          "tree_id": "51e6fcddbef7ac4273cfd16db6de6ceb1589c392",
          "url": "https://github.com/rubensworks/hdt.js/commit/96b5712588bec624d98f44a890c94af43a60690d"
        },
        "date": 1798375109738,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1013.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1267.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 302.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 93.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 105,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.994,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.193,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 42.526,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.018,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.572,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.818,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.926,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 31.194,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1783.937,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.764,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.97,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.63,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.643,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 115.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 333.6,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 961.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1363.8,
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
          "id": "5987d1b15c5201333b81e6b1e9e48f41d842460e",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-28T13:59:42+01:00",
          "tree_id": "a2233b0512ad9c1ad1191cfc54d3a55be0e9fb9d",
          "url": "https://github.com/rubensworks/hdt.js/commit/5987d1b15c5201333b81e6b1e9e48f41d842460e"
        },
        "date": 1798462887350,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1156.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1490.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 342,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 116.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 133.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.836,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.658,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.1,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 43.429,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.323,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.897,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 74.676,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 38.101,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2070.398,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.785,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.41,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.163,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.964,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 134.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 337.6,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 964.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1571.6,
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
          "id": "c08981e8139acbef28da3dbf3a55c250bf1321ff",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-28T13:59:48+01:00",
          "tree_id": "6c03cef0c5da936d737a9893634ec9396e0d86a1",
          "url": "https://github.com/rubensworks/hdt.js/commit/c08981e8139acbef28da3dbf3a55c250bf1321ff"
        },
        "date": 1798462902362,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 897.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1094.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 272.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 86,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 89.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.264,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.759,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.536,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 32.824,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.851,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.066,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 57.292,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.166,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1569.586,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.493,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.521,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.159,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.356,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 100.8,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 336,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 971.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1178.2,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}