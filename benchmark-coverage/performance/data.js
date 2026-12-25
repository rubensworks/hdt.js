window.BENCHMARK_DATA = {
  "lastUpdate": 1798203585199,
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
          "id": "5832bac0823bd7bdd069e4fa9b186c6fb1fdbb05",
          "message": "Benchmark bindings, counts, reads over HTTP, and hdt-js create\n\nThe benchmarks of pull requests only timed writing, merging, indexing,\nopening, quad lookups and dataset updates of a local file, so they could\nnot show changes to the code that most recent pull requests changed:\nbindings, counts, remote reads and the command line interface.\n\nThis adds:\n- bindings of SP?, ?PO in subject order, ?P? with an unused subject, and\n  ?P? and ??? from offsets, through matchBindings as Comunica calls it;\n- counts of S?O, ?PO and ??O, and distinct subjects and objects of each\n  predicate on a newly opened document;\n- 60 cold patterns over HTTP, each counted and then matched, through a\n  fetch function that serves the files from memory 10 ms after each\n  request, with the default options and with 16 times smaller pages;\n- hdt-js create from the N-Triples of the dataset.\n\nRequests and bytes over HTTP are counted as well. They were identical in\nevery run, at 1, 3, 10 and 20 ms per request and with all cores busy, so\nthe comment flags any change of them, and timings only beyond 20%. The\ncomment now lists flagged rows first and all rows in a collapsed table.\n\nWith this script on the last 12 commits of master, two runs each, the\ncounts changed for #9 (requests over HTTP 107 to 99, and 274 to 214 with\nsmall pages) and #10 (99 to 51, and 214 to 129), and for no other commit,\nincluding two commits that only changed CI. Of timings, #3 showed its\ndistinct counts (537 to 120 ms) and #10 its time over HTTP (807 to 358\nms). Smaller changes were within the noise of the machine, on which two\nruns of a build differed by up to 40% for microsecond benchmarks.\n\nA measurement takes 33 s instead of 20 s on that machine.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T15:59:49Z",
          "tree_id": "976135777a4687fa3d911aecdad3807de5692688",
          "url": "https://github.com/rubensworks/hdt.js/commit/5832bac0823bd7bdd069e4fa9b186c6fb1fdbb05"
        },
        "date": 1798128107728,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1127.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1313.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 78.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 130,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.384,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.572,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.932,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.341,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.105,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.382,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 61.631,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 29.06,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1579.009,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.618,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.642,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.211,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.286,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 112.9,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 334.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 972.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 2116.5,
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
          "id": "32f79050bfdf6738067921f28567876e36d6a7c3",
          "message": "Drop the explanation of runs and noise from the benchmark comment\n\nThe paragraph that named both commits and explained the noise of CI\nmachines made the comment verbose. Without it, the comparison no longer\nneeds the commits, so neither the script nor the workflow passes them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T12:58:03Z",
          "tree_id": "aea15e43d0f276782278790afce115041c9d3204",
          "url": "https://github.com/rubensworks/hdt.js/commit/32f79050bfdf6738067921f28567876e36d6a7c3"
        },
        "date": 1798203584897,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1252.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1379.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 282.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 128.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.456,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.568,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.295,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.807,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.688,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.734,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.556,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 32.628,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1608.781,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.133,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.961,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.651,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.652,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 129.7,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 330.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 966.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 2444.4,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}