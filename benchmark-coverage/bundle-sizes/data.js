window.BENCHMARK_DATA = {
  "lastUpdate": 1798203583538,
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
          "id": "5832bac0823bd7bdd069e4fa9b186c6fb1fdbb05",
          "message": "Benchmark bindings, counts, reads over HTTP, and hdt-js create\n\nThe benchmarks of pull requests only timed writing, merging, indexing,\nopening, quad lookups and dataset updates of a local file, so they could\nnot show changes to the code that most recent pull requests changed:\nbindings, counts, remote reads and the command line interface.\n\nThis adds:\n- bindings of SP?, ?PO in subject order, ?P? with an unused subject, and\n  ?P? and ??? from offsets, through matchBindings as Comunica calls it;\n- counts of S?O, ?PO and ??O, and distinct subjects and objects of each\n  predicate on a newly opened document;\n- 60 cold patterns over HTTP, each counted and then matched, through a\n  fetch function that serves the files from memory 10 ms after each\n  request, with the default options and with 16 times smaller pages;\n- hdt-js create from the N-Triples of the dataset.\n\nRequests and bytes over HTTP are counted as well. They were identical in\nevery run, at 1, 3, 10 and 20 ms per request and with all cores busy, so\nthe comment flags any change of them, and timings only beyond 20%. The\ncomment now lists flagged rows first and all rows in a collapsed table.\n\nWith this script on the last 12 commits of master, two runs each, the\ncounts changed for #9 (requests over HTTP 107 to 99, and 274 to 214 with\nsmall pages) and #10 (99 to 51, and 214 to 129), and for no other commit,\nincluding two commits that only changed CI. Of timings, #3 showed its\ndistinct counts (537 to 120 ms) and #10 its time over HTTP (807 to 358\nms). Smaller changes were within the noise of the machine, on which two\nruns of a build differed by up to 40% for microsecond benchmarks.\n\nA measurement takes 33 s instead of 20 s on that machine.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T15:59:49Z",
          "tree_id": "976135777a4687fa3d911aecdad3807de5692688",
          "url": "https://github.com/rubensworks/hdt.js/commit/5832bac0823bd7bdd069e4fa9b186c6fb1fdbb05"
        },
        "date": 1798128105689,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194067,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56458,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 197233,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58691,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194094,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56480,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197084,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58603,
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
          "id": "32f79050bfdf6738067921f28567876e36d6a7c3",
          "message": "Drop the explanation of runs and noise from the benchmark comment\n\nThe paragraph that named both commits and explained the noise of CI\nmachines made the comment verbose. Without it, the comparison no longer\nneeds the commits, so neither the script nor the workflow passes them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T12:58:03Z",
          "tree_id": "aea15e43d0f276782278790afce115041c9d3204",
          "url": "https://github.com/rubensworks/hdt.js/commit/32f79050bfdf6738067921f28567876e36d6a7c3"
        },
        "date": 1798203583212,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194067,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56458,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 197233,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58691,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194094,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56480,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197084,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58603,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}