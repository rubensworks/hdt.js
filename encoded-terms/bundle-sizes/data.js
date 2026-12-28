window.BENCHMARK_DATA = {
  "lastUpdate": 1798464431328,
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
          "id": "a947f1116bc157c4c7e5a1915bc89b1cdc3a1760",
          "message": "Bind dictionary-encoded terms that decode once their values are read\n\nComunica spent most of its dictionary work on terms that it never needed\nas strings. Every term of every lookup result was decoded, and terms\nbound by one lookup were encoded back to ids for the next one. On WatDiv\n100 over HTTP, the queries decoded 72,249 strings and encoded 63,135\nterms, while they only produce a few thousand distinct terms.\n\nWith the new `encodedTerms` option, `matchBindings`, `getBindings` and\n`getBindingsBatch` bind `EncodedTerm` objects instead:\n\n- Terms are interned per role and id, and know their term type from the\n  id ranges of the dictionary sections, so they need no decoding to\n  exist.\n- `equals` compares the ids of terms of the same dictionary. Shared\n  subjects and objects have the same id in both roles. Literals can have\n  several strings for the same term, so they are compared by value. IRIs\n  are compared to other IRIs by the cached id of their string, if it was\n  looked up before.\n- Lookups use the ids of encoded terms of the same document. Literals\n  are looked up by their strings, for the same reason.\n- Values decode when they are read for documents that load\n  synchronously (`features.lazyTerms`). Other documents decode with\n  `decodeTerms(terms)`, which loads the pages of their strings first.\n- Blank nodes are decoded at once, since Comunica rewrites them.\n- Patterns with a variable that is both the predicate and another term\n  bind plain terms, since predicates are compared by value.\n- Views share the encoded terms and term type ranges of their document.\n\nMerge joins in Comunica compare terms by value, and scans in the order of\nsubjects merge the shared and the subject-only sections in string order,\nwhich decodes every subject. With encoded terms, such scans are in the\norder of subject ids instead, and the iterator exposes that order as\n`resultOrderComparator` (a scope, a comparator and the id of a term) so\nthat joins can merge in it. Seeks convert their target to a subject id.\nThis is not used if subjects include literals, which have no subject id\norder across sections, or before the term types of ids are known.\n\nMeasured with Comunica joins that request encoded terms\n(comunica/comunica#2182), against the same joins without them, reading\nevery value of every result. Over HTTP is emulated (50 ms RTT,\n100 Mbit/s), with 1 instance per template unless noted.\n\n  WatDiv 100 over HTTP:   36.8 s -> 29.4 s\n  BSBM 10k over HTTP:     13.2 s -> 11.0 s\n  WatDiv 1000 over HTTP:  229 s -> 171 s\n  WatDiv 1000 locally, 5 instances per template, second pass:\n                          49.8 s -> 32.2 s\n  WatDiv 100 locally, same: 4.9 s -> 3.3 s\n\nWith counters of dictionary accesses in a prototype of the same changes:\n\n  WatDiv 100 over HTTP:   decodes 72,249 -> 1,404, encodes 63,135 -> 127,\n                          dictionary data read 66 -> 32 MB\n  BSBM 10k over HTTP:     decodes 2,367 -> 1,109, encodes 1,144 -> 127,\n                          dictionary data read 40 -> 35 MB\n  WatDiv 1000 over HTTP:  decodes 770,659 -> 12,171, encodes 666,423 -> 127,\n                          dictionary data read 569 -> 228 MB\n  WatDiv 1000 locally, second pass: decodes 14,623,656 -> 36,728,\n                          encodes 970,266 -> 0\n\nThe remaining decodes are mostly values of results, numeric filters and\nORDER BY keys. All results are the same as without encoded terms (an\norder-independent hash of every result of 3 instances per template, on\nWatDiv 100 and BSBM 10k, locally and over HTTP).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T23:59:15Z",
          "tree_id": "a34462e7691af922aa4c1f0064c3668993e4cf9d",
          "url": "https://github.com/rubensworks/hdt.js/commit/a947f1116bc157c4c7e5a1915bc89b1cdc3a1760"
        },
        "date": 1798329680407,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 204905,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58984,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 207745,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61250,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 204932,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59006,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 207598,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61166,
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
          "id": "4acc3788044a69c31f7413a9489893f1f7784336",
          "message": "Merge bindings-batch into encoded-terms\n\nBrings in the shorter getBindingsBatch docs from review. The header of\nthe copied source interface no longer lists Comunica pull requests here\neither, including those of the encoded-terms features.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T06:52:16Z",
          "tree_id": "70a888931ebfa6616ba15ca6093fdea30c322cec",
          "url": "https://github.com/rubensworks/hdt.js/commit/4acc3788044a69c31f7413a9489893f1f7784336"
        },
        "date": 1798354577839,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 204905,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58984,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 207745,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61250,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 204932,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59006,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 207598,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61166,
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
          "id": "fe228212559053284acb6a0f3a1625b045bfd7c1",
          "message": "Allocate the caches of encoded terms on first use\n\nDocuments allocated the caches of encoded terms when they were opened,\nof up to 16,384 slots per role, also if they were never queried with\nencoded terms. Opening BSBM 10k with its index took 3.8 ms instead of\n3.1 ms (median of 40 runs, alternating with the base branch), which the\nCI benchmark of opening a file with its index flagged as 1.41 times\nslower. With the caches allocated on first use, opening takes 2.8 to\n2.9 ms on both branches. Derived documents still share the caches of\ntheir base.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T07:09:24Z",
          "tree_id": "eb630733e9437d6372a6fa0ed699b1bc73024c2e",
          "url": "https://github.com/rubensworks/hdt.js/commit/fe228212559053284acb6a0f3a1625b045bfd7c1"
        },
        "date": 1798355552551,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 204893,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59006,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 207733,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 204920,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59028,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 207586,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61194,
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
          "id": "8419ed05241a688dedee12253957373c71e248ee",
          "message": "Merge master into encoded-terms\n\nmaster now has getBindingsBatch as a squashed commit, of which the tree\nis the same as that of the bindings-batch branch merged here before.\nThe conflicts are those same changes applied twice, so this keeps the\nfiles of this branch, and the diff against master is only the changes\nof encoded terms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T07:47:36Z",
          "tree_id": "eb630733e9437d6372a6fa0ed699b1bc73024c2e",
          "url": "https://github.com/rubensworks/hdt.js/commit/8419ed05241a688dedee12253957373c71e248ee"
        },
        "date": 1798357762329,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 204893,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59006,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 207733,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 204920,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59028,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 207586,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61194,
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
          "id": "561e6b1a90263d26ab3a24858ab475bf05f61b6a",
          "message": "Ignore seeks to terms without ids, and mirror the Comunica docs\n\nA subject id ordered search took the id of a seek target with a non-null\nassertion, so a target without an id, such as a blank node that a consumer\nreplaced by its own term, set the seek target to NaN. That disabled every later\nseek of the search, without an error. It now ignores such targets.\n\nThe docs of the encodedTerms option and feature, lazyTerms and decodeTerms\nfollow the wording of the same interface in Comunica after its review.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T11:08:24Z",
          "tree_id": "e738abb4cdff9001c31806cf5b67e26363a571ae",
          "url": "https://github.com/rubensworks/hdt.js/commit/561e6b1a90263d26ab3a24858ab475bf05f61b6a"
        },
        "date": 1798369896648,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 204917,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59014,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 207755,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61289,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 204944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59036,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 207608,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61206,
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
          "id": "2578b37ab9840965300a96415c6699f9b0e66669",
          "message": "Move the doc of cacheSlots back above it\n\nThe interface of the encoded term cache was added between cacheSlots and\nits doc comment, which left cacheSlots without one.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T12:27:20Z",
          "tree_id": "94d4b36f5ef8d99d1b300b252bd95925477c5f1f",
          "url": "https://github.com/rubensworks/hdt.js/commit/2578b37ab9840965300a96415c6699f9b0e66669"
        },
        "date": 1798374661357,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 204917,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59014,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 207755,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61289,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 204944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59036,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 207608,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61206,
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
          "id": "a84ca3a80dd0552191f33e4140c7bea4c8f8079c",
          "message": "Stop waiting for the ranges of term types in the first lookups\n\nThe first lookup with encoded terms waited for 16 searches of the\ndictionary, which tell which ids are literals or blank nodes. Over HTTP\nwithout a ranks file, these take 4 rounds of requests, while short\nqueries only need a few terms. LDBC IS 4 took 1.39 s cold over HTTP\nwith encoded terms, against about 1.06 s without.\n\n- Patterns without bound variables do not need the ranges.\n- A document loads the ranges once, from its first lookup with encoded\n  terms, while lookups read their own data, and only awaits them to\n  create terms.\n- Until then, a document decodes up to 64 terms rather than waiting,\n  which gives their term types in 1 round.\n- The start of literals is found by comparing the first string of a\n  section, as literals start most sections, which saves a round.\n\nCold over HTTP (50 ms round trips, 100 Mbit/s), 2 runs each, before and\nafter, sums of first runs:\n\n  WatDiv 100   29.8, 30.0 s   ->  29.1, 29.0 s\n  BSBM 10k     11.4, 11.3 s   ->  11.0, 10.9 s\n  LDBC         148.5, 148.5 s ->  145.7, 146.2 s (733 -> 672 MB)\n  LDBC IS 4    1,394 ms       ->  1,153, 1,161 ms\n  LDBC IS 5    1,722, 1,726 ms -> 1,530, 1,532 ms\n\nWaiting for the ranges only when the budget runs out, rather than\nloading them from the first lookup, made IS 4 as fast as without encoded\nterms, but BSBM 1.2 s slower. Locally, times stay within noise.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T15:35:03Z",
          "tree_id": "bd882baafbe3563a85c382ab0e9f00a4f5c5f385",
          "url": "https://github.com/rubensworks/hdt.js/commit/a84ca3a80dd0552191f33e4140c7bea4c8f8079c"
        },
        "date": 1798385887657,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 205714,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59242,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 208544,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61516,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 205741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59262,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 208400,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61438,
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
          "id": "459be7cfde9d2e755d993f76e3dede5154c953f6",
          "message": "Address review: shorter docs, and align the source interface with Comunica\n\nThe copy of IRdfJsSourceExtended now has the same doc comments and member\norder as in comunica#2182, apart from the import of QuadTermName and the note\non why it is copied.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T13:23:29Z",
          "tree_id": "6fb15845162f3802310c97ee484053c1673bcebc",
          "url": "https://github.com/rubensworks/hdt.js/commit/459be7cfde9d2e755d993f76e3dede5154c953f6"
        },
        "date": 1798464431084,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 205714,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59242,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 208544,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61516,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 205741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59262,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 208400,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61438,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}