window.BENCHMARK_DATA = {
  "lastUpdate": 1798281859903,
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
          "id": "1609bbf22e832ab333742d5eae7857dbfa97c105",
          "message": "Merge remote-tracking branch 'origin/cli' into parallel-create\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T20:03:55Z",
          "tree_id": "615cec3941ac52dc0673870ac2ea9694b07685ef",
          "url": "https://github.com/rubensworks/hdt.js/commit/1609bbf22e832ab333742d5eae7857dbfa97c105"
        },
        "date": 1797969973788,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1216.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1334.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 286.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 101.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 102.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.897,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.903,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.499,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.48,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.018,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.2,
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
          "id": "a2d45cb71ab1160b161644a7ef1829303d058170",
          "message": "Merge cli into parallel-create\n\nThis brings in the descriptions of options where they are declared,\nwhich the --threads option of create now also has.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T19:27:54Z",
          "tree_id": "68bdba790d7996763a855333a1e61dbbca81e649",
          "url": "https://github.com/rubensworks/hdt.js/commit/a2d45cb71ab1160b161644a7ef1829303d058170"
        },
        "date": 1798054160139,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1460.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1702,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 386.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 123.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 123.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.573,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.024,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.188,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.209,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.454,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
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
          "id": "043d12890994a80526a798c362c7501f4358633c",
          "message": "Merge master into parallel-create\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T07:13:36Z",
          "tree_id": "7df89e5d5e92dcb82dd2c569dc6af3a764380213",
          "url": "https://github.com/rubensworks/hdt.js/commit/043d12890994a80526a798c362c7501f4358633c"
        },
        "date": 1798096495280,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1194.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1318.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 84.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.077,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.215,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.174,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.093,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.387,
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
          "id": "fc7729a7ca369add5a739378f127ae53b644fe97",
          "message": "Merge master into parallel-create\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T13:02:44Z",
          "tree_id": "dd35febe3fe745fdaee4e6f6c42b98a06a484853",
          "url": "https://github.com/rubensworks/hdt.js/commit/fc7729a7ca369add5a739378f127ae53b644fe97"
        },
        "date": 1798203888390,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1154,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1251.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 273.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 82.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 91.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.586,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.797,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.206,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.318,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.888,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.483,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 58.75,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 29.252,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1572.069,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.733,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.544,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.078,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.311,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 106.2,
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
            "value": 333,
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
            "value": 967.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1628.6,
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
          "id": "046818e2371e1efff928a6f7584c84a9a407b529",
          "message": "Test each number of threads and option of parallel reads separately\n\nOne test serialized a file 8 times, starting 17 workers in all, which\nexceeded the time limit of 5 s of a test on Node.js 22 in CI, where 3\nother test files run at the same time on 4 cores. It took 1.5 s alone\nand 1.8 to 1.9 s in the full suite on a cloud machine, 6% more since\nmaster was merged in. Each case is now its own test, and the slowest,\nwith a memory budget for workers, takes 0.5 s alone. The assertions are\nthe same.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T13:15:24Z",
          "tree_id": "7508b44b9f1ff73a8973a491c6ff6eed3a05dd23",
          "url": "https://github.com/rubensworks/hdt.js/commit/046818e2371e1efff928a6f7584c84a9a407b529"
        },
        "date": 1798204719669,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1475.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1720.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 361.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 115.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 133.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.591,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.653,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.444,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.475,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.47,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.447,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.187,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.684,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2165.572,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.774,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.44,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.897,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.021,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 149.9,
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
            "value": 338.2,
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
            "value": 974.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 2532.7,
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
          "id": "b4fbcf89c15b22b466a1a32bb59d7de246d1c74c",
          "message": "Cast the batches of serializeHdtStrings to avoid a lint error by order\n\nLint of master failed in CI on the squash merge of #15, while the same\ntree passed in the CI of the pull request. TypeScript 6.0.3 types the\nloop variable of a for await over AsyncIterable<string[]> |\nIterable<string[]> as any once it has checked an async generator\nfunction that is passed as that union, as a test of serializeHdtStrings\ndoes. Which of the two it checks first depends on the order in which\nESLint lints files, so lint failed in 2 of 8 random orders, and in 3 of\n4 runs that lint that test and then serializeHdt.ts. A file of 7 lines\nreproduces it with the TypeScript API alone.\n\nIterating the batches as AsyncIterable<string[]> gives string[] in any\norder, and for await still iterates sync iterables. Lint passed in all\nof 20 random orders with this change, including the 2 that failed.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T16:14:46Z",
          "tree_id": "4187614035a8120106eddbb1eb2bf21dfc20b4b4",
          "url": "https://github.com/rubensworks/hdt.js/commit/b4fbcf89c15b22b466a1a32bb59d7de246d1c74c"
        },
        "date": 1798215431900,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 929,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1140.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 278.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 94.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.742,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.926,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.58,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.591,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.219,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.955,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 59.396,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.762,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1578.292,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.483,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.89,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.147,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.286,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 111.8,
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
            "value": 337.3,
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
            "value": 972.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1208.3,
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
          "id": "c896082818e1dc397cebd37a86e74080234fde8a",
          "message": "Merge master into parallel-create\n\nMaster now has the cast in serializeHdtStrings that this branch already\nhad as b4fbcf8, so the merge changes no files.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T16:23:45Z",
          "tree_id": "4187614035a8120106eddbb1eb2bf21dfc20b4b4",
          "url": "https://github.com/rubensworks/hdt.js/commit/c896082818e1dc397cebd37a86e74080234fde8a"
        },
        "date": 1798215927805,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 889.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1109.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 274.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 90.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 92.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.8,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.607,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.202,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.399,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.605,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.319,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 59.846,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.895,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1567.906,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.138,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.76,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.263,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.289,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 106.8,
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
            "value": 334.4,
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
            "value": 968.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1203.2,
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
          "id": "d291f91cb1f727cb54464de7b7ecd869fb441427",
          "message": "Shorten the docs of --threads\n\nApply the review suggestions for the help text of --threads and the\nREADME section on threads.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T10:41:34Z",
          "tree_id": "91e29da1e5e00e18e04357224da6be1a987a4824",
          "url": "https://github.com/rubensworks/hdt.js/commit/d291f91cb1f727cb54464de7b7ecd869fb441427"
        },
        "date": 1798281859363,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 772.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 878.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 193.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 62.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 69.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.865,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.49,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.636,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.512,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.626,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 5.55,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.54,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.758,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1238.225,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.068,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.519,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.862,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.322,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 96.3,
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
            "value": 324.1,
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
            "value": 955.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1078.9,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}