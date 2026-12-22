window.BENCHMARK_DATA = {
  "lastUpdate": 1797923959266,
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
      }
    ]
  }
}