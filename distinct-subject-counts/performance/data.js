window.BENCHMARK_DATA = {
  "lastUpdate": 1794764255859,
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
          "id": "b9f040920d315cd0eadcb854158400be78e0c0c9",
          "message": "Count distinct subjects of a predicate from the predicate index\n\nQuery planners such as Comunica estimate how many results a lookup with\na bound subject gives as the triples of a predicate divided by its\ndistinct subjects. countDistinctTerms computed that by scanning all\ntriples of the predicate, which is too slow to do while planning, so\nComunica never asked for it.\n\nThe predicate index has one entry per subject of each predicate, so the\ncount is the length of the predicate's range there, at the cost of two\nselects. Documents declare this with the indexDistinctSubjectCounts\nfeature, unless they have deletions, which the index does not reflect,\nor no index can be read or generated.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T17:34:54Z",
          "tree_id": "73334d52e6b6dec8a025658dcef331418f96cd88",
          "url": "https://github.com/rubensworks/hdt.js/commit/b9f040920d315cd0eadcb854158400be78e0c0c9"
        },
        "date": 1794764255533,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1484.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1822.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 388.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 116.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 177.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 11.21,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.57,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.744,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 43.664,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.141,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}