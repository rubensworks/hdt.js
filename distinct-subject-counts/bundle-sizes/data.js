window.BENCHMARK_DATA = {
  "lastUpdate": 1794764254088,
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
          "id": "b9f040920d315cd0eadcb854158400be78e0c0c9",
          "message": "Count distinct subjects of a predicate from the predicate index\n\nQuery planners such as Comunica estimate how many results a lookup with\na bound subject gives as the triples of a predicate divided by its\ndistinct subjects. countDistinctTerms computed that by scanning all\ntriples of the predicate, which is too slow to do while planning, so\nComunica never asked for it.\n\nThe predicate index has one entry per subject of each predicate, so the\ncount is the length of the predicate's range there, at the cost of two\nselects. Documents declare this with the indexDistinctSubjectCounts\nfeature, unless they have deletions, which the index does not reflect,\nor no index can be read or generated.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T17:34:54Z",
          "tree_id": "73334d52e6b6dec8a025658dcef331418f96cd88",
          "url": "https://github.com/rubensworks/hdt.js/commit/b9f040920d315cd0eadcb854158400be78e0c0c9"
        },
        "date": 1794764253734,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 167024,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49421,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 170551,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51174,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 167051,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49433,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 170403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 51092,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}