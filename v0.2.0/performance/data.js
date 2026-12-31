window.BENCHMARK_DATA = {
  "lastUpdate": 1798708310291,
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
          "id": "24c9ca659e7cb15b96cd47a6ade83305e820a7e9",
          "message": "0.2.0",
          "timestamp": "2026-12-31T10:08:59+01:00",
          "tree_id": "4165f6736e061c864a97eeaf70b0e392980ad697",
          "url": "https://github.com/rubensworks/hdt.js/commit/24c9ca659e7cb15b96cd47a6ade83305e820a7e9"
        },
        "date": 1798708309971,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 871.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1176.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 280.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 112,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.032,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.019,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 31.443,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.666,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.639,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 57.9,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 158.5,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 145.7,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.621,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 40.944,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 21.901,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1620.721,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.756,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.379,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.53,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.649,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 115.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 22,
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
            "value": 320.1,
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
            "value": 969.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1061.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 995.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 147.2,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}