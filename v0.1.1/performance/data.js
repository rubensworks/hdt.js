window.BENCHMARK_DATA = {
  "lastUpdate": 1798525161316,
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
          "id": "221fa0d1594a361f8aed57cc3f40e82b69ea0ed1",
          "message": "0.1.1",
          "timestamp": "2026-12-29T07:16:06+01:00",
          "tree_id": "6db33bd36718de249f27f81e687bf4c4cb5c4330",
          "url": "https://github.com/rubensworks/hdt.js/commit/221fa0d1594a361f8aed57cc3f40e82b69ea0ed1"
        },
        "date": 1798525161037,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1457.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1777.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 384.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 126.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 127.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.69,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.435,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.027,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.539,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.046,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.112,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.35,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.14,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2195.695,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.01,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.332,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.332,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.925,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 190.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 44.5,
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
            "value": 975.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1697,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}