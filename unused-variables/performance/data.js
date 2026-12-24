window.BENCHMARK_DATA = {
  "lastUpdate": 1798078666231,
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
          "id": "29648d3fb3029aeda2830b1710136bbd554735f8",
          "message": "Match variables that a query does not use without binding them\n\nBindings of patterns decode the terms of all their variables, also of\nvariables that occur only once in a query and are not projected, such\nas ?v1 to ?v6 of WatDiv's C3 (SELECT ?v0 over a star of six patterns).\nTheir values are never needed, but every one of them is decoded and\ncarried through the joins of Comunica.\n\nmatchBindings and getBindings now accept an option of unused variables,\nwhich are matched as wildcards that are not bound. Bindings are not\nordered on an unused variable, so patterns of which it would be the key\nof the order are produced unordered. Documents, unions, and datasets\ndeclare this as the feature `unusedVariables`, for query engines that\ncan tell which variables a query does not use, such as a Comunica\nprototype that passes them for variables that occur once in a query, in\na triple pattern.\n\nMeasured with that prototype on WatDiv 100 through Comunica's SPARQL\nendpoint, two runs each (results identical to rdf-stores' ordered\nstore in all runs):\n\n- Total query time: 10.08 s and 8.99 s without the option, 6.85 s and\n  7.00 s with it, against 6.86 s for the ordered store.\n- C3: 8.25 s and 7.22 s, against 5.21 s and 5.17 s (store: 5.56 s).\n- C1: 0.23 s and 0.25 s, against 0.16 s and 0.21 s.\n- Other templates have no unused variables or are within noise, as are\n  BSBM's queries, which have none.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T12:39:49Z",
          "tree_id": "7507502e180ae5c1009c9c8a4f271db114758f20",
          "url": "https://github.com/rubensworks/hdt.js/commit/29648d3fb3029aeda2830b1710136bbd554735f8"
        },
        "date": 1794746555395,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1232.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1498.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 305.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 93.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 153.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.805,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.029,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.943,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.51,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.587,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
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
          "id": "3b76c15b7bbfc9eb44fb039a2be2c4fd707ccef3",
          "message": "Bind unused variables that occur more than once in a pattern\n\nThe equality checks for a variable that is both the subject and predicate,\nor both the predicate and object, of a pattern only ran on bound variables.\nSo if such a variable was passed as unused, ?x ?x ?o matched every triple.\nA variable that occurs more than once is now bound anyway,\nsince its occurrences must be compared.\nComunica only passes variables that occur once in the whole query,\nso this only affected other callers.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T13:42:07Z",
          "tree_id": "93da320fc3ac121e1bc46544e555a4fa6e7761fb",
          "url": "https://github.com/rubensworks/hdt.js/commit/3b76c15b7bbfc9eb44fb039a2be2c4fd707ccef3"
        },
        "date": 1794750314885,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1370,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1647.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 309.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 108,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 156.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.621,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.774,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 43.917,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.443,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.964,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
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
          "id": "07583af5ed9f66dc576076d15763a7deaea24f1e",
          "message": "Merge master into unused-variables\n\nMaster renamed the query methods after RDF/JS and Comunica, made the\nterms of matchBindings optional, and gave it an offset and a limit.\nHdtDocument.matchBindings, matchBindingBatches and bindingsSteps now\ntake both IMatchOptions and IMatchBindingsOptions, and boundVariables\naccepts missing terms. HdtUnion and HdtDatasetSource keep only\nIMatchBindingsOptions, since they do not apply an offset or limit\nacross documents. All 787 tests pass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:14:23Z",
          "tree_id": "03837038cbbaf5952d958647a22ee3e5b8e73445",
          "url": "https://github.com/rubensworks/hdt.js/commit/07583af5ed9f66dc576076d15763a7deaea24f1e"
        },
        "date": 1797938167472,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1314.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1605.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 299.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 108.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 157.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.391,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.641,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 43.329,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.504,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.871,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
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
          "id": "89593f203cc07d7337755eeb1232705db8ff0315",
          "message": "Merge master into unused-variables\n\nConflicts:\n- HdtDocument: master moved the comment of the class back above the\n  class, after it had ended up above IHdtDocumentArgs. Kept\n  IMatchBindingsOptions and boundVariables of this branch, without the\n  stray comment.\n- HdtUnion: kept the imports of both sides.\n\nThe copy of Comunica's extended RDF/JS source that master added now also\nhas the members of comunica/comunica#1998, which this branch implements:\nthe unusedVariables option of matchBindings and getBindings, and the\nunusedVariables feature. tsc, lint, and all 787 tests pass, at 100%\ncoverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T12:26:58Z",
          "tree_id": "04ce1eedf7ce40ac5575763f8c52e4b8700bced4",
          "url": "https://github.com/rubensworks/hdt.js/commit/89593f203cc07d7337755eeb1232705db8ff0315"
        },
        "date": 1798029268073,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1082,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1105.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 212.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 70.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.401,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.828,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.831,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.01,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.932,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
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
          "id": "b82093281e7fe983d746b67b7e7640ab93513cdf",
          "message": "Describe unused variables only as variables that must not be bound\n\nAs suggested in review.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T02:16:15Z",
          "tree_id": "10d3ada129e6e79949016c428038d72c1f3304d9",
          "url": "https://github.com/rubensworks/hdt.js/commit/b82093281e7fe983d746b67b7e7640ab93513cdf"
        },
        "date": 1798078665858,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1667.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1933.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 409,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 120.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 158.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.763,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.833,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 56.926,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 51.514,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 24.958,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.3,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}