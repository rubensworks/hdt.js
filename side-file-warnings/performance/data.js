window.BENCHMARK_DATA = {
  "lastUpdate": 1798523030035,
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
          "id": "b2bac24ce3c36eab4956b3b7b380e88c9ab537c0",
          "message": "Skip invalid index, ranks and counts files with a warning\n\nAn index or ranks file that could not be parsed failed opening the HDT\nfile, or the first query that needed it, although these files are\noptional: without an index, one is generated when needed, and without\nranks files, bitmaps are read when opening. Invalid counts files were\nalready skipped, but silently.\n\nSuch files are now not used, as if they did not exist, and the new\nonWarning option, which defaults to console.warn, is called with a\nmessage. fromFile and fromUrl prefix it with the location of the HDT\nfile, so that query engines such as Comunica can log it. This also\napplies to files that are given in the options.\n\nOnly errors of parsing are downgraded. Errors of reading an index or\nranks file, such as a failed HTTP request, are still thrown, since\ngenerating an index instead reads all triples, which is slow over HTTP.\nTo tell them apart, errors of parsing control information, bitmaps and\nsequences, and of the checks of the index, are now an HdtFormatError,\nwhich is exported. A counts file that can not be read is not used\neither, with a warning.\n\nIndexes of which the end of the last sequence was cut off were opened\nwithout error, after which the missing counts were read as zeros: with\n6 bytes cut off the index of edge.hdt, countQuads(?, p, ?) gave 0\ninstead of 4. Such indexes are now invalid. An index that only misses\nthe CRC at its end is still used, since that CRC is not checked.\n\nfromFile does not overwrite an invalid index that it found, so each\ndocument that needs the index then generates it, until the file is\ndeleted or written again, as the README now says.\n\nTested with tests of invalid, truncated and unreadable indexes, ranks\nfiles and counts files, locally and over HTTP, and with the command\nline interface, which prints the warnings on stderr.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T05:40:37Z",
          "tree_id": "e3f8c7ca3cc9254579493c279f8e298dd7711faf",
          "url": "https://github.com/rubensworks/hdt.js/commit/b2bac24ce3c36eab4956b3b7b380e88c9ab537c0"
        },
        "date": 1798523029466,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 912.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1134.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 273.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 94.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.555,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.992,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.248,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.716,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.116,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.553,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 65.747,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.264,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1574.127,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.986,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.592,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.089,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.316,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 140.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 33.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 335.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 977.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1229.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}