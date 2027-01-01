window.BENCHMARK_DATA = {
  "lastUpdate": 1798792749249,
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
          "id": "98262090c2b3bb26d55d05fa2a0802009e0d1d1d",
          "message": "Pin loaded pages of arrays directly, and binary search loaded ranges without steps\n\nArrays find the pages of values by multiplying with the inverse of the words per page, pin loaded pages without collecting byte ranges, and pin sets pin each page once. Binary searches over ranges of which all pages are loaded run synchronously, like those of resident arrays.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T13:53:23Z",
          "tree_id": "9e49977613744c5e27ce90389137ce227a1a74bc",
          "url": "https://github.com/rubensworks/hdt.js/commit/98262090c2b3bb26d55d05fa2a0802009e0d1d1d"
        },
        "date": 1798725377024,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 666.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 854.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 195.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 67.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 69.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.949,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.354,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 21.26,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 22.25,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.048,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 39.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 111.7,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 119.7,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 4.945,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 30.81,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 16.148,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1280.009,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.266,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.297,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.181,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.254,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 70.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.7,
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
            "value": 322.1,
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
            "value": 957.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 813.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 228.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 685.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.1,
            "unit": "MiB"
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
          "id": "3bbfe3d40b4aaafa12780176ea85adce261751db",
          "message": "Pin pages per value as before, which was as fast as pinning them once per set\n\nPin sets that pinned each page once gave no measurable gain, on their own or\nwith the other changes, so they are not needed.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T16:11:24Z",
          "tree_id": "77d7430b0e4a284d07119149d1b2487feba28095",
          "url": "https://github.com/rubensworks/hdt.js/commit/3bbfe3d40b4aaafa12780176ea85adce261751db"
        },
        "date": 1798733681224,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 848.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1144.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 87.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 100.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.951,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.046,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.519,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.842,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.903,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 58,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 156.6,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 154,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.601,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 42.838,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.212,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1606.734,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.172,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.13,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.887,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.685,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 90.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 20.6,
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
            "value": 321.5,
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
            "value": 968.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1025.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 226.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 943.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 152.2,
            "unit": "MiB"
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
          "id": "64c2f055245b9eaee3fcfe472bcd0af4623b8d91",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2027-01-01T09:37:24+01:00",
          "tree_id": "f167e9671f3324d8345426dc00297272fa42a609",
          "url": "https://github.com/rubensworks/hdt.js/commit/64c2f055245b9eaee3fcfe472bcd0af4623b8d91"
        },
        "date": 1798792748870,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1130.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1523.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 379.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 122,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 131.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.516,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.661,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.278,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.64,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.512,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 74.2,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 207.1,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 203.6,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.857,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 56.648,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.003,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2177.25,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.166,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.695,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.003,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.926,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 113.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 26.7,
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
            "value": 327.6,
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
            "value": 973.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1334.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 228.9,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1272.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 146.2,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}