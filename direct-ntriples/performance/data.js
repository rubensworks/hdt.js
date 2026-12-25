window.BENCHMARK_DATA = {
  "lastUpdate": 1798213807530,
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
          "id": "be79c8028b0a509b5ef169776f7a1aadf5538c7d",
          "message": "Skip dictionary lookups of repeated subjects and predicates\n\nConsecutive triples often share their subject, and sometimes their\npredicate: in the first 2M lines, the subject changes in 38% of the\nlines of WatDiv 100 and in 9% of BSBM 10k, and the predicate in 58%\nand 88%. Their strings are fresh slices of the input, of which the Map\nlookups of DictionaryBuilder compute the hash every time, so\nDictionaryBuilder now remembers the last subject and predicate with\ntheir ids, and compares with them first.\n\nParsing the first 500 MB and adding the triples to the builders, 4\nruns:\n\n  WatDiv 100:  5670-5875 ms -> 4688-5621 ms\n  BSBM 10k:    2967-3122 ms -> 2717-2922 ms\n\nnode bin/hdt-js.js create, 3 runs interleaved with the previous commit:\n\n  WatDiv 100:  25.2-28.9 s -> 25.2-27.3 s\n  BSBM 10k:    12.3-12.9 s -> 11.7-12.7 s\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T18:24:52Z",
          "tree_id": "539f051f72dcd0c97a2e8feccdeff1e7282973f8",
          "url": "https://github.com/rubensworks/hdt.js/commit/be79c8028b0a509b5ef169776f7a1aadf5538c7d"
        },
        "date": 1797965519559,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 884.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1106.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 216.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 77.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.55,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.962,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.516,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.692,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.409,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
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
          "id": "a4673d204a44e92dbf56ea87b87863caa55d1003",
          "message": "Merge remote-tracking branch 'origin/cli' into direct-ntriples\n\n# Conflicts:\n#\tlib/cli/write.ts",
          "timestamp": "2026-12-22T20:03:45Z",
          "tree_id": "de6a202d1bcf6b7d2335f50dbeb8658c3dd651ea",
          "url": "https://github.com/rubensworks/hdt.js/commit/a4673d204a44e92dbf56ea87b87863caa55d1003"
        },
        "date": 1797969920130,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 902.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1166.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 279.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 85,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 158,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.018,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.958,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.217,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 31.356,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.206,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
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
          "id": "b4915c646549574d1c7b87be99f39840668ae52b",
          "message": "Merge cli into direct-ntriples\n\nThis brings in the descriptions of options where they are declared.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T19:26:05Z",
          "tree_id": "447a3643fe7514b9c1791582783c3f4c9a04dbf4",
          "url": "https://github.com/rubensworks/hdt.js/commit/b4915c646549574d1c7b87be99f39840668ae52b"
        },
        "date": 1798054047179,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1292,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1574,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 371.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 115.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 154.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.156,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.606,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.195,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.398,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.974,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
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
          "id": "3ca724dd4bc08afaf1abe8a634b00e014c5fe1f0",
          "message": "Merge master into direct-ntriples\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T07:12:04Z",
          "tree_id": "5f8442d0bd19b99e28f6c54a16124259bcd779c2",
          "url": "https://github.com/rubensworks/hdt.js/commit/3ca724dd4bc08afaf1abe8a634b00e014c5fe1f0"
        },
        "date": 1798096413872,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1241.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1558.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 364.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 112.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 155.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.772,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.798,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.684,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.083,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.525,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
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
          "id": "5bb51f535d8cbd171ad426cd5a222ab4a0daae49",
          "message": "Merge master into direct-ntriples\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T13:02:36Z",
          "tree_id": "20506812d56ca599b80cbc8be6483b1da030df16",
          "url": "https://github.com/rubensworks/hdt.js/commit/5bb51f535d8cbd171ad426cd5a222ab4a0daae49"
        },
        "date": 1798203854849,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1020.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1265,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 283.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 86.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 141.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.375,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.298,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.128,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.459,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.826,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.597,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 52.388,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.671,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1588.232,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.402,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.861,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.772,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.642,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 131.7,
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
            "value": 333.8,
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
            "value": 977.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1469.1,
            "unit": "ms"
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
          "id": "74d3a99df820f6c6d50fbe1cb6aa1decb8657839",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-25T16:48:12+01:00",
          "tree_id": "b87a261d94cf681bb945acf665946f6da30f451d",
          "url": "https://github.com/rubensworks/hdt.js/commit/74d3a99df820f6c6d50fbe1cb6aa1decb8657839"
        },
        "date": 1798213806992,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1213.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1550.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 356.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 114.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 154.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.911,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.614,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.838,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.75,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.759,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.644,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.029,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.501,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2085.411,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.15,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.098,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.087,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.875,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 141.8,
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
            "value": 338.3,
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
            "value": 967.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1610,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}