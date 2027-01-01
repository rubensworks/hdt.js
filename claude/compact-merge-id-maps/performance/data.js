window.BENCHMARK_DATA = {
  "lastUpdate": 1798801738984,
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
          "id": "b96e2515a0d4c635136d1de455e1169b6b1682b4",
          "message": "Map ids compactly when merging documents whose id maps exceed a budget\n\nMerging kept a map from the ids of each section of each document to merged\nids, as an Int32Array, or a Float64Array once the documents have 2^31 ids,\nwhich is most of the memory of merging large documents.\n\ncatHdt takes a new maxIdMapBytes option. If the arrays would take more,\nthe maps are compact instead: per section, an Elias-Fano sequence of the\npositions of its terms among all merged terms, which increase with the ids,\nand for all positions, bitmaps of which terms are shared and which are\nobjects, from whose ranks the merged ids follow. Merging chunks in create,\nand in serializeHdt with a memory budget, passes the budget.",
          "timestamp": "2027-01-01T11:07:06Z",
          "tree_id": "8c9917bbdfc71e1b90868487de86e4fd9eca88a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/b96e2515a0d4c635136d1de455e1169b6b1682b4"
        },
        "date": 1798801738337,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 886.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1127.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 260.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 81.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 110,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.926,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.64,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.047,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.475,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.902,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 52.2,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 154.9,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 138.4,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.589,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 42.533,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 17.957,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1086.989,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.583,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.829,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.74,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.584,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 71.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 16.9,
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
            "value": 321.7,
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
            "value": 967.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1025,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.2,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 936,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 161.1,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}