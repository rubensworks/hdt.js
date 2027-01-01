window.BENCHMARK_DATA = {
  "lastUpdate": 1798790874451,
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
          "id": "6d0cca6fe063845652473d0417c4f09bdadfae46",
          "message": "Fix growing shared buffers that other threads grew just before\n\nWhen another thread grew a buffer between the length check and the call\nto grow, the call asked for less than the current length, which throws,\nand the error was rethrown because the length had not changed since it\nwas read. This made multi-threaded create fail with\n\"SharedArrayBuffer.prototype.grow: Invalid length parameter\".",
          "timestamp": "2027-01-01T08:05:01Z",
          "tree_id": "08dca0a17b2e03432c41bc429a63ba98b6231183",
          "url": "https://github.com/rubensworks/hdt.js/commit/6d0cca6fe063845652473d0417c4f09bdadfae46"
        },
        "date": 1798790874171,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 709.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 903.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 198.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 72.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 73.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.886,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.492,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 23.956,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 22.589,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.169,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 42.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 114.2,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 118.6,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.229,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 30.843,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 17.229,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1259.985,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.243,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.408,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.089,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.261,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 83.4,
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
            "value": 321.1,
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
            "value": 961.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 831.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 230.2,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 728.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 149.2,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}