window.BENCHMARK_DATA = {
  "lastUpdate": 1798318964697,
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
          "id": "f90794def1651fae05f7af55a566622069d41e33",
          "message": "Prototype dictionary-encoded terms in bindings\n\nComunica spent most of its dictionary work on terms that it never needed\nas strings. Every term of every lookup result was decoded, and terms\nbound by one lookup were encoded back to ids for the next one. On WatDiv\n100 over HTTP, the queries decoded 72,249 strings and encoded 63,135\nterms, while they only produce a few thousand distinct terms.\n\nWith the new `encodedTerms` option, `matchBindings`, `getBindings` and\n`getBindingsBatch` bind `EncodedTerm` objects instead:\n\n- Terms are interned per role and id, and know their term type from the\n  id ranges of the dictionary sections, so they need no decoding to\n  exist.\n- `equals` compares the ids of terms of the same dictionary. Shared\n  subjects and objects have the same id in both roles. Literals can have\n  several strings for the same term, so they are compared by value. IRIs\n  are compared to other IRIs by the cached id of their string, if it was\n  looked up before.\n- Lookups use the ids of encoded terms of the same document. Literals\n  are looked up by their strings, for the same reason.\n- Values decode when they are read for documents that load\n  synchronously (`features.lazyTerms`). Other documents decode with\n  `decodeTerms(terms)`, which loads the pages of their strings first.\n- Blank nodes are decoded at once, since Comunica rewrites them.\n- Patterns with a variable that is both the predicate and another term\n  bind plain terms, since predicates are compared by value.\n- Views share the encoded terms and term type ranges of their document.\n\nMerge joins in Comunica compare terms by value, and scans in the order of\nsubjects merge the shared and the subject-only sections in string order,\nwhich decodes every subject. With encoded terms, such scans are in the\norder of subject ids instead, and the iterator exposes that order as\n`resultOrderComparator` (a scope, a comparator and the id of a term) so\nthat joins can merge in it. Seeks convert their target to a subject id.\nThis is not used if subjects include literals, which have no subject id\norder across sections, or before the term types of ids are known.\n\n`dictionaryStats` counts dictionary decodes, encodes, encoded terms and\nbytes of dictionary data that was read, to measure this.\n\nMeasurements, with the Comunica prototype on its branch\nclaude/encoded-terms-prototype, reading every value of every result.\nCold runs are 1 instance per template over HTTP (50 ms RTT, 100 Mbit/s).\n\n  WatDiv 100 over HTTP:   34.6 s -> 29.0 s, decodes 72,249 -> 1,404,\n                          encodes 63,135 -> 127, dictionary 66 -> 32 MB\n  BSBM 10k over HTTP:     13.2 s -> 11.0 s, decodes 2,367 -> 1,109,\n                          encodes 1,144 -> 127, dictionary 40 -> 35 MB\n  WatDiv 1000 over HTTP:  208.7 s -> 171.1 s, decodes 770,659 -> 12,171,\n                          encodes 666,423 -> 127, dictionary 569 -> 228 MB\n  WatDiv 1000 locally, 5 instances per template, second pass:\n                          51.3 s -> 36.9 s, decodes 14,623,656 -> 36,728,\n                          encodes 970,266 -> 0\n  WatDiv 100 locally, same: 3.9 s -> 3.4 s, decodes 1,433,405 -> 725\n\nThe remaining decodes are mostly values of results, numeric filters and\nORDER BY keys. All results are the same as without encoded terms (an\norder-independent hash of every result of 3 instances per template, on\nWatDiv 100 and BSBM 10k, locally and over HTTP). The measurements were\ntaken before fixes for views and for seeks to a subject right after one\nthat spans two batches, which let one binding of that subject through.\nNeither occurs in these runs: they use no views, and merge joins drop\nbindings before the key that they seek to.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-26T20:59:31Z",
          "tree_id": "050afaea8d59081040defef1fc71c1bf6fa06cd6",
          "url": "https://github.com/rubensworks/hdt.js/commit/f90794def1651fae05f7af55a566622069d41e33"
        },
        "date": 1798318964325,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 975.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1200.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 275.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 96.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 131.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.376,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.975,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.67,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.206,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.587,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.55,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.206,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.654,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1606.78,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.17,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.376,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.26,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.688,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 127.7,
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
            "value": 333.3,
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
            "value": 969.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1385.4,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}