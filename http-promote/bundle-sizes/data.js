window.BENCHMARK_DATA = {
  "lastUpdate": 1798093431451,
  "repoUrl": "https://github.com/rubensworks/hdt.js",
  "entries": {
    "Bundle sizes": [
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
        "date": 1797489211383,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 176138,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52376,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 179631,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54150,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 176165,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52387,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 179485,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 54065,
            "unit": "bytes"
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
        "date": 1797500922003,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 176193,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52395,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 179686,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54177,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 176220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 179540,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 54094,
            "unit": "bytes"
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
        "date": 1797504447955,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 176274,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52429,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 179767,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54216,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 176301,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52440,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 179621,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 54132,
            "unit": "bytes"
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
        "date": 1797939675392,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 176302,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52503,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 179789,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54250,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 176329,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52513,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 179643,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 54174,
            "unit": "bytes"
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
        "date": 1798084922160,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 193225,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56157,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 196464,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58425,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 193252,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56179,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 196315,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58332,
            "unit": "bytes"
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
        "date": 1798088920154,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
            "unit": "bytes"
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
        "date": 1798089703522,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
            "unit": "bytes"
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
        "date": 1798093406328,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
            "unit": "bytes"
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
        "date": 1798093431271,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}