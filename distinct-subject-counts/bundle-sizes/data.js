window.BENCHMARK_DATA = {
  "lastUpdate": 1798081160964,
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
          "id": "84deaf83de6a4056534d4a9770658bce59d1321d",
          "message": "Merge master into distinct-subject-counts\n\nThrough faster-lookups, which already has master. There were no\nconflicts, and the changes of this branch use no renamed methods. All\n799 tests pass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:19:21Z",
          "tree_id": "596fe4847f82e55ba41f125d7b36900c55818ee4",
          "url": "https://github.com/rubensworks/hdt.js/commit/84deaf83de6a4056534d4a9770658bce59d1321d"
        },
        "date": 1797938479085,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 167917,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49683,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 171413,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51469,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 167944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49693,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 171265,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 51393,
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
          "id": "13697e228d85d1b4b1d45a4560f8c37b736e761d",
          "message": "Merge master into distinct-subject-counts\n\nVia faster-lookups, which has master merged in. No conflicts. tsc, lint, and all tests pass, at 100% coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T12:28:42Z",
          "tree_id": "c038ed901b69d92d92059ae5b8de2f8c05d0ae55",
          "url": "https://github.com/rubensworks/hdt.js/commit/13697e228d85d1b4b1d45a4560f8c37b736e761d"
        },
        "date": 1798031198092,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 167917,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49683,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 171413,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51469,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 167944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49693,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 171265,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 51393,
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
          "id": "46adb4ae45ad27fa3b425983ee628f45e887bd61",
          "message": "Merge master into distinct-subject-counts\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T02:57:46Z",
          "tree_id": "1a8d8b78938589e82b175ec135f752e5f0b1888b",
          "url": "https://github.com/rubensworks/hdt.js/commit/46adb4ae45ad27fa3b425983ee628f45e887bd61"
        },
        "date": 1798081160772,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 179147,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52057,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 182524,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54026,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 179174,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52078,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 182377,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 53943,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}