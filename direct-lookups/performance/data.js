window.BENCHMARK_DATA = {
  "lastUpdate": 1798081682605,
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
          "id": "43f80a64a12e5885f3587ddd386a823ea11b89f6",
          "message": "Look up subjects and predicates without steps\n\nJoins mostly look up a subject and predicate, with or without an object.\nThese lookups went through the steps of searches, which create\ngenerators, pin sets and options for every lookup, also for documents of\nwhich all data loads synchronously.\n\nFor documents of which all data loads synchronously, without bitmaps in\npages or deletions, such lookups are now searched directly. Log arrays\nget a binary search that loads each probe synchronously, which also\nworks for arrays in pages, as of local files, which are not resident.\n\nWith Comunica over local files, in-process with both versions\nalternating per query, WatDiv 100 takes 0.947 times as long in geomean\n(3,410 ms instead of 3,542 ms in total), with F1 at 0.82, C2 at 0.85 and\nC1 at 0.88, and BSBM 10k takes 0.969 times as long (276 ms instead of\n296 ms). Results are identical.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T22:10:11Z",
          "tree_id": "054415de7caf198917ebf973b58ff732ad4b078a",
          "url": "https://github.com/rubensworks/hdt.js/commit/43f80a64a12e5885f3587ddd386a823ea11b89f6"
        },
        "date": 1794781025838,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1680.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1930.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 413.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 138.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 168.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.24,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.341,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 52.299,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.653,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.066,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.4,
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
          "id": "f68a853b99df2b3dfb90ac4d0741c04c0d40caa1",
          "message": "Merge master into direct-lookups\n\nThrough distinct-subject-counts, which already has master. There were no\nconflicts, and the changes of this branch use no renamed methods. All\n803 tests pass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:21:16Z",
          "tree_id": "f78c20cd986849bdad37eaf2f31e3553e6cc7c45",
          "url": "https://github.com/rubensworks/hdt.js/commit/f68a853b99df2b3dfb90ac4d0741c04c0d40caa1"
        },
        "date": 1797938583748,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1544.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1888.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 409.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.893,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.127,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.06,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.918,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.086,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.7,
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
          "id": "166bb9eb8dc10bf3670e9f8e7b2e0154e1d8bba2",
          "message": "Merge master into direct-lookups\n\nVia distinct-subject-counts, which has master merged in. No conflicts. tsc, lint, and all tests pass, at 100% coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T12:30:11Z",
          "tree_id": "9a778dfc9ef51c9bedc0bd0821877ee26ba402b3",
          "url": "https://github.com/rubensworks/hdt.js/commit/166bb9eb8dc10bf3670e9f8e7b2e0154e1d8bba2"
        },
        "date": 1798029394339,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1219.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1386.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 90.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 135.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.194,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.046,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.04,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.229,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.497,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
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
          "id": "d80fb3b2bf0e0fcfcc5e9c24a7f0bf9d1a40c290",
          "message": "Merge master into direct-lookups\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T03:06:33Z",
          "tree_id": "25eb55c18b1f590e5a0b246d7222807ad38c2989",
          "url": "https://github.com/rubensworks/hdt.js/commit/d80fb3b2bf0e0fcfcc5e9c24a7f0bf9d1a40c290"
        },
        "date": 1798081681577,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1651.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1715.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 361.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 112.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 163.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.344,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.506,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.143,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 43.807,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.717,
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