window.BENCHMARK_DATA = {
  "lastUpdate": 1797951353607,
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
          "id": "5c035a7bb2afc33512574369408358766e4f58cd",
          "message": "Add the hdt-js command line interface\n\nReading, writing and updating HDT files needed a script per task. The\nhdt-js bin now offers these as commands:\n\n- info, search, dump, index and ranks read HDT files, URLs of them, and\n  dataset directories. search takes N-Triples terms, ? and variables,\n  where repeated variables match equal terms, and counts exactly with\n  --count.\n- create writes HDT files from N-Triples, N-Quads, gzip, standard input\n  and HDT files, and cat merges HDT files with --delete and --insert.\n- dataset create, import, update, compact and clear manage HdtDataset\n  directories.\n\nN-Triples and N-Quads are parsed by hdt-js itself. Other formats use\nrdf-parse when it is installed next to hdt-js or in the current\ndirectory. It is no dependency or peer dependency, since it is 32 MB\nover 52 packages, and only a dev dependency for the tests.\n\nRead commands never write files, such as indexes, and outputs are\nwritten to a temporary file that is renamed, so failed inputs leave no\npartial files.\n\nOn WatDiv with 10.9M triples (1.5 GB of N-Triples):\n- create takes 50.2 s and 2.3 GB of memory, of which parsing is 7.3 s.\n- dump of the 78 MB HDT file takes 17.7 s and 244 MB, and gives the\n  same triples as the input.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T14:53:59Z",
          "tree_id": "7ae544683e8efcc83138195725488512abd7ba68",
          "url": "https://github.com/rubensworks/hdt.js/commit/5c035a7bb2afc33512574369408358766e4f58cd"
        },
        "date": 1797951353160,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1553.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1932.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 413.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 129.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 173.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.461,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.703,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 52.138,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.239,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.304,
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