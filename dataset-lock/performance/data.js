window.BENCHMARK_DATA = {
  "lastUpdate": 1798699107918,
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
          "id": "2a57132743eeed7689ba12c3b6b80bc62f2cecdf",
          "message": "Take over and release only the dataset lock that was found abandoned or held\n\nSerializable updates of several processes could be lost. A writer that\nwaited for the lock read its holder, and if that process had exited by\nthe time it checked, removed the lock. If the holder had released the\nlock and another writer had acquired it in between, the lock of that\nother writer was removed, so that two writers held it. Releasing also\nremoved the lock whoever held it, so that this went on for several\nupdates. Their commits then conflicted, and were retried with the quads\nthat were read before, so that increments were lost. The test of\nserializable counters failed this way once on CI, at 14 instead of 20.\n\nThe lock is now a directory with one file of its holder, of which the\nname is random. It is created with its file, by renaming a temporary\ndirectory, so that it never exists without one. A writer that finds a\nholder abandoned only removes the file of that holder, and the\ndirectory only if it is then empty, so that a lock that another writer\nacquired since is kept. Releasing likewise only removes the file of the\nwriter. A directory without holder file, which a writer that stops\nwhile releasing leaves, is replaced or removed. Lock files of earlier\nversions are still waited for, and taken over if abandoned.\n\nWith reads of locks delayed by up to 200 ms, which makes the window\nwider, the counter test of 4 processes of 5 increments each ended at 20\nin 5 of 18 runs on master, and in 18 of 18 runs with this change, and\nin 24 of 24 runs with the final version of it. That variant is added to\nthe tests. Without delays, a serializable update of one quad takes\nabout 0.1 ms more, at about 5 ms, in alternating runs of 300 updates.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T08:44:24Z",
          "tree_id": "7a335f864dc927a4c0e720809cf4c5ecd7018d81",
          "url": "https://github.com/rubensworks/hdt.js/commit/2a57132743eeed7689ba12c3b6b80bc62f2cecdf"
        },
        "date": 1798361240858,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 882,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 996,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 194.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 65.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 79.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.19,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.085,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.239,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.532,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.022,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.014,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 52.107,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.674,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1224.512,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.051,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.593,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.12,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.462,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 101.3,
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
            "value": 329.8,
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
            "value": 957.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1151,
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
          "id": "dcbd04191869d43005c5159a6bf0d45df87e161c",
          "message": "Merge master into dataset-lock\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T06:35:15Z",
          "tree_id": "087ff55e6591c6bdfd73a91788f6758ae8aef111",
          "url": "https://github.com/rubensworks/hdt.js/commit/dcbd04191869d43005c5159a6bf0d45df87e161c"
        },
        "date": 1798699107646,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 976,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1286.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 304.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 99.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 122.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.779,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.134,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.44,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.05,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.534,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.713,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.033,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.275,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1769.911,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.81,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.429,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.301,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.702,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 106.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 23.4,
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
            "value": 320.5,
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
            "value": 958.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1269.6,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}