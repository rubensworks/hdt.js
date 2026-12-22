window.BENCHMARK_DATA = {
  "lastUpdate": 1797925853429,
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
          "id": "ffa3cc439adf360430da0d4e41c50a34cfea02f3",
          "message": "Close the rank files of documents, and of documents that fail to open\n\nThe Node.js 26 tests crashed in CI with \"A FileHandle object was closed\nduring garbage collection\", which Node.js 26 made an error: twice for\nthe branch of the rename and once for bgp-evaluation, while master\npassed with the same commit. Each time, the handle was of the first\nsegment of a dataset, which a test of HdtDatasetSource opened with\nasynchronous reads and never closed.\n\nFiles that are not closed are closed by a FinalizationRegistry of\nByteSourceFile. Jest loads modules once per test file, so once a test\nfile is done, its registry can be garbage collected along with the\nhandles it holds, which Node.js then closes itself, failing whichever\ntest file runs next in the same worker. Besides tests that did not close\ntheir documents, there were two causes in the library:\n\n- close did not close the sources of rank directories.\n- fromFile did not close the files it opened if opening failed, such as\n  for a corrupt rank directory.\n\nNow close closes them, fromFile closes its files when it fails, and the\ntests of HdtDatasetSource and of paged documents close what they open.\nListing the open files of the process after each test file shows that\nthose tests no longer leave any open. Other tests still leave\nsynchronous descriptors open, which Node.js does not close itself.\n\nThis is commit 8175c74 of the bgp-evaluation branch, without a test of\nranks files over HTTP that only exists there.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:39:12Z",
          "tree_id": "193b701fa1b7208b32d67889ac09df3d79cb0a48",
          "url": "https://github.com/rubensworks/hdt.js/commit/ffa3cc439adf360430da0d4e41c50a34cfea02f3"
        },
        "date": 1797925852971,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1274.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1494.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 300.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.598,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.205,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.208,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.807,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.625,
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