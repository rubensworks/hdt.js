window.BENCHMARK_DATA = {
  "lastUpdate": 1798354593658,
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
          "id": "6beb7e73783689e44ad1fdc5b720d9cad408bdd5",
          "message": "Look up the bindings of several patterns together with getBindingsBatch\n\nQuery engines look up many bound patterns in index nested-loop joins. For\ndocuments that are read lazily, such as over HTTP, each lookup waited for\nits own pages, so a block of lookups took one round trip after another.\n\ngetBindingsBatch takes several patterns, advances each lookup until it needs\ndata, loads the pages of all of them together, and repeats until all are\ndone. It returns arrays without waiting when nothing had to be loaded, and\nuses getBindings for documents that read data synchronously. Documents\ndeclare it in the extended RDF/JS source interface, so that Comunica can\npass blocks of bindings to it.\n\nMeasured with a Comunica index nested-loop join that hands it blocks of\n256 bindings (comunica/comunica#2181), against Comunica without it, over\nemulated HTTP (50 ms, 100 Mbit/s) to a remote HDT file, one instance per\nquery template, with the same results as before:\n\n  WatDiv 100:   71.8 s -> 36.8 s\n  BSBM 10k:     35.5 s -> 13.2 s\n  WatDiv 1000:  564 s -> 229 s\n\nWith one binding per lookup instead of blocks of 256, the same join took\n997 s instead of 172 s on WatDiv 1000, and 100 s instead of 29 s on\nWatDiv 100 (with dictionary-encoded terms in both).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T23:57:56Z",
          "tree_id": "da5693f1733a4798db9de72986b9b91fcb2df55f",
          "url": "https://github.com/rubensworks/hdt.js/commit/6beb7e73783689e44ad1fdc5b720d9cad408bdd5"
        },
        "date": 1798329664580,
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
        "date": 1798354593442,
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