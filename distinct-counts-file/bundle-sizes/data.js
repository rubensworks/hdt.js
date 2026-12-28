window.BENCHMARK_DATA = {
  "lastUpdate": 1798468003832,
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
          "id": "d39b553125f2d45d8c27ee5b168de5850c266935",
          "message": "Store the distinct subjects and objects of each predicate in a counts file\n\nQuery engines such as Comunica plan joins with the number of distinct\nobjects of a predicate. Local documents count these from the index when\nfirst needed, which grows with the file: on WatDiv with 108M triples, the\nfirst count of price takes 3.3 s (121 ms at 10.9M triples) and friendOf\n2.2 s, and documents over HTTP do not have them at all.\n\nA .counts file next to the HDT file now stores them: magic HDTCOUNT,\ntagged sections as in ranks files (whose section code moves to\nSectionFile), the same file identity, and per predicate the distinct\nsubjects and objects. It is 16 bytes per predicate plus 59, 1,435 bytes\nfor WatDiv. Files that are invalid or made for another file are ignored.\n\n- Index generation, on disk and in memory, counts distinct objects per\n  predicate while sorting by object and predicate. Generating the WatDiv\n  108M index takes 13.2 s (base) vs 13.3 s (median of 6), and 44.2 vs\n  43.9 s with a 64M budget; in memory on 10.9M triples about 970 ms both.\n- fromFile writes <file>.counts with a generated index (writeCounts,\n  storeCounts) and reads it; fromUrl fetches <url>.counts in parallel\n  with the start of the file. Over HTTP, a valid counts file also makes\n  opening read the predicate section, so that countDistinctTerms can\n  answer the distinct subjects or objects of a predicate without round\n  trips. Ranks files written with a counts file prefetch that section.\n- CLI: index also writes the counts file, a new counts command writes it\n  from an existing index, info shows it, and --counts passes one.\n\nOver HTTP (50 ms, 100 Mbit/s), Comunica's 20 WatDiv 108M queries, each\non a new document, take 155.9/159.7 s instead of 172.2/173.1 s, with\n22.4k instead of 24.4k requests and 1.48 instead of 1.64 GB, S4 16.8\ninstead of 27.8 s. Without a counts file they take 174.8/175.3 s, of\nwhich 1.7 s is C3, which varies by 3 s between runs. Opening takes 293\nms in all three cases, with one request more for the counts file.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T08:19:55Z",
          "tree_id": "4f7e599d591b49f46258536b2d944839ba64c44f",
          "url": "https://github.com/rubensworks/hdt.js/commit/d39b553125f2d45d8c27ee5b168de5850c266935"
        },
        "date": 1798446208588,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 201314,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58565,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 204415,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60817,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 201341,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58587,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 204267,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60740,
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
          "id": "144e0a4f99b7fe2be85705bcd0f1afd2993157a6",
          "message": "Merge master into distinct-counts-file\n\nMaster now has #25 squashed and #22. The conflicts were all in files that\nthis branch had changed on top of #25's head, which master equals apart\nfrom #22's README changes, so they keep this branch's versions.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T13:07:47Z",
          "tree_id": "f48ec2df6c8ba087633e881663638d0debd7b0c7",
          "url": "https://github.com/rubensworks/hdt.js/commit/144e0a4f99b7fe2be85705bcd0f1afd2993157a6"
        },
        "date": 1798463489253,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 201314,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58565,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 204415,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60817,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 201341,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58587,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 204267,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60740,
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
          "id": "786d956c47c175be2fcf6958b130a75e6bb4f477",
          "message": "Address the review of the counts file docs\n\nApply the suggested wording in HdtDocument, the CLI and the README,\nand drop the measured query times from docs/counts.md.\n\nExplain in docs/counts.md why the file is named after the HDT file\nrather than the index: it counts the triples of the HDT file, its file\nsection identifies the HDT file, and every index of that file gives\nthe same counts.\n\nAdd a README section on counts files of files on other servers, like\nthe one for rank directories. Writing the counts file of WatDiv with\n10.9 million triples over HTTP read 42 of its 116 MB (the triples and\nthe predicate index) in 1.6 s, and gave the same bytes as the local\ncounts file.\n\nReword the --counts-output option of the index command, which read as\nif it only applied to URLs.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T14:23:18Z",
          "tree_id": "e6dfc464f0741a90a79416afe74eab98e5e3a842",
          "url": "https://github.com/rubensworks/hdt.js/commit/786d956c47c175be2fcf6958b130a75e6bb4f477"
        },
        "date": 1798468002958,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 201314,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58565,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 204415,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60817,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 201341,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58587,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 204267,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60740,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}