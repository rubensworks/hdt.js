window.BENCHMARK_DATA = {
  "lastUpdate": 1797318414926,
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
          "id": "3b765ade03706e0c7450d387407d96aafeae05e7",
          "message": "Count the triples of a subject and object exactly\n\nCounts of a subject and object with any predicate were the number of\nall triples of the subject, marked as not exact, as in hdt-cpp.\nComunica treats the counts of RDF/JS sources as exact, and answers\nCOUNT(*) with them: SELECT (COUNT(*) AS ?c) { <User0> ?p <User10589> }\nover WatDiv 100 gave 254 instead of 1.\n\nThe object occurs at most once in the object list of each predicate of\nthe subject, so a binary search per predicate counts it exactly, as the\nsearch of these patterns already does. Over 2000 such patterns of\nrandom triples of WatDiv 100, a count takes 5.3 us instead of 3.2 us,\nincluding the lookup of the ids of the terms, and gives the number of\nmatches for all 200 that were checked, where the upper bound averaged\n117 for an average of 1 match.\n\nThe differential test now expects exact counts for these patterns,\nunlike those of hdt-cpp.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-15T06:54:59Z",
          "tree_id": "e15eadd3982ffce660d5304ed6f3fe3830384373",
          "url": "https://github.com/rubensworks/hdt.js/commit/3b765ade03706e0c7450d387407d96aafeae05e7"
        },
        "date": 1797317797688,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1602.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1955.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 414.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 133.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.022,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.008,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.424,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 49.448,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.205,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.7,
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
          "id": "13762e4731f9dc39c7422616cbee00ff4985e40f",
          "message": "Expect exact subject-object counts in browser tests too\n\nThe browser tests compare counts with those of hdt-cpp as well, both of\nids and of terms, so they failed on the exact counts of a subject and\nobject, like the differential test before.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-15T07:05:24Z",
          "tree_id": "84884aa5128540be32420fc0cea23c563248fc5f",
          "url": "https://github.com/rubensworks/hdt.js/commit/13762e4731f9dc39c7422616cbee00ff4985e40f"
        },
        "date": 1797318414531,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1217.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1431,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 302.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 104.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 155.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.155,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.624,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.194,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.838,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.878,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}