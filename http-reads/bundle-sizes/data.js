window.BENCHMARK_DATA = {
  "lastUpdate": 1798088719630,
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
          "id": "8ca1c00bfbfd7e9522070d098d69f332d32f3fe6",
          "message": "Prototype: fewer sequential round trips when reading over HTTP\n\nOpening a document over HTTP took a chain of 10 to 12 sequential range\nrequests, opening the index another 8, a term lookup 2 to 4 rounds of\nbinary-search probes, and finding a predicate in the object index one\nread per probe. At 50 ms RTT these chains dominated cold lookups.\n\nChanges:\n- Ranks files get format version 2: tagged sections with the rank\n  directories (as in version 1), the byte ranges that opening reads\n  (data of bitmaps is marked, so readers that page bitmaps skip it),\n  and per dictionary section sampled keys, which are the shortest\n  prefixes that separate every k-th block from the block before it,\n  with k chosen so that a sample spans about 64 KiB of text.\n  Version 1 files are still read. For WatDiv 100 (78 MB HDT) the file\n  is 10 KB, of which 7.4 KB are samples.\n- fromUrl fetches both ranks files in parallel with the start of the\n  HDT file, and then fetches all ranges that opening reads in parallel\n  (PrefetchingByteSource), so opening takes 2 rounds instead of 10.\n  The index is opened in 1 round the same way.\n- Remote lookups in a dictionary section first narrow the blocks via\n  the samples and load them in one read, so a lookup takes 1 round.\n  Samples are only used if they match the section, and a separator\n  must be a prefix of the first string of its block, else they are\n  dropped.\n- Patterns that need the index load it in parallel with their terms.\n- Predicate bounds in the object index compare 8 positions per load.\n- Searches of a subject load its Z values with its Y values.\n\nCold single-pattern lookups (fresh open per pattern, WatDiv 100,\nmedian ms, 50 ms RTT and 100 Mbit/s, before -> with version 2 ranks\nfiles, resident / paged bitmaps):\n  S??  920 -> 502 / 440\n  SPO 1088 -> 391 / 332\n  ?PO 2012 -> 738 / 570\n  ??O 1655 -> 723 / 551\n  ?P? 1477 -> 842 / 681\nCold WatDiv SPARQL via Comunica (20 queries): 106.9 s -> 85.8 s.\nSessions gain less (SPARQL, 100 queries: 68.9 s -> 59.6 s), since\nthere lookups mostly miss on random dictionary pages, and heavy queries\ndecode most of the objects section (34 to 37 MB of 38 MB for C1, F2,\nL5, S3).\n\nThis is a prototype: the new code lacks tests, and the README does not\nyet describe version 2 ranks files.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T04:58:39Z",
          "tree_id": "78882e45b0ae5432b6f779bc47fd450a1680e997",
          "url": "https://github.com/rubensworks/hdt.js/commit/8ca1c00bfbfd7e9522070d098d69f332d32f3fe6"
        },
        "date": 1797484313902,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 171379,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 174936,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52710,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 171406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51056,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 174787,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52642,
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
          "id": "dcdc47dc727caed75a8ce1f62d29ebb709d110fb",
          "message": "Check that the dictionary keys of a ranks file were made for the file, and test ranks files of version 2\n\nThe sampled dictionary keys of a ranks file are only valid for the exact\nHDT file they were made from. Before, a lookup only checked that a key is\na prefix of the first string of its block, which catches most stale\nfiles but not all of them, for example a file with the same dictionary\nlayout and other terms. Ranks files now store the size of the HDT file\nand the CRC of its start up to the end of its header, and the keys are\nonly used if both match. Opening already reads that part of the file, so\nthe check costs no extra read.\n\nAlso:\n- serializeRanks takes a sampleSpan option, so that tests can make keys\n  for small files.\n- loadSubjectSteps no longer starts a floating read of the Z values of\n  the whole subject after its Z range is known. The search requests the\n  Z values it needs right after, and a failure of the floating read was\n  dropped silently.\n- Tests for PrefetchingByteSource, ranks files of version 2, sampled\n  keys in PfcSection, and documents opened over HTTP with ranks files,\n  including a differential mode. Coverage stays at 100%.\n- The README describes what ranks files contain. For WatDiv (10.9M\n  triples), opening over HTTP takes 2 round trips instead of 10, and at\n  50 ms latency and 100 Mbit/s, opening plus one triple pattern takes\n  0.4 to 0.8 s instead of 0.9 to 2 s (medians per pattern shape).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T05:27:57Z",
          "tree_id": "b1474543d0e926ca1701ddb8e2995252e1a5c4a4",
          "url": "https://github.com/rubensworks/hdt.js/commit/dcdc47dc727caed75a8ce1f62d29ebb709d110fb"
        },
        "date": 1797485372101,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 171912,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51224,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 175484,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52945,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 171939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51233,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 175338,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52855,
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
          "id": "0ff5a5662ac966187e8628375b51dc1142d0606b",
          "message": "Retry conflicting commits fewer times in a test of concurrent writers\n\nThe test mocks refresh, so every retry of the first writer conflicts\nagain, and the commit only fails after the default of 50 retries with\nrandom backoff. That took about 2.5 s locally (on master as well), and\nexceeded the 5 s timeout of a CI runner with Node 24, after which the\nnext test failed too, as the fs.link mock of the timed out test stayed\nin place. With 2 retries, the test takes 40 ms and checks the same.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T06:22:03Z",
          "tree_id": "d96d0eadca9e742905e0caa1612a54debb29d99a",
          "url": "https://github.com/rubensworks/hdt.js/commit/0ff5a5662ac966187e8628375b51dc1142d0606b"
        },
        "date": 1797488714255,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 171912,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51224,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 175484,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52945,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 171939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51233,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 175338,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52855,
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
          "id": "eb1fe67d13afec8a3bde7d09e1f7a5f4937098fa",
          "message": "Search predicates in the object index by binary search while the values are loaded\n\nComparing several positions per round only saves time when values must\nbe loaded. For loaded values, it made more comparisons than a binary\nsearch, and allocated arrays every round, which made ?PO lookups of the\nCI benchmark about 20% slower (35.4 us on master, 45.1 us before, 36.9 us\nnow, best of 8 runs of 2,000 lookups locally). As LogArray.lowerBoundSteps\ndoes, the search now only compares several positions per load once it\nreaches a value that is not loaded. Over HTTP with 50 ms of latency, cold\n?PO patterns of WatDiv make the same 273 requests of 46.6 MB as before.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T06:30:13Z",
          "tree_id": "12587cf2bcb39fc670a3393337af77b8cd1ed6be",
          "url": "https://github.com/rubensworks/hdt.js/commit/eb1fe67d13afec8a3bde7d09e1f7a5f4937098fa"
        },
        "date": 1797489189354,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 172073,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51286,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 175641,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 53003,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 172100,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51296,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 175495,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52915,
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
          "id": "b4ff0bb3f4b704f4af73e5254d912ceb66a79bb4",
          "message": "Document format version 2 of .ranks files\n\ndocs/ranks.md came from master, where .ranks files only hold rank\ndirectories in format version 1, while this branch writes version 2,\nwith sections for the file, the rank directories, the ranges that\nopening reads and sampled keys of the dictionary. The documentation\nnow explains the two new sections, their byte layout and validation,\nand its example is the version 2 file of synthetic.hdt, of 541 bytes,\nwhich serializeRanks writes on this branch.\n\nThe WatDiv numbers are measured on this branch with a residentSize of\n64 KiB and a local range server: opening over HTTP reads 1.89 MB in 14\nrequests without .ranks files and 335 KB in 7 requests with them,\nagainst 236 KB in 11 requests with version 1 files on master. Both\nproduce the same 2,528 quads for ?s schema:caption ?o.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:36:30Z",
          "tree_id": "753fae2795e7a0a8f70952a54c2998e09794b893",
          "url": "https://github.com/rubensworks/hdt.js/commit/b4ff0bb3f4b704f4af73e5254d912ceb66a79bb4"
        },
        "date": 1797939492423,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 172101,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51353,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 175663,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 53035,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 172128,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51364,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 175517,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52946,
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
          "id": "7741cb0b1388e137342d6a8979edc6c02ac7a1a9",
          "message": "Merge master into http-reads\n\nConflicts with the merged lookups, counts and offsets of master:\n\n- HdtDocument.toIdPatternsSteps: master returns the ids of terms that it\n  already knows without steps, and otherwise this branch looks the terms\n  up together with the index. If all ids are known, there is no lookup to\n  overlap the index with, so the search loads it, as on master. A test\n  covers this for a document that loads its data asynchronously.\n- TriplesSearcher.searchSubjectPredicate: master's binary search of\n  resident data comes first. Otherwise this branch loads the subject's\n  Y values, with its Z range and values, before the search with steps.\n  For resident data that load was already a no-op.\n- TriplesSearcher constants and docs/ranks.md: both sides, with master's\n  wording of the sentence that both changed.\n\nCold WatDiv 1000 queries through Comunica over HTTP (one instance of each\nof the 20 templates) return the same results. Requests and bytes are the\nsame for 17 templates. C1 drops from 172,606 requests and 17.3 GB to 831\nrequests and 93 MB, C2 from 4,513 requests and 203 MB to 3,285 and 118 MB,\nand C3 from 1,195 to 1,024 requests. Master alone reads about as little\nfor these (870, 3,204 and 1,061 requests), so the gain comes from\nmaster's counts and features, not from this merge's resolutions.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T03:57:40Z",
          "tree_id": "24195b417ca762f8da6819975b055ee23a9a6c4e",
          "url": "https://github.com/rubensworks/hdt.js/commit/7741cb0b1388e137342d6a8979edc6c02ac7a1a9"
        },
        "date": 1798084749299,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 189024,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 54987,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 192338,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 57171,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 189051,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 55009,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 192189,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 57081,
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
          "id": "951f5811f8d424dfe8ca59e61ee03596cc66599d",
          "message": "Keep version 1 of the ranks format\n\nAs suggested in review, the format does not need a new version before\n1.0.0. The layout with sections is now version 1, and files in the\nearlier layout without sections are no longer read.\n\nThose earlier files also end with a CRC of all preceding bytes, so they\npass the CRC check. Sections must now end exactly at the CRC, which\nrejects them as invalid instead of misreading their bytes as sections.\nAs before, opening only fails on an invalid file if its rank directories\nare needed, and such files can be generated again.\n\nThe serialization of the earlier layout only remains for the directories\nsection, and the tests that used it now go through ranks files.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T05:04:11Z",
          "tree_id": "1d9624b5a93901de878b4ac4161cf706b7a97ea6",
          "url": "https://github.com/rubensworks/hdt.js/commit/951f5811f8d424dfe8ca59e61ee03596cc66599d"
        },
        "date": 1798088719200,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 188590,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 54881,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 191855,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 57023,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 188617,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 54901,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 191706,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 56931,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}