window.BENCHMARK_DATA = {
  "lastUpdate": 1798089567994,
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
          "id": "adf24e067cd230db3a875211568fa6afa17d5302",
          "message": "Write outputs that are not regular files without replacing them\n\nOutputs of create, cat, index and ranks were written to a temporary\nfile that was then renamed over the given path. That replaced whatever\nwas there: as root, -o /dev/null turned /dev/null into a regular file,\nother users got EACCES because the temporary file can't be created in\n/dev, a named pipe was replaced by a file, and a symbolic link by a copy.\n\nOutputs now resolve symbolic links, so their targets are written. Regular\nfiles and new files are still written via a temporary file. Other\nexisting files, such as devices and named pipes, are written directly,\nand an index, which is written at positions, goes via a temporary file\nin the temporary directory. --index and --ranks are rejected for such\noutputs, as for standard output, since they are generated by reading\nthe written file back.\n\nChecked as root on a device node created with mknod c 1 3: before, it\nbecame a regular file of 5878 bytes; now it stays a character device,\nfor create, index and ranks.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T20:00:33Z",
          "tree_id": "0714d1075a7e91dd6a48c256b9055457528368b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/adf24e067cd230db3a875211568fa6afa17d5302"
        },
        "date": 1797969743879,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1610.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1995.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 421.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 139.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 178.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.123,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.41,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.884,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.872,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.379,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.6,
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
          "id": "f9ed9908ff61cfbcf1dcd467092492f09ceb5c62",
          "message": "Describe options where they are declared\n\nEach command declared its options for the parser, and separately the\nlines of its help, so that an option could be renamed or added without\nits help. Options now have their description and the name of their value,\nfrom which the help is generated. The help of all commands is unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T19:21:16Z",
          "tree_id": "dbe32c8950c4fd68483155daecfd9a580987634a",
          "url": "https://github.com/rubensworks/hdt.js/commit/f9ed9908ff61cfbcf1dcd467092492f09ceb5c62"
        },
        "date": 1798053938223,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1026.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1153.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 205.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 64.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 102.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.118,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.103,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.013,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.184,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.874,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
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
          "id": "d47c208a5cf2a57cb58726b90517848703ca1f47",
          "message": "Show the help of a command that gets no arguments\n\nAs requested in review: `hdt-js create` now prints the help of create,\ninstead of only the error that its arguments are missing. Every command\nneeds at least one argument, so this applies to all of them. As with\n`hdt-js` without a command, the help goes to standard error with exit\ncode 2. `hdt-js dataset` without a dataset command prints the list of\ncommands in the same way.\n\nAlso renames the README heading of the index and ranks commands, as\nsuggested in review.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T05:18:02Z",
          "tree_id": "b55002f30366c18a04d7daf25f01cfbe50f6b4ff",
          "url": "https://github.com/rubensworks/hdt.js/commit/d47c208a5cf2a57cb58726b90517848703ca1f47"
        },
        "date": 1798089567468,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1441.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1595.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 343.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 95.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 146.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.836,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.322,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 47.81,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 42.652,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.478,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}