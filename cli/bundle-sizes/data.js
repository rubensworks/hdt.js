window.BENCHMARK_DATA = {
  "lastUpdate": 1797951351255,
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
          "id": "5c035a7bb2afc33512574369408358766e4f58cd",
          "message": "Add the hdt-js command line interface\n\nReading, writing and updating HDT files needed a script per task. The\nhdt-js bin now offers these as commands:\n\n- info, search, dump, index and ranks read HDT files, URLs of them, and\n  dataset directories. search takes N-Triples terms, ? and variables,\n  where repeated variables match equal terms, and counts exactly with\n  --count.\n- create writes HDT files from N-Triples, N-Quads, gzip, standard input\n  and HDT files, and cat merges HDT files with --delete and --insert.\n- dataset create, import, update, compact and clear manage HdtDataset\n  directories.\n\nN-Triples and N-Quads are parsed by hdt-js itself. Other formats use\nrdf-parse when it is installed next to hdt-js or in the current\ndirectory. It is no dependency or peer dependency, since it is 32 MB\nover 52 packages, and only a dev dependency for the tests.\n\nRead commands never write files, such as indexes, and outputs are\nwritten to a temporary file that is renamed, so failed inputs leave no\npartial files.\n\nOn WatDiv with 10.9M triples (1.5 GB of N-Triples):\n- create takes 50.2 s and 2.3 GB of memory, of which parsing is 7.3 s.\n- dump of the 78 MB HDT file takes 17.7 s and 244 MB, and gives the\n  same triples as the input.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T14:53:59Z",
          "tree_id": "7ae544683e8efcc83138195725488512abd7ba68",
          "url": "https://github.com/rubensworks/hdt.js/commit/5c035a7bb2afc33512574369408358766e4f58cd"
        },
        "date": 1797951350247,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}