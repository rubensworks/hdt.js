window.BENCHMARK_DATA = {
  "lastUpdate": 1798805182455,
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
          "id": "e103679fff6651c0c380eb791efc9ec0198ea595",
          "message": "Rerun the lookups and opening times of the comparison on the current master\n\nThe JavaScript runner built the combinations of the ids of a pattern within\nthe time of its scan. They now count as term lookups.\n\nLookups and startup were rerun with all implementations on another machine\nwith 4 vCPUs and 16 GB of RAM. Creation keeps its results with hdt.js 0.2.0.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2027-01-01T12:02:56Z",
          "tree_id": "7a6ee722aeb580b7a4afa0bc193f1c6872a4d9db",
          "url": "https://github.com/rubensworks/hdt.js/commit/e103679fff6651c0c380eb791efc9ec0198ea595"
        },
        "date": 1798805182069,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 659.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 857.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 237.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 77.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 107,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.509,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.455,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.264,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.4,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.229,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 46,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 137,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 133,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.462,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 50.791,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 15.565,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1035.219,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.23,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.436,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.856,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.326,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 64.6,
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
            "value": 320.7,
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
            "value": 960.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 892.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 232,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 828.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.2,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}