window.BENCHMARK_DATA = {
  "lastUpdate": 1798468717690,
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
          "id": "ca3b7c3c0dc73f970840bb211c9e2ee3878eb02e",
          "message": "Evaluate basic graph patterns in id space\n\nA query engine that joins triple patterns one by one through match()\nconverts every intermediate binding to terms and back, and looks up each\nbinding on its own. Over HTTP that is a round trip per page of each\nlookup, and the pages of different lookups are not read together.\n\nBgpEvaluator evaluates a whole basic graph pattern of the default graph\ninside the document instead:\n- bindings stay ids, and only projected variables are converted to terms;\n- the plan is greedy, from the triple counts of the patterns, the\n  distinct subjects of predicates from the predicate index, and a Chao1\n  estimate of their distinct objects from 256 sampled triples;\n- later patterns are bind joins over batches of bindings (4096 for local\n  documents, 65536 for remote ones), of which the lookups by subject load\n  their pages in 4 rounds (bitmapY, arrayY with bitmapZ, bitmapZ of the\n  found Ys, arrayZ), and other lookups load theirs together;\n- patterns that bind no variable that is used later are counted instead of\n  enumerated, so solutions keep multiplicities without DISTINCT.\n\nHdtDocument exposes it as queryBgp, and as matchBgp and countBgp with\nfeatures.bgp, so a query engine can hand a basic graph pattern to the\ndocument and estimate its cardinality. Estimates are only 0 if a pattern\nhas no triples, since correlated patterns make planned estimates far too\nlow, and an engine takes 0 as empty: with 0, Comunica evaluated an\nOPTIONAL of BSBM Q3 completely instead of binding it, reading 35 MB.\nA union of one document delegates to the document; unions of several do\nnot, as their patterns would have to be joined across documents.\nVariables in both predicate and subject or object positions are not\nsupported, since those ids can not be compared.\n\nMeasured through Comunica handing whole BGPs to documents, against the\nparent commit with Comunica joining triple patterns, with the same\nresults on all queries. Locally, the geomean of median times of all\ninstances; cold, one instance per template on a fresh document over a\nlink of 50 ms latency and 100 Mbit/s:\n- WatDiv, 10.9 million triples: locally from 6.2 to 2.6 ms (C2 from 111\n  to 15 ms, C3 from 894 to 199 ms, L1 slower from 1.2 to 1.4 ms); cold\n  from 2.49 to 1.04 s, and from 445 to 142 MB in 1790 instead of 1582\n  requests (C3 from 11.7 to 0.9 s, L2 slower from 1.00 to 1.31 s and S5\n  from 0.48 to 0.60 s).\n- WatDiv, 109 million triples: locally from 28.2 to 9.6 ms (C2 from 2.4 s\n  to 201 ms, L1 slower from 1.1 to 1.3 ms and S7 from 0.9 to 1.0 ms);\n  cold 3.5 s, 111 s for all templates. The parent commit was not measured\n  cold, as C1 alone takes 27 minutes and reads 19 GB, as on master.\n- BSBM, 3.6 million triples: locally from 4.8 to 3.6 ms; cold from 1.40\n  to 0.92 s, and from 117 to 99 MB, with no template slower.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T10:52:18Z",
          "tree_id": "04e541186bdb1f840f5f6526916218ad9b109bdc",
          "url": "https://github.com/rubensworks/hdt.js/commit/ca3b7c3c0dc73f970840bb211c9e2ee3878eb02e"
        },
        "date": 1797504834126,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 190454,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56850,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 193525,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58904,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 190481,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56860,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 193376,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58820,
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
          "id": "f913f08f31e1f9834d05ec181aa9481bef4ae113",
          "message": "Share a budget among the speculative reads of a turn\n\nSpeculative reads (the object index range of an object, the Y values and\nZ bitmap of a subject range, the subjects of matching positions, and the\npredicates of object index entries) were each allowed up to the read cost\nof their source on their own. The evaluator starts many lookups in the\nsame turn, so these add up: the 332 object lookups of WatDiv C1 each read\nup to 256 KB ahead, 38 MB in total for a query that needs far less.\n\nReads that start in the same turn are parallel, so they save round trips\ntogether rather than each. They now share a budget of 8 read costs per\nsource and turn, which is reset in a microtask, like the fixed read cost\nthat PagedRegion charges per turn.\n\nMeasured through Comunica with whole BGPs handed to the document, cold, on\na fresh document per template over a shared link of 50 ms and 100 Mbit/s,\nagainst the previous commit. Results are identical.\n\n- WatDiv, 10.9M triples: geomean 1036 -> 973 ms, total 23.8 -> 21.2 s,\n  142 -> 114 MB, 1790 -> 1883 requests.\n  C1 3.95 -> 2.05 s (38 -> 14 MB), L5 1.41 -> 1.17 s, S4 1.35 -> 1.17 s.\n- WatDiv, 109M triples: geomean 3.50 -> 3.24 s, total 111 -> 90 s,\n  1092 -> 852 MB. C1 29.1 -> 11.7 s, S4 10.9 -> 8.2 s.\n- BSBM, 3.6M triples: geomean 924 -> 922 ms, 99 -> 100 MB.\n- No template is more than 3% slower. Local documents have no read cost,\n  so they do not speculate, and are unchanged.\n\nSmaller budgets cost round trips where a speculative read was denied:\n\n- 1 read cost: WatDiv 10.9M geomean 1028 ms, with F3 1.21 -> 1.39 s,\n  F4 1.28 -> 1.40 s and S5 0.60 -> 0.68 s. On F3, the denied read adds a\n  round trip, and the extra fixed cost it charges makes arrayY read its\n  remaining 2 MB just before the query ends.\n- 4 read costs: geomean 982 ms, with F3 still at 1.40 s.\n\nIn traces of the same queries, 16 read costs were no better than 8.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T11:10:29Z",
          "tree_id": "9a185392bfb54739fc533c868182870c13c564cf",
          "url": "https://github.com/rubensworks/hdt.js/commit/f913f08f31e1f9834d05ec181aa9481bef4ae113"
        },
        "date": 1797505938418,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 190810,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56934,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 193968,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59026,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 190837,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56945,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 193822,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58943,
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
          "id": "d286593d8c331196de8f4e7b408d4cb86abe83f9",
          "message": "Semi-join patterns of constant objects when that reads less\n\nA pattern with a constant predicate and object, of which the subject is\nbound by earlier patterns, such as ?x rdf:type <T>, was joined by looking\nup every bound subject. Over HTTP, a batch of such lookups takes 4 round\ntrips (bitmapY, then arrayY with bitmapZ, then bitmapZ, then arrayZ),\nand each scattered lookup reads up to 4 pages. Yet counting the pattern\nwhile planning already found its range in the object index.\n\nSuch a pattern is now semi-joined if that is expected to read less: its\nsubjects are read once via the object index, in one batch, which takes\nat most 2 round trips (the entries of the range, then the subjects of\ntheir Y positions), and bindings are kept if their subject is among them.\n\n- Over sources with a read cost, the expected bytes of both are compared,\n  with the round trips that a semi-join saves counted as read costs.\n  Lookups read a position of each of the four parts of the triples per\n  subject, and a semi-join reads the range of the object index and a\n  position of bitmapY per triple. Positions are taken as random, and\n  pages that are loaded as free, which PagedRegion now exposes.\n- Without a read cost, a pattern is semi-joined if it has at most 4 times\n  as many triples as there are lookups. Locally, a factor of 64 made\n  WatDiv 109M S2 2.7 times slower, as it collected 212K subjects for 2838\n  lookups; factors up to 16 did not change times beyond noise.\n- The new `semiJoins` option forces semi-joins or lookups.\n\nMeasured through Comunica with whole BGPs handed to the document, cold, on\na fresh document per template over a shared link of 50 ms and 100 Mbit/s,\nagainst the previous commit. Results are identical.\n\n- WatDiv, 10.9M triples: geomean 973 -> 878 ms, total 21.2 -> 19.3 s,\n  114 -> 97 MB, 1883 -> 1517 requests.\n  S2 1.52 -> 0.82 s, S5 0.60 -> 0.36 s, S4 1.17 -> 0.85 s,\n  L2 1.31 -> 0.99 s, F1 0.95 -> 0.76 s.\n- WatDiv, 109M triples: geomean 3.24 -> 2.71 s, total 90.2 -> 76.8 s,\n  852 -> 697 MB, 15697 -> 11729 requests.\n  L2 4.82 -> 1.87 s, S2 7.76 -> 3.07 s, S5 2.51 -> 1.02 s,\n  S4 8.18 -> 4.63 s.\n- BSBM, 3.6M triples: geomean 922 -> 889 ms. Q10 0.93 -> 0.79 s,\n  Q01 0.77 -> 0.66 s.\n- No template is slower. The model chose a semi-join for all 29 candidate\n  stages of these queries, which matches semi-joining without any limit.\n- Locally, times do not change beyond noise: the geomeans of three runs\n  each on WatDiv 109M range from 7.6 to 9.3 ms before and 8.1 to 9.0 ms\n  after.\n\nThe model does reject semi-joins that read too much. Over HTTP on WatDiv\n109M, binding the 4 users that one user follows and keeping those of type\nRole2 (212K triples) takes 667 ms and 2.5 MB with lookups, which the model\nchooses, against 679 ms and 3.2 MB with a semi-join. For the 125 friends\nof a user, it chooses the semi-join: 815 ms and 4.2 MB, against 1349 ms\nand 9.8 MB with lookups.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T11:54:44Z",
          "tree_id": "2d9af02a895231fd798cab02fc82beca35692a80",
          "url": "https://github.com/rubensworks/hdt.js/commit/d286593d8c331196de8f4e7b408d4cb86abe83f9"
        },
        "date": 1797508579172,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192212,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57339,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195328,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59319,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192239,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57349,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195182,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59225,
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
          "id": "2d5c6fa47c9c176a49e3394c2b585bb51b721f2f",
          "message": "Plan basic graph patterns while their first pattern is scanned\n\nOver HTTP, planning took about 72 of the 177 round trips of the first\ninstances of the WatDiv 100 templates (50 ms round trips, 100 Mbit/s),\nand the first pattern only waited for it, even though its choice only\ndepends on the counts of the patterns. Now:\n\n- The counts and the statistics (distinct subjects, object samples) are\n  read in parallel. Once the counts are known, the first pattern is\n  scanned until its first bindings while the statistics still load, and\n  the rest of the plan is made once both are known. Patterns without\n  triples, or a first pattern without bindings, stop the statistics.\n- Counts of a predicate and a constant object stop searching the\n  predicates of the object's triples once the count is known within 25%,\n  which is enough for planning. For L2, the 4,266 triples of `likes\n  Product0` among its 18,129 triples took 5 round trips and 2.9 MB to\n  count exactly, and about 2 round trips within the tolerance.\n  Semi-joins read up to 25% more subjects per batch to compensate.\n- Semi-joins that the plan likely needs, given the estimated bindings of\n  the stage before, are read in the background, so that they overlap\n  with the stages before them. A stage waits for them only once it\n  needs the subjects, and their errors surface only then.\n- `matchBgp` starts evaluating right away, until its first solutions,\n  since Comunica waits for `countBgp` before reading bindings, which\n  otherwise left nothing to overlap with.\n\nhdt.js directly, first instance of each WatDiv 100 template, at 50 ms\nand 100 Mbit/s: geomean 740 -> 715 ms, round trips 177 -> 167.\nThe parts contribute separately: overlap only 721 ms, everything but the\ntolerance 718 ms, everything but background semi-joins 722 ms.\n\nComunica cold over HTTP, at 50 ms and 100 Mbit/s, geomean of all\ninstances:\n\n  WatDiv 100:   878 -> 859 ms (F1 0.76 -> 0.66 s, C1 2.04 -> 1.92 s,\n                C2 1.82 -> 1.71 s, L2 0.99 -> 0.92 s)\n  BSBM 10k:     889 -> 873 ms (Q07 1.31 -> 1.03 s)\n  WatDiv 1000: 2714 -> 2649 ms (L2 1.87 -> 1.56 s, S5 1.02 -> 0.91 s,\n                C3 7.00 -> 7.26 s)\n\nBytes stay the same (97, 98 and 697 MB), requests within 0.3%.\nWithout starting `matchBgp` early, Comunica gained nearly nothing\n(876, 894 and 2683 ms). Locally, timings are within noise, both via\nComunica and for hdt.js directly.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T12:50:49Z",
          "tree_id": "e513c302a9e9931f9f1450396f6fb76682b5756e",
          "url": "https://github.com/rubensworks/hdt.js/commit/2d5c6fa47c9c176a49e3394c2b585bb51b721f2f"
        },
        "date": 1797511945407,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194847,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58184,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 197934,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60174,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194874,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58194,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197788,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60088,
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
          "id": "8175c7455597b0b0cd1c0d1a257b2829bfcff460",
          "message": "Close the rank files of documents, and of documents that fail to open\n\nThe tests on Node.js 26 crashed in CI with \"A FileHandle object was\nclosed during garbage collection\", which Node.js 26 made an error. The\nhandle was of a segment that a dataset test opened with asynchronous\nreads and never closed.\n\nFiles that are not closed are closed by a FinalizationRegistry of\n`ByteSourceFile`. Jest loads modules once per test file, so once a test\nfile is done, its registry can be garbage collected along with the\nhandles it holds, which Node.js then closes itself, failing whichever\ntest file runs next in the same worker. Tracking the handles that each\ntest file leaves open found two causes besides tests that did not close\ntheir documents:\n\n- `close` did not close the sources of rank directories.\n- `fromFile` did not close the files it opened if opening failed, such\n  as for a corrupt rank directory.\n\nNow `close` closes them, `fromFile` closes its files when it fails, and\nthe tests close what they open. No test file leaves a handle open, and\nthe suite passes on Node.js 26 locally.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T13:07:54Z",
          "tree_id": "d9115b6b6ff3c6c72553afc1a48d7b61f7bf25f7",
          "url": "https://github.com/rubensworks/hdt.js/commit/8175c7455597b0b0cd1c0d1a257b2829bfcff460"
        },
        "date": 1797512970981,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195125,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58267,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198198,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60247,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195152,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58279,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198052,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60161,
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
          "id": "826a96719c47fe13223dc6a5134743c5f9334984",
          "message": "Merge master into bgp-evaluation\n\nThrough http-promote, which already has master. The README keeps the\nparagraph of this branch on matchBgp and countBgp, without the\nsentence on distinct terms that master removed. All 858 tests pass\nwith full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:42:15Z",
          "tree_id": "e6cdfb4996dfe06ad1ee6843980b25fc217bd0b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/826a96719c47fe13223dc6a5134743c5f9334984"
        },
        "date": 1797939852681,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194875,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58243,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 197956,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60222,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194902,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58253,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197810,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60136,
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
          "id": "156b9c91edd29df0d64310444f7761d086d79660",
          "message": "Merge http-promote into bgp-evaluation\n\nThis brings in master through http-reads and http-promote. Conflicts:\n\n- Features of HdtDocument and HdtUnion, and their tests: master's\n  distinct counts, unused variables and offsets with this branch's bgp.\n- README: master's sentence on offsets and limits, followed by this\n  branch's paragraph on matchBgp and countBgp.\n\nMaster counts subject-object patterns exactly, so the evaluator's\nfallback of searching a pattern whose count is inexact was no longer\ncovered while it waits for data. A test now estimates patterns of a\npaged document without an index, which still takes that path.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T04:06:43Z",
          "tree_id": "bdc74745b6a79b33468470da356593a34241e4f7",
          "url": "https://github.com/rubensworks/hdt.js/commit/156b9c91edd29df0d64310444f7761d086d79660"
        },
        "date": 1798085408407,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211798,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61952,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214628,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64385,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211825,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61973,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214481,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64297,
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
          "id": "16e548bf94c6222b6a602f1a8de7b0f6f72cdb23",
          "message": "Merge http-promote into bgp-evaluation\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T05:09:07Z",
          "tree_id": "19bed3df22f72df14b695b48b57302e874b0250f",
          "url": "https://github.com/rubensworks/hdt.js/commit/16e548bf94c6222b6a602f1a8de7b0f6f72cdb23"
        },
        "date": 1798089029038,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211364,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61838,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214145,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64233,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211391,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61860,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 213998,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64147,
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
          "id": "b9ded3e6139660b7b928b8a7b1489b6251628346",
          "message": "Merge master into bgp-evaluation\n\nMaster now has http-promote as a squash commit, of which the tree equals\nthe last commit of http-promote, so this only brings in the two README\nsuggestions that were applied there.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T06:26:54Z",
          "tree_id": "19bed3df22f72df14b695b48b57302e874b0250f",
          "url": "https://github.com/rubensworks/hdt.js/commit/b9ded3e6139660b7b928b8a7b1489b6251628346"
        },
        "date": 1798093693064,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211364,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61838,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214145,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64233,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211391,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61860,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 213998,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64147,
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
          "id": "f75bcb16548e6aabf6ccea9d265e2f1e03ecbdb4",
          "message": "Apply the README suggestions of http-promote again\n\nb9ded3e merged master with the last commit of http-promote as merge\nbase, but this branch only contained http-promote up to de14017. The\nmerge thereby took the two README suggestions that were applied to\nhttp-promote afterwards as already present here, and kept the paragraph\nand link that they removed. This applies them again, so that the diff\nof this branch with master is the same as before b9ded3e.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T06:47:38Z",
          "tree_id": "340f811457dd74c4a3451bc8810a22c39bd36434",
          "url": "https://github.com/rubensworks/hdt.js/commit/f75bcb16548e6aabf6ccea9d265e2f1e03ecbdb4"
        },
        "date": 1798094946460,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211364,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61838,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214145,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64233,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211391,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61860,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 213998,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64147,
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
          "id": "8173b73f41718ce855d5cef23ff2ff79ac6ce143",
          "message": "Merge master into bgp-evaluation\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T15:23:20Z",
          "tree_id": "fd0edeaed53e7fcb34b21a328279ffda1ba1a2de",
          "url": "https://github.com/rubensworks/hdt.js/commit/8173b73f41718ce855d5cef23ff2ff79ac6ce143"
        },
        "date": 1798125890035,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212640,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62248,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215397,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64652,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212667,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62270,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215250,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64566,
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
          "id": "d44f7d99682ccb2d588be550cdb7fbfa85b8b2bd",
          "message": "Merge master into bgp-evaluation\n\nBrings in getBindingsBatch. The README conflicts are resolved by keeping\nboth: the sentence on getBindingsBatch before the section on basic graph\npatterns, and batches of bindings in the list of what Comunica obtains\ndirectly, before the paragraph on matchBgp and countBgp.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T07:49:20Z",
          "tree_id": "599caf645f329852e2382c7b31d9264eb17e78a5",
          "url": "https://github.com/rubensworks/hdt.js/commit/d44f7d99682ccb2d588be550cdb7fbfa85b8b2bd"
        },
        "date": 1798357970872,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 214358,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62836,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 217055,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65234,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 214385,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62857,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216908,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65149,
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
          "id": "867d79371bbe48bf5082e18b1f3034e4a0c7970d",
          "message": "Merge master into bgp-evaluation\n\nResolve the conflicts with the encoded terms of master by keeping both:\nthe encodedTerms and lazyTerms features next to the bgp feature, and\nthe README docs of encoded terms before the section on basic graph\npatterns.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T14:25:46Z",
          "tree_id": "d10d1fc50916f25a3a083d6b2166f38ae51d3337",
          "url": "https://github.com/rubensworks/hdt.js/commit/867d79371bbe48bf5082e18b1f3034e4a0c7970d"
        },
        "date": 1798468169598,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 224777,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 65149,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 227188,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 67550,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 224804,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 65170,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 227048,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 67478,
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
          "id": "741747f86b2989f88e0bd07e74f99965f8001eb8",
          "message": "Merge master into bgp-evaluation\n\nKeep both imports where the counts file of master meets the\nspeculative reads of this branch in TriplesSearcher.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T14:34:42Z",
          "tree_id": "515bc0d79d357c855c7f1ee4c0186901c19f9bb8",
          "url": "https://github.com/rubensworks/hdt.js/commit/741747f86b2989f88e0bd07e74f99965f8001eb8"
        },
        "date": 1798468716949,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 229816,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 66634,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 232231,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 69002,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 229843,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 66656,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 232088,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 68925,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}