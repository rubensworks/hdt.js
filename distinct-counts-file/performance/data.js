window.BENCHMARK_DATA = {
  "lastUpdate": 1798463492356,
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
          "id": "d39b553125f2d45d8c27ee5b168de5850c266935",
          "message": "Store the distinct subjects and objects of each predicate in a counts file\n\nQuery engines such as Comunica plan joins with the number of distinct\nobjects of a predicate. Local documents count these from the index when\nfirst needed, which grows with the file: on WatDiv with 108M triples, the\nfirst count of price takes 3.3 s (121 ms at 10.9M triples) and friendOf\n2.2 s, and documents over HTTP do not have them at all.\n\nA .counts file next to the HDT file now stores them: magic HDTCOUNT,\ntagged sections as in ranks files (whose section code moves to\nSectionFile), the same file identity, and per predicate the distinct\nsubjects and objects. It is 16 bytes per predicate plus 59, 1,435 bytes\nfor WatDiv. Files that are invalid or made for another file are ignored.\n\n- Index generation, on disk and in memory, counts distinct objects per\n  predicate while sorting by object and predicate. Generating the WatDiv\n  108M index takes 13.2 s (base) vs 13.3 s (median of 6), and 44.2 vs\n  43.9 s with a 64M budget; in memory on 10.9M triples about 970 ms both.\n- fromFile writes <file>.counts with a generated index (writeCounts,\n  storeCounts) and reads it; fromUrl fetches <url>.counts in parallel\n  with the start of the file. Over HTTP, a valid counts file also makes\n  opening read the predicate section, so that countDistinctTerms can\n  answer the distinct subjects or objects of a predicate without round\n  trips. Ranks files written with a counts file prefetch that section.\n- CLI: index also writes the counts file, a new counts command writes it\n  from an existing index, info shows it, and --counts passes one.\n\nOver HTTP (50 ms, 100 Mbit/s), Comunica's 20 WatDiv 108M queries, each\non a new document, take 155.9/159.7 s instead of 172.2/173.1 s, with\n22.4k instead of 24.4k requests and 1.48 instead of 1.64 GB, S4 16.8\ninstead of 27.8 s. Without a counts file they take 174.8/175.3 s, of\nwhich 1.7 s is C3, which varies by 3 s between runs. Opening takes 293\nms in all three cases, with one request more for the counts file.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T08:19:55Z",
          "tree_id": "4f7e599d591b49f46258536b2d944839ba64c44f",
          "url": "https://github.com/rubensworks/hdt.js/commit/d39b553125f2d45d8c27ee5b168de5850c266935"
        },
        "date": 1798446210759,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 953.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1185.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 278.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 87,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 107.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.744,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.333,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.277,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.183,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.305,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.802,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.796,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.764,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1592.404,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.288,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.091,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.593,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.657,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 151.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 34.5,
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
            "value": 332.6,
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
            "value": 969.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1380.7,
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
          "id": "144e0a4f99b7fe2be85705bcd0f1afd2993157a6",
          "message": "Merge master into distinct-counts-file\n\nMaster now has #25 squashed and #22. The conflicts were all in files that\nthis branch had changed on top of #25's head, which master equals apart\nfrom #22's README changes, so they keep this branch's versions.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T13:07:47Z",
          "tree_id": "f48ec2df6c8ba087633e881663638d0debd7b0c7",
          "url": "https://github.com/rubensworks/hdt.js/commit/144e0a4f99b7fe2be85705bcd0f1afd2993157a6"
        },
        "date": 1798463491506,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 879.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1140.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 271,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 88.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 87.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.807,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.943,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.174,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.389,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.137,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.44,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 61.416,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.178,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1587.731,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.841,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.629,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.137,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.279,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 138.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 32.1,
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
            "value": 334.7,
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
            "value": 970.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1217.6,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}