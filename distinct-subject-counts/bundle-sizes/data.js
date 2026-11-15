window.BENCHMARK_DATA = {
  "lastUpdate": 1794765814996,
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
          "id": "eca5f38b6c0daa21fc8d81a5bd45d8b58e0c84ca",
          "message": "Count distinct objects of predicates in one pass over the object index\n\nSubject counts alone mislead planners such as Comunica: a lookup by\nsubject then has a known fanout, while a lookup by object is assumed to\ngive one result, so plans start following objects that actually give\nmany results. On WatDiv 100, that made C1 6.6 times slower.\n\nThe lists of the object index are sorted by predicate, so one pass over\nit counts the distinct objects of every predicate, with memory for one\ncount per predicate. That pass takes about 25 ns per triple (240 ms for\nWatDiv 100, 90 ms for BSBM 10k), once per index, after which counts are\nfree. The counts are exact for ids, like the scan they replace, and\ndocuments declare them with the indexDistinctObjectCounts feature under\nthe same conditions as subject counts.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T18:02:09Z",
          "tree_id": "ab7e713272f02559720609e0ab3548b432076310",
          "url": "https://github.com/rubensworks/hdt.js/commit/eca5f38b6c0daa21fc8d81a5bd45d8b58e0c84ca"
        },
        "date": 1794765814402,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 167900,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49624,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 171402,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51428,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 167927,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49635,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 171254,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 51348,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}