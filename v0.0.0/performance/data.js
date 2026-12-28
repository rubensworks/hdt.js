window.BENCHMARK_DATA = {
  "lastUpdate": 1798469880141,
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
          "id": "13fffbef93d57d71047143a7aea7a5dc6c510dc6",
          "message": "Add changelog",
          "timestamp": "2026-12-28T15:54:15+01:00",
          "tree_id": "36607b7c7c9bd2f87f1e7a95c403ce01c39469f2",
          "url": "https://github.com/rubensworks/hdt.js/commit/13fffbef93d57d71047143a7aea7a5dc6c510dc6"
        },
        "date": 1798469879900,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 981.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1165.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 200.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 72.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 87.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.776,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.726,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 32.409,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 27.54,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.451,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.847,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.599,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 31.881,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1248.836,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.406,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.931,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.452,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.407,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 122.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 25.6,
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
            "value": 340.3,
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
            "value": 998.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1287,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}