window.BENCHMARK_DATA = {
  "lastUpdate": 1797505940568,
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
          "id": "ca3b7c3c0dc73f970840bb211c9e2ee3878eb02e",
          "message": "Evaluate basic graph patterns in id space\n\nA query engine that joins triple patterns one by one through match()\nconverts every intermediate binding to terms and back, and looks up each\nbinding on its own. Over HTTP that is a round trip per page of each\nlookup, and the pages of different lookups are not read together.\n\nBgpEvaluator evaluates a whole basic graph pattern of the default graph\ninside the document instead:\n- bindings stay ids, and only projected variables are converted to terms;\n- the plan is greedy, from the triple counts of the patterns, the\n  distinct subjects of predicates from the predicate index, and a Chao1\n  estimate of their distinct objects from 256 sampled triples;\n- later patterns are bind joins over batches of bindings (4096 for local\n  documents, 65536 for remote ones), of which the lookups by subject load\n  their pages in 4 rounds (bitmapY, arrayY with bitmapZ, bitmapZ of the\n  found Ys, arrayZ), and other lookups load theirs together;\n- patterns that bind no variable that is used later are counted instead of\n  enumerated, so solutions keep multiplicities without DISTINCT.\n\nHdtDocument exposes it as queryBgp, and as matchBgp and countBgp with\nfeatures.bgp, so a query engine can hand a basic graph pattern to the\ndocument and estimate its cardinality. Estimates are only 0 if a pattern\nhas no triples, since correlated patterns make planned estimates far too\nlow, and an engine takes 0 as empty: with 0, Comunica evaluated an\nOPTIONAL of BSBM Q3 completely instead of binding it, reading 35 MB.\nA union of one document delegates to the document; unions of several do\nnot, as their patterns would have to be joined across documents.\nVariables in both predicate and subject or object positions are not\nsupported, since those ids can not be compared.\n\nMeasured through Comunica handing whole BGPs to documents, against the\nparent commit with Comunica joining triple patterns, with the same\nresults on all queries. Locally, the geomean of median times of all\ninstances; cold, one instance per template on a fresh document over a\nlink of 50 ms latency and 100 Mbit/s:\n- WatDiv, 10.9 million triples: locally from 6.2 to 2.6 ms (C2 from 111\n  to 15 ms, C3 from 894 to 199 ms, L1 slower from 1.2 to 1.4 ms); cold\n  from 2.49 to 1.04 s, and from 445 to 142 MB in 1790 instead of 1582\n  requests (C3 from 11.7 to 0.9 s, L2 slower from 1.00 to 1.31 s and S5\n  from 0.48 to 0.60 s).\n- WatDiv, 109 million triples: locally from 28.2 to 9.6 ms (C2 from 2.4 s\n  to 201 ms, L1 slower from 1.1 to 1.3 ms and S7 from 0.9 to 1.0 ms);\n  cold 3.5 s, 111 s for all templates. The parent commit was not measured\n  cold, as C1 alone takes 27 minutes and reads 19 GB, as on master.\n- BSBM, 3.6 million triples: locally from 4.8 to 3.6 ms; cold from 1.40\n  to 0.92 s, and from 117 to 99 MB, with no template slower.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T10:52:18Z",
          "tree_id": "04e541186bdb1f840f5f6526916218ad9b109bdc",
          "url": "https://github.com/rubensworks/hdt.js/commit/ca3b7c3c0dc73f970840bb211c9e2ee3878eb02e"
        },
        "date": 1797504835818,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1217.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1433.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 292.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 80.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 153.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 11.333,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.298,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.139,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.027,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.444,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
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
          "id": "f913f08f31e1f9834d05ec181aa9481bef4ae113",
          "message": "Share a budget among the speculative reads of a turn\n\nSpeculative reads (the object index range of an object, the Y values and\nZ bitmap of a subject range, the subjects of matching positions, and the\npredicates of object index entries) were each allowed up to the read cost\nof their source on their own. The evaluator starts many lookups in the\nsame turn, so these add up: the 332 object lookups of WatDiv C1 each read\nup to 256 KB ahead, 38 MB in total for a query that needs far less.\n\nReads that start in the same turn are parallel, so they save round trips\ntogether rather than each. They now share a budget of 8 read costs per\nsource and turn, which is reset in a microtask, like the fixed read cost\nthat PagedRegion charges per turn.\n\nMeasured through Comunica with whole BGPs handed to the document, cold, on\na fresh document per template over a shared link of 50 ms and 100 Mbit/s,\nagainst the previous commit. Results are identical.\n\n- WatDiv, 10.9M triples: geomean 1036 -> 973 ms, total 23.8 -> 21.2 s,\n  142 -> 114 MB, 1790 -> 1883 requests.\n  C1 3.95 -> 2.05 s (38 -> 14 MB), L5 1.41 -> 1.17 s, S4 1.35 -> 1.17 s.\n- WatDiv, 109M triples: geomean 3.50 -> 3.24 s, total 111 -> 90 s,\n  1092 -> 852 MB. C1 29.1 -> 11.7 s, S4 10.9 -> 8.2 s.\n- BSBM, 3.6M triples: geomean 924 -> 922 ms, 99 -> 100 MB.\n- No template is more than 3% slower. Local documents have no read cost,\n  so they do not speculate, and are unchanged.\n\nSmaller budgets cost round trips where a speculative read was denied:\n\n- 1 read cost: WatDiv 10.9M geomean 1028 ms, with F3 1.21 -> 1.39 s,\n  F4 1.28 -> 1.40 s and S5 0.60 -> 0.68 s. On F3, the denied read adds a\n  round trip, and the extra fixed cost it charges makes arrayY read its\n  remaining 2 MB just before the query ends.\n- 4 read costs: geomean 982 ms, with F3 still at 1.40 s.\n\nIn traces of the same queries, 16 read costs were no better than 8.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T11:10:29Z",
          "tree_id": "9a185392bfb54739fc533c868182870c13c564cf",
          "url": "https://github.com/rubensworks/hdt.js/commit/f913f08f31e1f9834d05ec181aa9481bef4ae113"
        },
        "date": 1797505940126,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1643.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1983,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 427.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 122.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 158.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.294,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.731,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 59.066,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 51.923,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 25.519,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}