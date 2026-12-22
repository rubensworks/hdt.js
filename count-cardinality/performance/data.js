window.BENCHMARK_DATA = {
  "lastUpdate": 1797939081258,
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
          "id": "516ceaa7192a3f2e90ff0213538c7f286f446188",
          "message": "Tell Comunica whether counts are exact\n\nComunica takes the counts of countQuads to be exact and answers COUNT(*)\nwith them, but some counts are upper bounds: those of repeated variables,\nand those of patterns with a variable subject in documents without an\nindex. COUNT(*) of ?s <p0> ?o over the synthetic test document without\nan index gave 3518, the number of all triples, instead of 505.\n\nDocuments, unions and datasets now implement countQuadsCardinality,\nwhich comunica/comunica#2136 uses instead of countQuads. Its type is\nestimate for upper bounds, so that Comunica counts the bindings instead.\nExact counts are still answered without producing the bindings:\nCOUNT(*) of ?s friendOf ?o over WatDiv 100 still takes about 2 ms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-15T07:02:25Z",
          "tree_id": "1852f3e7ebd8dd12eb68f5711959f4d6f35ccb84",
          "url": "https://github.com/rubensworks/hdt.js/commit/516ceaa7192a3f2e90ff0213538c7f286f446188"
        },
        "date": 1797318333508,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1263.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1543.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 312.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 95,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 156,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.539,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.389,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 43.031,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.913,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.17,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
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
          "id": "fcd081fd56018715a7e5de25d538fe89c37d4fa4",
          "message": "Merge master into count-cardinality\n\nMaster already has countQuadsCardinality in documents, unions and\ndataset sources, with null terms as well, and the tests of this\nbranch, so its versions are taken. What remains of this branch is a\ntest that unions estimate the counts of patterns with repeated\nvariables, and the README remark on how Comunica uses exact counts,\nwithout the sentence that master's section on counting already says.\nAll 782 tests pass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:29:32Z",
          "tree_id": "5a3a9dfdc1fe685a05b360a39442ab0d33dea8ea",
          "url": "https://github.com/rubensworks/hdt.js/commit/fcd081fd56018715a7e5de25d538fe89c37d4fa4"
        },
        "date": 1797939080606,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1670.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1895.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 419.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 137.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 171.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.488,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.866,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 52.7,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 47.492,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.281,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}