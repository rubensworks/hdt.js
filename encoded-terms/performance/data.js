window.BENCHMARK_DATA = {
  "lastUpdate": 1798464432774,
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
          "id": "a947f1116bc157c4c7e5a1915bc89b1cdc3a1760",
          "message": "Bind dictionary-encoded terms that decode once their values are read\n\nComunica spent most of its dictionary work on terms that it never needed\nas strings. Every term of every lookup result was decoded, and terms\nbound by one lookup were encoded back to ids for the next one. On WatDiv\n100 over HTTP, the queries decoded 72,249 strings and encoded 63,135\nterms, while they only produce a few thousand distinct terms.\n\nWith the new `encodedTerms` option, `matchBindings`, `getBindings` and\n`getBindingsBatch` bind `EncodedTerm` objects instead:\n\n- Terms are interned per role and id, and know their term type from the\n  id ranges of the dictionary sections, so they need no decoding to\n  exist.\n- `equals` compares the ids of terms of the same dictionary. Shared\n  subjects and objects have the same id in both roles. Literals can have\n  several strings for the same term, so they are compared by value. IRIs\n  are compared to other IRIs by the cached id of their string, if it was\n  looked up before.\n- Lookups use the ids of encoded terms of the same document. Literals\n  are looked up by their strings, for the same reason.\n- Values decode when they are read for documents that load\n  synchronously (`features.lazyTerms`). Other documents decode with\n  `decodeTerms(terms)`, which loads the pages of their strings first.\n- Blank nodes are decoded at once, since Comunica rewrites them.\n- Patterns with a variable that is both the predicate and another term\n  bind plain terms, since predicates are compared by value.\n- Views share the encoded terms and term type ranges of their document.\n\nMerge joins in Comunica compare terms by value, and scans in the order of\nsubjects merge the shared and the subject-only sections in string order,\nwhich decodes every subject. With encoded terms, such scans are in the\norder of subject ids instead, and the iterator exposes that order as\n`resultOrderComparator` (a scope, a comparator and the id of a term) so\nthat joins can merge in it. Seeks convert their target to a subject id.\nThis is not used if subjects include literals, which have no subject id\norder across sections, or before the term types of ids are known.\n\nMeasured with Comunica joins that request encoded terms\n(comunica/comunica#2182), against the same joins without them, reading\nevery value of every result. Over HTTP is emulated (50 ms RTT,\n100 Mbit/s), with 1 instance per template unless noted.\n\n  WatDiv 100 over HTTP:   36.8 s -> 29.4 s\n  BSBM 10k over HTTP:     13.2 s -> 11.0 s\n  WatDiv 1000 over HTTP:  229 s -> 171 s\n  WatDiv 1000 locally, 5 instances per template, second pass:\n                          49.8 s -> 32.2 s\n  WatDiv 100 locally, same: 4.9 s -> 3.3 s\n\nWith counters of dictionary accesses in a prototype of the same changes:\n\n  WatDiv 100 over HTTP:   decodes 72,249 -> 1,404, encodes 63,135 -> 127,\n                          dictionary data read 66 -> 32 MB\n  BSBM 10k over HTTP:     decodes 2,367 -> 1,109, encodes 1,144 -> 127,\n                          dictionary data read 40 -> 35 MB\n  WatDiv 1000 over HTTP:  decodes 770,659 -> 12,171, encodes 666,423 -> 127,\n                          dictionary data read 569 -> 228 MB\n  WatDiv 1000 locally, second pass: decodes 14,623,656 -> 36,728,\n                          encodes 970,266 -> 0\n\nThe remaining decodes are mostly values of results, numeric filters and\nORDER BY keys. All results are the same as without encoded terms (an\norder-independent hash of every result of 3 instances per template, on\nWatDiv 100 and BSBM 10k, locally and over HTTP).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T23:59:15Z",
          "tree_id": "a34462e7691af922aa4c1f0064c3668993e4cf9d",
          "url": "https://github.com/rubensworks/hdt.js/commit/a947f1116bc157c4c7e5a1915bc89b1cdc3a1760"
        },
        "date": 1798329682853,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 886.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1119,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 271,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 96.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.059,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.941,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.249,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.801,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.96,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.844,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.752,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.185,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1570.072,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.031,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.547,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.201,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.409,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 108.7,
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
            "value": 336.1,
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
            "value": 971.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1208,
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
          "id": "4acc3788044a69c31f7413a9489893f1f7784336",
          "message": "Merge bindings-batch into encoded-terms\n\nBrings in the shorter getBindingsBatch docs from review. The header of\nthe copied source interface no longer lists Comunica pull requests here\neither, including those of the encoded-terms features.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T06:52:16Z",
          "tree_id": "70a888931ebfa6616ba15ca6093fdea30c322cec",
          "url": "https://github.com/rubensworks/hdt.js/commit/4acc3788044a69c31f7413a9489893f1f7784336"
        },
        "date": 1798354579464,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1144.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1499.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 348.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 112.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.228,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.688,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.576,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.925,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.108,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.996,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 62.67,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.902,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2093.37,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.791,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.025,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.079,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.062,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 145.7,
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
            "value": 335.9,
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
            "value": 965.5,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1593.5,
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
          "id": "fe228212559053284acb6a0f3a1625b045bfd7c1",
          "message": "Allocate the caches of encoded terms on first use\n\nDocuments allocated the caches of encoded terms when they were opened,\nof up to 16,384 slots per role, also if they were never queried with\nencoded terms. Opening BSBM 10k with its index took 3.8 ms instead of\n3.1 ms (median of 40 runs, alternating with the base branch), which the\nCI benchmark of opening a file with its index flagged as 1.41 times\nslower. With the caches allocated on first use, opening takes 2.8 to\n2.9 ms on both branches. Derived documents still share the caches of\ntheir base.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T07:09:24Z",
          "tree_id": "eb630733e9437d6372a6fa0ed699b1bc73024c2e",
          "url": "https://github.com/rubensworks/hdt.js/commit/fe228212559053284acb6a0f3a1625b045bfd7c1"
        },
        "date": 1798355554236,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 936,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1138,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 270,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 90.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.672,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.698,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.609,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.712,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.163,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.214,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.376,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 29.465,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1571.506,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.928,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.546,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.039,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.338,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 114.5,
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
            "value": 343.5,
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
            "value": 976.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1202.7,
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
          "id": "8419ed05241a688dedee12253957373c71e248ee",
          "message": "Merge master into encoded-terms\n\nmaster now has getBindingsBatch as a squashed commit, of which the tree\nis the same as that of the bindings-batch branch merged here before.\nThe conflicts are those same changes applied twice, so this keeps the\nfiles of this branch, and the diff against master is only the changes\nof encoded terms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T07:47:36Z",
          "tree_id": "eb630733e9437d6372a6fa0ed699b1bc73024c2e",
          "url": "https://github.com/rubensworks/hdt.js/commit/8419ed05241a688dedee12253957373c71e248ee"
        },
        "date": 1798357764184,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1249.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1572.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 385.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 113.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 126.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.578,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.331,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.192,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.275,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.932,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.193,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.813,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.294,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2170.111,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.534,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.083,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.946,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.909,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 148.8,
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
            "value": 336.9,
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
            "value": 974.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1733.4,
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
          "id": "561e6b1a90263d26ab3a24858ab475bf05f61b6a",
          "message": "Ignore seeks to terms without ids, and mirror the Comunica docs\n\nA subject id ordered search took the id of a seek target with a non-null\nassertion, so a target without an id, such as a blank node that a consumer\nreplaced by its own term, set the seek target to NaN. That disabled every later\nseek of the search, without an error. It now ignores such targets.\n\nThe docs of the encodedTerms option and feature, lazyTerms and decodeTerms\nfollow the wording of the same interface in Comunica after its review.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T11:08:24Z",
          "tree_id": "e738abb4cdff9001c31806cf5b67e26363a571ae",
          "url": "https://github.com/rubensworks/hdt.js/commit/561e6b1a90263d26ab3a24858ab475bf05f61b6a"
        },
        "date": 1798369898248,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 855.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1120.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 86.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 91.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.089,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.601,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.446,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.094,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.244,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.15,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 65.212,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.578,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1576.793,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.634,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.328,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.158,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.43,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 101.8,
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
            "value": 332.3,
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
            "value": 968.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1201.8,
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
          "id": "2578b37ab9840965300a96415c6699f9b0e66669",
          "message": "Move the doc of cacheSlots back above it\n\nThe interface of the encoded term cache was added between cacheSlots and\nits doc comment, which left cacheSlots without one.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T12:27:20Z",
          "tree_id": "94d4b36f5ef8d99d1b300b252bd95925477c5f1f",
          "url": "https://github.com/rubensworks/hdt.js/commit/2578b37ab9840965300a96415c6699f9b0e66669"
        },
        "date": 1798374662642,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1040.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1238.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 276.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 93.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 155,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.973,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.371,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.43,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.995,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.986,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.173,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.171,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.392,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1592.446,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.077,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.175,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.028,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.735,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 132.5,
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
            "value": 339,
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
            "value": 976.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1456.6,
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
          "id": "a84ca3a80dd0552191f33e4140c7bea4c8f8079c",
          "message": "Stop waiting for the ranges of term types in the first lookups\n\nThe first lookup with encoded terms waited for 16 searches of the\ndictionary, which tell which ids are literals or blank nodes. Over HTTP\nwithout a ranks file, these take 4 rounds of requests, while short\nqueries only need a few terms. LDBC IS 4 took 1.39 s cold over HTTP\nwith encoded terms, against about 1.06 s without.\n\n- Patterns without bound variables do not need the ranges.\n- A document loads the ranges once, from its first lookup with encoded\n  terms, while lookups read their own data, and only awaits them to\n  create terms.\n- Until then, a document decodes up to 64 terms rather than waiting,\n  which gives their term types in 1 round.\n- The start of literals is found by comparing the first string of a\n  section, as literals start most sections, which saves a round.\n\nCold over HTTP (50 ms round trips, 100 Mbit/s), 2 runs each, before and\nafter, sums of first runs:\n\n  WatDiv 100   29.8, 30.0 s   ->  29.1, 29.0 s\n  BSBM 10k     11.4, 11.3 s   ->  11.0, 10.9 s\n  LDBC         148.5, 148.5 s ->  145.7, 146.2 s (733 -> 672 MB)\n  LDBC IS 4    1,394 ms       ->  1,153, 1,161 ms\n  LDBC IS 5    1,722, 1,726 ms -> 1,530, 1,532 ms\n\nWaiting for the ranges only when the budget runs out, rather than\nloading them from the first lookup, made IS 4 as fast as without encoded\nterms, but BSBM 1.2 s slower. Locally, times stay within noise.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T15:35:03Z",
          "tree_id": "bd882baafbe3563a85c382ab0e9f00a4f5c5f385",
          "url": "https://github.com/rubensworks/hdt.js/commit/a84ca3a80dd0552191f33e4140c7bea4c8f8079c"
        },
        "date": 1798385889400,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1010.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1247.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 98.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.793,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.689,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.001,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.807,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.774,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.053,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 53.617,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 24.798,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1599.18,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.675,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.481,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.765,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.685,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 130.9,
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
            "value": 334.7,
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
            "value": 974.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1414.9,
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
          "id": "459be7cfde9d2e755d993f76e3dede5154c953f6",
          "message": "Address review: shorter docs, and align the source interface with Comunica\n\nThe copy of IRdfJsSourceExtended now has the same doc comments and member\norder as in comunica#2182, apart from the import of QuadTermName and the note\non why it is copied.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T13:23:29Z",
          "tree_id": "6fb15845162f3802310c97ee484053c1673bcebc",
          "url": "https://github.com/rubensworks/hdt.js/commit/459be7cfde9d2e755d993f76e3dede5154c953f6"
        },
        "date": 1798464432522,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1239.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1554.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 375.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 122.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 131.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.261,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.373,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.737,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.858,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.402,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.94,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.794,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.923,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2171.675,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.849,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.401,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.958,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.866,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 148.3,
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
            "value": 336.8,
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
            "value": 977.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1769.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}