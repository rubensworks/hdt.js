window.BENCHMARK_DATA = {
  "lastUpdate": 1798700596138,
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
          "id": "c7a011d6fdae96032169052807e6be6cab6f95b6",
          "message": "Share one page cache between documents of local files\n\nDocuments of local files without a cacheSize now share one page cache of\na quarter of the memory that the process may use, by the memory of the\nsystem and the limit of its cgroup, and at least 512 MiB. Before, each\ndocument had its own cache of 512 MiB, so files of more than 512 MiB\nread the same pages again in long query sequences, while documents of\nseveral files or dataset segments could together cache more than the\nmemory of the system.\n\nThe pages of a document are evicted from the shared cache once it is\nclosed or garbage collected, or if it can not be opened, so superseded\ndataset segments still close their files. Searches for blank nodes when\nopening a document and patterns of distinct term counts no longer keep\ntheir pages pinned, which kept them in the cache forever.\n\nCommands of the CLI that read files once, index writes of datasets, and\nmerges keep caches of 512 MiB of their own, as they have memory limits.\nDocuments of other sources, such as over HTTP, are unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T18:39:06Z",
          "tree_id": "5b0c3c8f90c3384236e358da2322d5dbdc156549",
          "url": "https://github.com/rubensworks/hdt.js/commit/c7a011d6fdae96032169052807e6be6cab6f95b6"
        },
        "date": 1798656265578,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1354.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1742.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 388.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 122,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.54,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.466,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.086,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.603,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.667,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 11.023,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.202,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.675,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2176.938,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.62,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.576,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.872,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.063,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 146.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 28.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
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
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 326.1,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 976,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1635.8,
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
          "id": "498e0dfdeb9ab0a2a058c2c46135ecfb644e285b",
          "message": "Say why documents of files share a large page cache\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:26:38Z",
          "tree_id": "6c4c91d8fafd5a10bf4d017a09940385cb752e9e",
          "url": "https://github.com/rubensworks/hdt.js/commit/498e0dfdeb9ab0a2a058c2c46135ecfb644e285b"
        },
        "date": 1798662612835,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 955.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1049.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 202,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 65.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 79.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.889,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.836,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.611,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.919,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.205,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.693,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 55.88,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.342,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1222.473,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.033,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.723,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.105,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.324,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 85.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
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
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 325.5,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 976.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1057.9,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "4ef407d1880e0437f049686ad42bc76b37ff0f0a",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T08:00:29+01:00",
          "tree_id": "e42f1b4013c2e80e438749be8105478e47822101",
          "url": "https://github.com/rubensworks/hdt.js/commit/4ef407d1880e0437f049686ad42bc76b37ff0f0a"
        },
        "date": 1798700525595,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1032.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1325.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 303.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 94.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 110,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.843,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.976,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.566,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.985,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.989,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.108,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 69.84,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 31.816,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1704.849,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.785,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.663,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.582,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.591,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 113.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 22.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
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
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 324.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 966.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1193.3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "4ba9b123bd4ee6dd2ac035936f73cfae8215d041",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T08:00:22+01:00",
          "tree_id": "5cb6e7575194be8da788ce623457bb8413b2efa5",
          "url": "https://github.com/rubensworks/hdt.js/commit/4ba9b123bd4ee6dd2ac035936f73cfae8215d041"
        },
        "date": 1798700561244,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1356.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1724.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 394.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 123.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 130.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.002,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.798,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 48.968,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.143,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.711,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.216,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.639,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.15,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2172.474,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.959,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.676,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.854,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.917,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 145.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 28.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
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
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 339.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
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
            "value": 4.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1640.3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "915f28ab9f543768d3957d5ef01ac74ff3578c34",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T08:00:38+01:00",
          "tree_id": "30788933ab6addd956cb4c07c15c92b93ee49006",
          "url": "https://github.com/rubensworks/hdt.js/commit/915f28ab9f543768d3957d5ef01ac74ff3578c34"
        },
        "date": 1798700595706,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 933.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1064,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 217.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 76.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 84.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.933,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.17,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.153,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.097,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.147,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.131,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 60.176,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.448,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1388.133,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.577,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.689,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.331,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.358,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 91.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 16.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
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
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 320,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 957.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1078.4,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}