window.BENCHMARK_DATA = {
  "lastUpdate": 1798318963040,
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
          "id": "f90794def1651fae05f7af55a566622069d41e33",
          "message": "Prototype dictionary-encoded terms in bindings\n\nComunica spent most of its dictionary work on terms that it never needed\nas strings. Every term of every lookup result was decoded, and terms\nbound by one lookup were encoded back to ids for the next one. On WatDiv\n100 over HTTP, the queries decoded 72,249 strings and encoded 63,135\nterms, while they only produce a few thousand distinct terms.\n\nWith the new `encodedTerms` option, `matchBindings`, `getBindings` and\n`getBindingsBatch` bind `EncodedTerm` objects instead:\n\n- Terms are interned per role and id, and know their term type from the\n  id ranges of the dictionary sections, so they need no decoding to\n  exist.\n- `equals` compares the ids of terms of the same dictionary. Shared\n  subjects and objects have the same id in both roles. Literals can have\n  several strings for the same term, so they are compared by value. IRIs\n  are compared to other IRIs by the cached id of their string, if it was\n  looked up before.\n- Lookups use the ids of encoded terms of the same document. Literals\n  are looked up by their strings, for the same reason.\n- Values decode when they are read for documents that load\n  synchronously (`features.lazyTerms`). Other documents decode with\n  `decodeTerms(terms)`, which loads the pages of their strings first.\n- Blank nodes are decoded at once, since Comunica rewrites them.\n- Patterns with a variable that is both the predicate and another term\n  bind plain terms, since predicates are compared by value.\n- Views share the encoded terms and term type ranges of their document.\n\nMerge joins in Comunica compare terms by value, and scans in the order of\nsubjects merge the shared and the subject-only sections in string order,\nwhich decodes every subject. With encoded terms, such scans are in the\norder of subject ids instead, and the iterator exposes that order as\n`resultOrderComparator` (a scope, a comparator and the id of a term) so\nthat joins can merge in it. Seeks convert their target to a subject id.\nThis is not used if subjects include literals, which have no subject id\norder across sections, or before the term types of ids are known.\n\n`dictionaryStats` counts dictionary decodes, encodes, encoded terms and\nbytes of dictionary data that was read, to measure this.\n\nMeasurements, with the Comunica prototype on its branch\nclaude/encoded-terms-prototype, reading every value of every result.\nCold runs are 1 instance per template over HTTP (50 ms RTT, 100 Mbit/s).\n\n  WatDiv 100 over HTTP:   34.6 s -> 29.0 s, decodes 72,249 -> 1,404,\n                          encodes 63,135 -> 127, dictionary 66 -> 32 MB\n  BSBM 10k over HTTP:     13.2 s -> 11.0 s, decodes 2,367 -> 1,109,\n                          encodes 1,144 -> 127, dictionary 40 -> 35 MB\n  WatDiv 1000 over HTTP:  208.7 s -> 171.1 s, decodes 770,659 -> 12,171,\n                          encodes 666,423 -> 127, dictionary 569 -> 228 MB\n  WatDiv 1000 locally, 5 instances per template, second pass:\n                          51.3 s -> 36.9 s, decodes 14,623,656 -> 36,728,\n                          encodes 970,266 -> 0\n  WatDiv 100 locally, same: 3.9 s -> 3.4 s, decodes 1,433,405 -> 725\n\nThe remaining decodes are mostly values of results, numeric filters and\nORDER BY keys. All results are the same as without encoded terms (an\norder-independent hash of every result of 3 instances per template, on\nWatDiv 100 and BSBM 10k, locally and over HTTP). The measurements were\ntaken before fixes for views and for seeks to a subject right after one\nthat spans two batches, which let one binding of that subject through.\nNeither occurs in these runs: they use no views, and merge joins drop\nbindings before the key that they seek to.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T20:59:31Z",
          "tree_id": "050afaea8d59081040defef1fc71c1bf6fa06cd6",
          "url": "https://github.com/rubensworks/hdt.js/commit/f90794def1651fae05f7af55a566622069d41e33"
        },
        "date": 1798318962663,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 206188,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59470,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 208991,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61717,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 206215,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59491,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 208849,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61639,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}