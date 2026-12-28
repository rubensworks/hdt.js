window.BENCHMARK_DATA = {
  "lastUpdate": 1798462901067,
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
          "id": "96b5712588bec624d98f44a890c94af43a60690d",
          "message": "Explain how to use rank directories of files on other servers\n\nHDT files and indexes are often published on servers that applications\ncan not write ranks files to, so opening them over HTTP reads all their\nbitmaps. The README only showed generating ranks files from Node.js and\nreading them from local files.\n\nIt now shows generating them with hdt-js ranks for a URL, and passing\nthem from local files, from the application's own server, or as bundled\nbytes, and what happens if they are stale or missing. On WatDiv with 109\nmillion triples (814 MB, index of 430 MB, ranks files of 102 KB and\n8 KB), opening over emulated HTTP (50 ms, 100 Mbit/s) reads 18.9 MB in\n1.9 s without ranks files, 2.5 MB in 0.3 s with ranks files on another\nserver, and 2.4 MB in 0.25 s with bundled ones. Stale and missing ranks\nfiles fell back to reading the bitmaps, with the same results.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T12:35:07Z",
          "tree_id": "51e6fcddbef7ac4273cfd16db6de6ceb1589c392",
          "url": "https://github.com/rubensworks/hdt.js/commit/96b5712588bec624d98f44a890c94af43a60690d"
        },
        "date": 1798375107804,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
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
          "id": "5987d1b15c5201333b81e6b1e9e48f41d842460e",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-28T13:59:42+01:00",
          "tree_id": "a2233b0512ad9c1ad1191cfc54d3a55be0e9fb9d",
          "url": "https://github.com/rubensworks/hdt.js/commit/5987d1b15c5201333b81e6b1e9e48f41d842460e"
        },
        "date": 1798462885124,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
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
          "id": "c08981e8139acbef28da3dbf3a55c250bf1321ff",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-28T13:59:48+01:00",
          "tree_id": "6c03cef0c5da936d737a9893634ec9396e0d86a1",
          "url": "https://github.com/rubensworks/hdt.js/commit/c08981e8139acbef28da3dbf3a55c250bf1321ff"
        },
        "date": 1798462900693,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}