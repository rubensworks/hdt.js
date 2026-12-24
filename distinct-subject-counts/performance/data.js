window.BENCHMARK_DATA = {
  "lastUpdate": 1798081162856,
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
        "date": 1794765816969,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 938,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1079.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 210.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 66.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 115.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.236,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.727,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.577,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.096,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.685,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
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
          "id": "84deaf83de6a4056534d4a9770658bce59d1321d",
          "message": "Merge master into distinct-subject-counts\n\nThrough faster-lookups, which already has master. There were no\nconflicts, and the changes of this branch use no renamed methods. All\n799 tests pass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:19:21Z",
          "tree_id": "596fe4847f82e55ba41f125d7b36900c55818ee4",
          "url": "https://github.com/rubensworks/hdt.js/commit/84deaf83de6a4056534d4a9770658bce59d1321d"
        },
        "date": 1797938480718,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1609.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1965,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 410.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 140.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.001,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.804,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 52.456,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.446,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.61,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.8,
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
          "id": "13697e228d85d1b4b1d45a4560f8c37b736e761d",
          "message": "Merge master into distinct-subject-counts\n\nVia faster-lookups, which has master merged in. No conflicts. tsc, lint, and all tests pass, at 100% coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T12:28:42Z",
          "tree_id": "c038ed901b69d92d92059ae5b8de2f8c05d0ae55",
          "url": "https://github.com/rubensworks/hdt.js/commit/13697e228d85d1b4b1d45a4560f8c37b736e761d"
        },
        "date": 1798031200379,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1260.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1454.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 300.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 153.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.053,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.769,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 42.65,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.776,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.414,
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
          "id": "46adb4ae45ad27fa3b425983ee628f45e887bd61",
          "message": "Merge master into distinct-subject-counts\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T02:57:46Z",
          "tree_id": "1a8d8b78938589e82b175ec135f752e5f0b1888b",
          "url": "https://github.com/rubensworks/hdt.js/commit/46adb4ae45ad27fa3b425983ee628f45e887bd61"
        },
        "date": 1798081162675,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1128.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1281.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 267.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 84.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.525,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.302,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 35.948,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 31.457,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.361,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}