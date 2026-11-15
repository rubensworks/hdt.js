window.BENCHMARK_DATA = {
  "lastUpdate": 1794750313757,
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
          "id": "29648d3fb3029aeda2830b1710136bbd554735f8",
          "message": "Match variables that a query does not use without binding them\n\nBindings of patterns decode the terms of all their variables, also of\nvariables that occur only once in a query and are not projected, such\nas ?v1 to ?v6 of WatDiv's C3 (SELECT ?v0 over a star of six patterns).\nTheir values are never needed, but every one of them is decoded and\ncarried through the joins of Comunica.\n\nmatchBindings and getBindings now accept an option of unused variables,\nwhich are matched as wildcards that are not bound. Bindings are not\nordered on an unused variable, so patterns of which it would be the key\nof the order are produced unordered. Documents, unions, and datasets\ndeclare this as the feature `unusedVariables`, for query engines that\ncan tell which variables a query does not use, such as a Comunica\nprototype that passes them for variables that occur once in a query, in\na triple pattern.\n\nMeasured with that prototype on WatDiv 100 through Comunica's SPARQL\nendpoint, two runs each (results identical to rdf-stores' ordered\nstore in all runs):\n\n- Total query time: 10.08 s and 8.99 s without the option, 6.85 s and\n  7.00 s with it, against 6.86 s for the ordered store.\n- C3: 8.25 s and 7.22 s, against 5.21 s and 5.17 s (store: 5.56 s).\n- C1: 0.23 s and 0.25 s, against 0.16 s and 0.21 s.\n- Other templates have no unused variables or are within noise, as are\n  BSBM's queries, which have none.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T12:39:49Z",
          "tree_id": "7507502e180ae5c1009c9c8a4f271db114758f20",
          "url": "https://github.com/rubensworks/hdt.js/commit/29648d3fb3029aeda2830b1710136bbd554735f8"
        },
        "date": 1794746553259,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163932,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48784,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167515,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50485,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163959,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48794,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167366,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50409,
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
          "id": "3b76c15b7bbfc9eb44fb039a2be2c4fd707ccef3",
          "message": "Bind unused variables that occur more than once in a pattern\n\nThe equality checks for a variable that is both the subject and predicate,\nor both the predicate and object, of a pattern only ran on bound variables.\nSo if such a variable was passed as unused, ?x ?x ?o matched every triple.\nA variable that occurs more than once is now bound anyway,\nsince its occurrences must be compared.\nComunica only passes variables that occur once in the whole query,\nso this only affected other callers.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T13:42:07Z",
          "tree_id": "93da320fc3ac121e1bc46544e555a4fa6e7761fb",
          "url": "https://github.com/rubensworks/hdt.js/commit/3b76c15b7bbfc9eb44fb039a2be2c4fd707ccef3"
        },
        "date": 1794750313454,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163971,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48788,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167556,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50497,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163998,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48798,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167407,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50419,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}