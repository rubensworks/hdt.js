window.BENCHMARK_DATA = {
  "lastUpdate": 1797924109392,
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
          "id": "cb8a797ed55913d74f18a7fc489121537d12334f",
          "message": "Explain how to generate rank directories locally for remote files\n\nThe README said rank directories of files on servers that you can not\nwrite to can be generated and used locally, but not how, and a sentence\nwas cut in two.\n\nIt now shows opening the document over HTTP once, writing serializeRanks\nand serializeIndexRanks to local files, and passing those as the ranks\nand indexRanks options later. This was checked against a local range\nserver with WatDiv (10.9 million triples), with a residentSize of 64 KiB\nso that bitmaps are paged: opening read 1.89 MB in 13 requests without\nranks, and 236 KB in 11 requests with the local rank directories, with\nthe same results for a predicate pattern and an object pattern that uses\nthe index.\n\nIt also says that rank directories of a changed file are ignored, since\ntheir bits and CRC no longer match, so its bitmaps are read again.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:17:44Z",
          "tree_id": "9535ee142b9686465d1245a10e2353a8fdd29711",
          "url": "https://github.com/rubensworks/hdt.js/commit/cb8a797ed55913d74f18a7fc489121537d12334f"
        },
        "date": 1797923958854,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1144.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1318.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 265.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 87.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.016,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.156,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 35.329,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 30.519,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.923,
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
          "id": "713314e2e0572d86a35509d19f2f847f95b051c4",
          "message": "Test estimated cardinalities without an index\n\nThese tests come from the pull request that added countQuadsCardinality\nnext to countTriples, which the rename makes redundant: counts of\npatterns with repeated variables, of named graphs, and of patterns that\nneed an index in a document that has none, which are estimates of all\ntriples. The README now also says that estimates are upper bounds, which\nholds for each of these cases.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:20:04Z",
          "tree_id": "0a0f76ea46a3a0b7ebc45f00e35ff3dce46b0c27",
          "url": "https://github.com/rubensworks/hdt.js/commit/713314e2e0572d86a35509d19f2f847f95b051c4"
        },
        "date": 1797924108550,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1613.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1985.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 423.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 122.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 163.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.22,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.542,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 56.036,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 50.285,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 26.478,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}