window.BENCHMARK_DATA = {
  "lastUpdate": 1798792803086,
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
          "id": "f02ff53b86f43ec53d301b7664cbe6f6d30e4c08",
          "message": "Decode the triples of small subject results at once, and scan for the lists of nearby positions\n\nS?? and SP? patterns of which all triples fit the first batch decode them at once instead of scanning them. ?P? patterns find the start of a list shortly after the previous one by counting ones in a few words of a loaded bitmap, instead of selecting it.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T14:03:25Z",
          "tree_id": "8fe6a280eb9b00c77710a19f5b9496acac54e001",
          "url": "https://github.com/rubensworks/hdt.js/commit/f02ff53b86f43ec53d301b7664cbe6f6d30e4c08"
        },
        "date": 1798725991212,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 660.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 884,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 194.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 60.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 71.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.546,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.618,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 23.197,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 21.395,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.69,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 39.3,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 109.5,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 121.4,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.763,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 31.543,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 15.235,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 916.086,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.937,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.498,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.77,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.349,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 83.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.5,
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
            "value": 320.3,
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
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 813.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 724.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 159.7,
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
          "id": "d2b95c49ea438bcf22a5409feffa62309d641f38",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2027-01-01T09:38:22+01:00",
          "tree_id": "8153b4348eef753c688b92c5c6752e94e9cb896c",
          "url": "https://github.com/rubensworks/hdt.js/commit/d2b95c49ea438bcf22a5409feffa62309d641f38"
        },
        "date": 1798792802789,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1107.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1538.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 400.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 120.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 122.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.342,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.474,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 45.346,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 42.7,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.978,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 79.4,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 221,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 195.3,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 9.193,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 61.86,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.529,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1677.915,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.836,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.016,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.06,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.132,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 146.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 29.5,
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
            "value": 333.3,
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
            "value": 4.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1362.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.1,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1271.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 145,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}