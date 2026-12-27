window.BENCHMARK_DATA = {
  "lastUpdate": 1798354595277,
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
          "id": "6beb7e73783689e44ad1fdc5b720d9cad408bdd5",
          "message": "Look up the bindings of several patterns together with getBindingsBatch\n\nQuery engines look up many bound patterns in index nested-loop joins. For\ndocuments that are read lazily, such as over HTTP, each lookup waited for\nits own pages, so a block of lookups took one round trip after another.\n\ngetBindingsBatch takes several patterns, advances each lookup until it needs\ndata, loads the pages of all of them together, and repeats until all are\ndone. It returns arrays without waiting when nothing had to be loaded, and\nuses getBindings for documents that read data synchronously. Documents\ndeclare it in the extended RDF/JS source interface, so that Comunica can\npass blocks of bindings to it.\n\nMeasured with a Comunica index nested-loop join that hands it blocks of\n256 bindings (comunica/comunica#2181), against Comunica without it, over\nemulated HTTP (50 ms, 100 Mbit/s) to a remote HDT file, one instance per\nquery template, with the same results as before:\n\n  WatDiv 100:   71.8 s -> 36.8 s\n  BSBM 10k:     35.5 s -> 13.2 s\n  WatDiv 1000:  564 s -> 229 s\n\nWith one binding per lookup instead of blocks of 256, the same join took\n997 s instead of 172 s on WatDiv 1000, and 100 s instead of 29 s on\nWatDiv 100 (with dictionary-encoded terms in both).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T23:57:56Z",
          "tree_id": "da5693f1733a4798db9de72986b9b91fcb2df55f",
          "url": "https://github.com/rubensworks/hdt.js/commit/6beb7e73783689e44ad1fdc5b720d9cad408bdd5"
        },
        "date": 1798329666289,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1031.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1253.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 268.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 123.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.592,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.698,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.205,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.762,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.16,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.048,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 50.251,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.901,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1599.025,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.16,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.199,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.946,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.66,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 132.3,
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
            "value": 333.4,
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
            "value": 970.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1378.4,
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
          "id": "a403a901f6da34a67d8730262ed3d28a6b8d66bd",
          "message": "Shorten the getBindingsBatch docs and drop Comunica PR references\n\nAs asked in review: the header of the copied source interface no longer\nlists Comunica pull requests, the docs of getBindingsBatch are shorter,\nand the README mentions the method in one sentence.\n\nThe docs do not call the method synchronous, because it returns a\npromise when data has to be loaded first.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T06:50:39Z",
          "tree_id": "ab6d3d7e3419275a2f7406afa9957237a7b74e18",
          "url": "https://github.com/rubensworks/hdt.js/commit/a403a901f6da34a67d8730262ed3d28a6b8d66bd"
        },
        "date": 1798354595094,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1326,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1642,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 375.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 120.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 120.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.389,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.524,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.063,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.482,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.863,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.486,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.162,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.178,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2165.922,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.77,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.622,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.072,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.966,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 150.7,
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
            "value": 336.2,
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
            "value": 974.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1749.4,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}