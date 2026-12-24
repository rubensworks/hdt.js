window.BENCHMARK_DATA = {
  "lastUpdate": 1798093432938,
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
          "id": "456f26a0d98c42c5d0f4cce2b5da630cb3ddd791",
          "message": "Read remote files in fewer and smaller requests, by paging bitmaps and reading parts completely once paging costs as much\n\nOver HTTP, each request costs a round trip on top of its bytes. Opening\nused to read every bitmap up to residentSize completely, and searches\nthen read arrays and bitmaps page by page, one round trip per step.\n\n- Sources have an optional readCost, the cost of a request in bytes.\n  ByteSourceHttp defaults to 256 KiB (about 20 ms at 100 Mbit/s);\n  readCost 0 disables what follows.\n- Over HTTP, bitmaps with a rank directory are paged whatever their\n  size, so opening reads none of their data.\n- A paged region charges readCost once per round of reads, plus the\n  bytes read. Once that is as much as readCost plus the bytes left, the\n  rest of the region is read at once (if it takes at most half of the\n  cache), so paging costs at most about twice a complete upfront read.\n- When a bitmap page must be loaded to locate a subject or object, the\n  array span the result must fall in is loaded along with it, if it\n  costs less than another request. Likewise for the subjects that a\n  ?PO or ??O search reads next.\n- A paged bitmap of which all pages are loaded is replaced by a\n  resident copy when a search starts; selects on paged bitmaps took\n  about 50% more CPU in warm queries.\n\nMeasured on WatDiv (10.9M triples, 78 MB, index 38 MB) through a\nsimulated link of 50 ms and 100 Mbit/s, with ranks files, against the\nprevious commit. Results are identical.\n\nCold, opening plus one triple pattern, median ms:\n  S??  497 -> 430    ?PO  739 -> 497\n  SP?  440 -> 370    ??O  722 -> 484\n  S?O  441 -> 372    ?P?  839 -> 692\n  SPO  389 -> 320\nBytes per pattern are 40-70% lower. Without latency, all patterns are\nequal or faster (?PO 28 -> 20 ms, ?P? 34 -> 24 ms).\n\nOne session of all patterns: 58.2 -> 33.9 s; opening 266 -> 127 ms.\nWatDiv SPARQL queries through Comunica, each cold: 84.8 -> 73.5 s, in\n1574 instead of 2142 requests (445 instead of 414 MB). Without latency:\n11.6 -> 10.5 s.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T06:30:14Z",
          "tree_id": "e31317810bb37685cd35e4f31d6f9233946dd1f9",
          "url": "https://github.com/rubensworks/hdt.js/commit/456f26a0d98c42c5d0f4cce2b5da630cb3ddd791"
        },
        "date": 1797489212950,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1629.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1980.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 410.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 142.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 174.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 15.256,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.977,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.655,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 47.959,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.235,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.6,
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
          "id": "ac891094ea1ff9424980da9383f69b54554c3f70",
          "message": "Do not read the rest of files when opening them remotely\n\nThe region through which opening parses headers spans the whole file,\nand the previous commit let it read the rest of itself at once once its\nreads cost as much. Opening only reads headers and resident parts, so\nthe rest of the file is not a sample of what it reads next, and the\nsections read their data through their own regions. The bytes it read\nwere thrown away and read again, which made the browser test that\nremote reads stay below half of the file fail.\n\nRegions now take a flag to never read their rest, which the regions of\nopening a file and its index set.\n\nOpening the 479 KB file of that browser test and searching two\npatterns, through the previous commit and this one:\n  with a ranks file:    13 -> 12 requests, 725 -> 254 KB\n  without a ranks file: 12 -> 15 requests, 650 -> 199 KB\nWithout a ranks file, opening reads the bitmaps in 3 more requests,\nwhich the discarded read used to serve.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T09:47:01Z",
          "tree_id": "ba14d2ce8a9e8ca6daf2eab42ced5858b4e1839d",
          "url": "https://github.com/rubensworks/hdt.js/commit/ac891094ea1ff9424980da9383f69b54554c3f70"
        },
        "date": 1797500923678,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1732.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2023.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 408.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 142.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 185.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.878,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.851,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 56.586,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 50.776,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.765,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 6.3,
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
          "id": "a5a62e68b256c0a7e9e4cea63d0306ea504ccda6",
          "message": "Charge the fixed cost of reads that start in the same turn once\n\nA paged region reads its rest at once when its reads have cost as much\nas that, counting the read cost per round of reads. It counted it per\nload instead, so lookups that load the same region in parallel paid it\nonce each, although they wait for the same round trip. 332 object\nlookups in parallel thereby paid 85 MB at the default read cost, more\nthan the 29 MB of the object index of WatDiv with 10.9 million triples,\nwhich was then read completely where the lookups needed 4.6 MB.\n\nLoads that start in the same turn are now charged the read cost once.\n\nOn WatDiv with 10.9 million triples, through Comunica, each query on a\nfresh document over 50 ms latency and 100 Mbit/s, nothing changes\nmeasurably, since its lookups rarely load the same region in parallel:\nthe geomean goes from 2484 to 2491 ms, and from 444 to 445 MB. On BSBM\nwith 3.6 million triples, from 1404 to 1398 ms, at 116.5 MB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T10:45:54Z",
          "tree_id": "ae511f0d9bad6783e8bedb93ba71966bf693e8b5",
          "url": "https://github.com/rubensworks/hdt.js/commit/a5a62e68b256c0a7e9e4cea63d0306ea504ccda6"
        },
        "date": 1797504450188,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1253.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1523.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 301.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 104.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 158.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.198,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.469,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.952,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 38.059,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.834,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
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
          "id": "38437f86f489c25b3db29c18318a0f2b8a675ae9",
          "message": "Say that bitmaps with rank directories are paged over HTTP\n\nThis branch reads bitmaps that have a rank directory in pages over\nsources with a read cost, whatever their size, while docs/ranks.md\nsaid that rank directories are only read for paged bitmaps, which now\nonly holds for local files. The WatDiv numbers of the documentation\nare the same on this branch: with a residentSize of 64 KiB, opening\nover HTTP reads 1.89 MB in 14 requests without .ranks files and\n335 KB in 7 requests with them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:39:32Z",
          "tree_id": "b64e66a9f0be04e14275ccc5effd027b6aedd894",
          "url": "https://github.com/rubensworks/hdt.js/commit/38437f86f489c25b3db29c18318a0f2b8a675ae9"
        },
        "date": 1797939677389,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1540.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1928.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 417.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 137.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 172.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.443,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.973,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.921,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 49.996,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.795,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.4,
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
          "id": "0da3f736b000d7e587391712a8de70e89bf5b791",
          "message": "Merge http-reads into http-promote\n\nThis brings in master through http-reads. Conflicts:\n\n- BitmapTriples and TriplesIndex: master's comments on the bitmaps and\n  arrays, with this branch's writable bitmaps, which it replaces when it\n  reads them completely.\n- TriplesSearcher constants: both sides.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T04:00:34Z",
          "tree_id": "8eaeae993adad647cea1df1f5501964a680eb383",
          "url": "https://github.com/rubensworks/hdt.js/commit/0da3f736b000d7e587391712a8de70e89bf5b791"
        },
        "date": 1798084923692,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1119.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1281.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 279.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 79.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 125.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.386,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.637,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.165,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.166,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.858,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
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
          "id": "de14017cbfdf993caab6b2b526c6b6f5fbca46d9",
          "message": "Merge http-reads into http-promote\n\nThe README conflict was in the paragraphs that review removed from\nhttp-reads. This keeps the sentence of this branch on when the files are\nread, and removes the rest like http-reads does, including the bullet on\nreading bitmaps in pages over HTTP, which docs/ranks.md also describes.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T05:07:10Z",
          "tree_id": "658ad873f113c629202f2ee0dd7919f13d6d9de9",
          "url": "https://github.com/rubensworks/hdt.js/commit/de14017cbfdf993caab6b2b526c6b6f5fbca46d9"
        },
        "date": 1798088921732,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1598.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1831.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 384.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 111.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 168.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.249,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.384,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.528,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.805,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.159,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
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
          "id": "de9023b2ce63c1a1791ff3dfafe447ac3ab56916",
          "message": "Merge master into http-promote\n\nMaster now has http-reads as a squash commit, of which the tree equals\nthe last commit of http-reads, so this changes no files of this branch.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T05:20:18Z",
          "tree_id": "658ad873f113c629202f2ee0dd7919f13d6d9de9",
          "url": "https://github.com/rubensworks/hdt.js/commit/de9023b2ce63c1a1791ff3dfafe447ac3ab56916"
        },
        "date": 1798089705287,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1685.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1796.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 365.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 121.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 158.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.165,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.625,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.602,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.017,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.899,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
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
          "id": "acae6ca9ac0685ff569d842aaa56eb30f8b5a630",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-24T07:22:03+01:00",
          "tree_id": "b04f42686d6e4453646358ea099be2486d553996",
          "url": "https://github.com/rubensworks/hdt.js/commit/acae6ca9ac0685ff569d842aaa56eb30f8b5a630"
        },
        "date": 1798093408233,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 957.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1028.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 217,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 62.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 93,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.987,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.222,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.205,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 24.975,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.889,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.9,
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
          "id": "3d645eeb4f32f88041cb916ef0da3011957cc633",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-24T07:21:56+01:00",
          "tree_id": "2aae07ea8d9223d599d775868a5409e391c0eca3",
          "url": "https://github.com/rubensworks/hdt.js/commit/3d645eeb4f32f88041cb916ef0da3011957cc633"
        },
        "date": 1798093432772,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1465.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1793.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 389.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 117,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 164.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.427,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.495,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 52.133,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.761,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.021,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}