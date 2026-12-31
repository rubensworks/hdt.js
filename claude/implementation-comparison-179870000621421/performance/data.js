window.BENCHMARK_DATA = {
  "lastUpdate": 1798720670365,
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
          "id": "669c0ab4b4078298e271c7e9df9f83c1acf2948c",
          "message": "Add a README with the results of the comparison of HDT implementations\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T11:02:40Z",
          "tree_id": "2a57855ef4f060dbd0355e73ba596b33438ab2f5",
          "url": "https://github.com/rubensworks/hdt.js/commit/669c0ab4b4078298e271c7e9df9f83c1acf2948c"
        },
        "date": 1798715177014,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 854.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1118.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 305.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 101,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 125.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.234,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.326,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.891,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.316,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.177,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 65.1,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 175.7,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 160.2,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.426,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 50.267,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.261,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1780.878,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.841,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.524,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.608,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.609,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 118,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 23.4,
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
            "value": 326.4,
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
            "value": 969.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1090.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 231.5,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1083.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 150.8,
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
          "id": "1dc1c05e49a0c8ab9fe4068dad03a6ab15706721",
          "message": "Apply the review of the comparison README, and link to it from the README\n\nThe README gets a Performance section that summarizes the comparison.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T12:21:50Z",
          "tree_id": "a4224c78d8013e30267d388ac91656b92d17aa64",
          "url": "https://github.com/rubensworks/hdt.js/commit/1dc1c05e49a0c8ab9fe4068dad03a6ab15706721"
        },
        "date": 1798719908259,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 893.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1193.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 281.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 116,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.879,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.215,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 32.87,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 29.623,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.998,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 58.4,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 158.5,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 153,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.236,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 41.98,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.166,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1627.196,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.279,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.943,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.896,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.711,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 112.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 21.4,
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
            "value": 324.6,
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
            "value": 3.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1049.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.8,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 993.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.6,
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
          "id": "62dd7a03bdfbaebf6f6d7d0571e1b298b0f6b307",
          "message": "List how each configuration of the comparison creates its HDT file and index\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T12:28:50Z",
          "tree_id": "46cdf64a4910934cb8a8aa5264fc0196972ec820",
          "url": "https://github.com/rubensworks/hdt.js/commit/62dd7a03bdfbaebf6f6d7d0571e1b298b0f6b307"
        },
        "date": 1798720342165,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1129,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1524.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 396.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 126.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 126.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.467,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.187,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.182,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.565,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.526,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 76.6,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 208.3,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 187.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 12.325,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 53.149,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.57,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2176.347,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.684,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.823,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.832,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.922,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 146,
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
            "value": 326.2,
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
            "value": 974.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1308.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 231.9,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1203.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 161.2,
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
          "id": "a2d7e796b5e148fb9027bf12f0a195f2e6b1a346",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T13:33:15+01:00",
          "tree_id": "456def242434ba135f28e1febce4dd00857c6302",
          "url": "https://github.com/rubensworks/hdt.js/commit/a2d7e796b5e148fb9027bf12f0a195f2e6b1a346"
        },
        "date": 1798720498562,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 702.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 978.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 101.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.857,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.429,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.365,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.011,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.414,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 53.5,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 149.1,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 133.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.861,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 41.325,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 20.275,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1596.332,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.675,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.267,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.006,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.27,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 102.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 19.9,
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
            "value": 323,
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
            "value": 972.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 903.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 231.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 842.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 145.3,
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
          "id": "26fc1252a16e751c6247032db04023b55d53366a",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T13:34:48+01:00",
          "tree_id": "0228e847261035fa4a2810565c08685f8c67c34a",
          "url": "https://github.com/rubensworks/hdt.js/commit/26fc1252a16e751c6247032db04023b55d53366a"
        },
        "date": 1798720575860,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 659.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 906.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 255.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 78.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 101.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.7,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.011,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.317,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.049,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.713,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 51,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 138.9,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 132.4,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.82,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 37.78,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 17.927,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1495.514,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.826,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.146,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.039,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.337,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 92.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 18.1,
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
            "value": 957.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 881.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.5,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 819,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 147.4,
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
          "id": "a911d36cf7b7f223e1f6051befb5e9262441a6f9",
          "message": "Shorten the summary of WatDiv 300 creation times\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T12:34:31Z",
          "tree_id": "5f5f62b21cfcd808bb208739cff81b85a9ce6541",
          "url": "https://github.com/rubensworks/hdt.js/commit/a911d36cf7b7f223e1f6051befb5e9262441a6f9"
        },
        "date": 1798720669824,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1178,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1551,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 400.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 126.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 132,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.545,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.389,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 42.21,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 40.21,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.389,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 77.2,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 215.4,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 191.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 8.87,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 56.206,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.301,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2187.995,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.13,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.977,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.977,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.95,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 139.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 27.5,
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
            "value": 327.2,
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
            "value": 979.5,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1407.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1250.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 153,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}