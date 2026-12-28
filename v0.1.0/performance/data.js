window.BENCHMARK_DATA = {
  "lastUpdate": 1798469915215,
  "repoUrl": "https://github.com/rubensworks/hdt.js",
  "entries": {
    "Performance": [
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "46c50b95278b75fd07ba780c1105afd7e3289859",
          "message": "0.1.0",
          "timestamp": "2026-12-28T15:55:22+01:00",
          "tree_id": "c2993c00e7c25d9497aad8cc6fc98126eb99cade",
          "url": "https://github.com/rubensworks/hdt.js/commit/46c50b95278b75fd07ba780c1105afd7e3289859"
        },
        "date": 1798469914973,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1013,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1262.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 278.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 97.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 113,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.013,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.266,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.348,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.785,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.008,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.875,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 55.459,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.587,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1598.955,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.661,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.251,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.052,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.703,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 155.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 35.1,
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
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 343.2,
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
            "value": 967.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1441,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}