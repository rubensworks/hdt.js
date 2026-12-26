window.BENCHMARK_DATA = {
  "lastUpdate": 1798314863313,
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
          "id": "0fadc55f92f16dc2b351686383126e021274fd25",
          "message": "Prototype batched bindings lookups and request time estimates\n\ngetBindingsBatch looks up the bindings of several patterns at once. For\nremote documents, it advances all lookups until each one needs data, loads\nthe pages of all of them together, and returns arrays without waiting when\nnothing has to be loaded. Comunica's prototype index nested-loop join hands\nit blocks of bound patterns.\n\nestimateRequestTime estimates the time to read the results of a pattern from\nthe bytes and requests it needs, so that query engines can weigh reads against\niterations. It is 0 for local and in-memory documents.\n\nOver emulated HTTP (50 ms, 100 Mbit/s), with the Comunica prototype, one-off\nqueries took 37.6 s instead of 71.8 s on WatDiv 100, 13.3 s instead of 35.5 s\non BSBM 10k, and 233 s instead of 554 s on WatDiv 1000. Second passes of BSBM\nquery sequences took 0.6 s instead of 12.4 s.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T19:51:09Z",
          "tree_id": "6d761ddcd3b61d69da33696da36968abc06e8aab",
          "url": "https://github.com/rubensworks/hdt.js/commit/0fadc55f92f16dc2b351686383126e021274fd25"
        },
        "date": 1798314863109,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1277.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1591.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 355.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 117.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 132.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.596,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.849,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.191,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.811,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.22,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.561,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 81.917,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 40.769,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2119.683,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 12.024,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.133,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.123,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.15,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 147.8,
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
            "value": 341.8,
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
            "value": 972.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1684.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}