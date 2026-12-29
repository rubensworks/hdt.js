window.BENCHMARK_DATA = {
  "lastUpdate": 1798550115514,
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
          "id": "b2bac24ce3c36eab4956b3b7b380e88c9ab537c0",
          "message": "Skip invalid index, ranks and counts files with a warning\n\nAn index or ranks file that could not be parsed failed opening the HDT\nfile, or the first query that needed it, although these files are\noptional: without an index, one is generated when needed, and without\nranks files, bitmaps are read when opening. Invalid counts files were\nalready skipped, but silently.\n\nSuch files are now not used, as if they did not exist, and the new\nonWarning option, which defaults to console.warn, is called with a\nmessage. fromFile and fromUrl prefix it with the location of the HDT\nfile, so that query engines such as Comunica can log it. This also\napplies to files that are given in the options.\n\nOnly errors of parsing are downgraded. Errors of reading an index or\nranks file, such as a failed HTTP request, are still thrown, since\ngenerating an index instead reads all triples, which is slow over HTTP.\nTo tell them apart, errors of parsing control information, bitmaps and\nsequences, and of the checks of the index, are now an HdtFormatError,\nwhich is exported. A counts file that can not be read is not used\neither, with a warning.\n\nIndexes of which the end of the last sequence was cut off were opened\nwithout error, after which the missing counts were read as zeros: with\n6 bytes cut off the index of edge.hdt, countQuads(?, p, ?) gave 0\ninstead of 4. Such indexes are now invalid. An index that only misses\nthe CRC at its end is still used, since that CRC is not checked.\n\nfromFile does not overwrite an invalid index that it found, so each\ndocument that needs the index then generates it, until the file is\ndeleted or written again, as the README now says.\n\nTested with tests of invalid, truncated and unreadable indexes, ranks\nfiles and counts files, locally and over HTTP, and with the command\nline interface, which prints the warnings on stderr.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T05:40:37Z",
          "tree_id": "e3f8c7ca3cc9254579493c279f8e298dd7711faf",
          "url": "https://github.com/rubensworks/hdt.js/commit/b2bac24ce3c36eab4956b3b7b380e88c9ab537c0"
        },
        "date": 1798523027236,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212501,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61272,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215316,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63501,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212528,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61294,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215173,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63444,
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
          "id": "c3a579cf2e61249d7800d673d227ce31b6eb4c0f",
          "message": "Throw for invalid side files unless onWarning is passed\n\nPrinting with console.warn by default writes to the console of every\napplication that uses hdt.js, which it can not turn off without passing\nonWarning. So without onWarning, an invalid index, ranks file or counts\nfile, or a counts file that can not be read, now throws, with a message\nthat says to pass onWarning to continue without it, and the error of\nparsing or reading as its cause. Invalid files throw HdtFormatError.\nfromFile and fromUrl prefix the message with the location of the HDT\nfile.\n\nCompared to master, this only changes counts files for callers that do\nnot pass onWarning: an invalid index already failed opening, and an\ninvalid ranks file already failed the first query that needs it, while\nan invalid or unreadable counts file was skipped silently.\n\nThe command line interface passes onWarning, and prints the messages as\nwarnings to standard error. create and cat open their HDT inputs\nwithout the index and counts file, as they only read triples, so these\nfiles no longer matter for them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T07:46:53Z",
          "tree_id": "01aedd1ca0256698c15ce7c231cf66f99a3097bf",
          "url": "https://github.com/rubensworks/hdt.js/commit/c3a579cf2e61249d7800d673d227ce31b6eb4c0f"
        },
        "date": 1798530584761,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212633,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61344,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215437,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212660,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61366,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215291,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63520,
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
          "id": "8a82cb0a0b32038af4527d7cd518bef9b86340f9",
          "message": "Shorten the docs of onWarning, as suggested in review\n\nRemoves the README paragraph on invalid side files and a leftover code\ncomment, shortens the onWarning row of the options table, and says\n\"invalid\" instead of \"not used\" in the CLI option docs.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T13:12:50Z",
          "tree_id": "4fd0a6adae36422b797466ffadfdfdc4bb751f6a",
          "url": "https://github.com/rubensworks/hdt.js/commit/8a82cb0a0b32038af4527d7cd518bef9b86340f9"
        },
        "date": 1798550115232,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212633,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61344,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215437,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212660,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61366,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215291,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63520,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}