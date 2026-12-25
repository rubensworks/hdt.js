window.BENCHMARK_DATA = {
  "lastUpdate": 1798213805471,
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
          "id": "be79c8028b0a509b5ef169776f7a1aadf5538c7d",
          "message": "Skip dictionary lookups of repeated subjects and predicates\n\nConsecutive triples often share their subject, and sometimes their\npredicate: in the first 2M lines, the subject changes in 38% of the\nlines of WatDiv 100 and in 9% of BSBM 10k, and the predicate in 58%\nand 88%. Their strings are fresh slices of the input, of which the Map\nlookups of DictionaryBuilder compute the hash every time, so\nDictionaryBuilder now remembers the last subject and predicate with\ntheir ids, and compares with them first.\n\nParsing the first 500 MB and adding the triples to the builders, 4\nruns:\n\n  WatDiv 100:  5670-5875 ms -> 4688-5621 ms\n  BSBM 10k:    2967-3122 ms -> 2717-2922 ms\n\nnode bin/hdt-js.js create, 3 runs interleaved with the previous commit:\n\n  WatDiv 100:  25.2-28.9 s -> 25.2-27.3 s\n  BSBM 10k:    12.3-12.9 s -> 11.7-12.7 s\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T18:24:52Z",
          "tree_id": "539f051f72dcd0c97a2e8feccdeff1e7282973f8",
          "url": "https://github.com/rubensworks/hdt.js/commit/be79c8028b0a509b5ef169776f7a1aadf5538c7d"
        },
        "date": 1797965516724,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 164659,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49028,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 168213,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50713,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 164686,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49038,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 168065,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50633,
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
          "id": "a4673d204a44e92dbf56ea87b87863caa55d1003",
          "message": "Merge remote-tracking branch 'origin/cli' into direct-ntriples\n\n# Conflicts:\n#\tlib/cli/write.ts",
          "timestamp": "2026-12-22T20:03:45Z",
          "tree_id": "de6a202d1bcf6b7d2335f50dbeb8658c3dd651ea",
          "url": "https://github.com/rubensworks/hdt.js/commit/a4673d204a44e92dbf56ea87b87863caa55d1003"
        },
        "date": 1797969918126,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 164659,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49028,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 168213,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50713,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 164686,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49038,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 168065,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50633,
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
          "id": "b4915c646549574d1c7b87be99f39840668ae52b",
          "message": "Merge cli into direct-ntriples\n\nThis brings in the descriptions of options where they are declared.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T19:26:05Z",
          "tree_id": "447a3643fe7514b9c1791582783c3f4c9a04dbf4",
          "url": "https://github.com/rubensworks/hdt.js/commit/b4915c646549574d1c7b87be99f39840668ae52b"
        },
        "date": 1798054045304,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 164659,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49028,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 168213,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50713,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 164686,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49038,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 168065,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50633,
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
          "id": "3ca724dd4bc08afaf1abe8a634b00e014c5fe1f0",
          "message": "Merge master into direct-ntriples\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T07:12:04Z",
          "tree_id": "5f8442d0bd19b99e28f6c54a16124259bcd779c2",
          "url": "https://github.com/rubensworks/hdt.js/commit/3ca724dd4bc08afaf1abe8a634b00e014c5fe1f0"
        },
        "date": 1798096411940,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 193636,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56298,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 196804,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58531,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 193663,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56320,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 196655,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58441,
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
          "id": "5bb51f535d8cbd171ad426cd5a222ab4a0daae49",
          "message": "Merge master into direct-ntriples\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T13:02:36Z",
          "tree_id": "20506812d56ca599b80cbc8be6483b1da030df16",
          "url": "https://github.com/rubensworks/hdt.js/commit/5bb51f535d8cbd171ad426cd5a222ab4a0daae49"
        },
        "date": 1798203853409,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194912,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56704,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198056,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56726,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197907,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58857,
            "unit": "bytes"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "74d3a99df820f6c6d50fbe1cb6aa1decb8657839",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-25T16:48:12+01:00",
          "tree_id": "b87a261d94cf681bb945acf665946f6da30f451d",
          "url": "https://github.com/rubensworks/hdt.js/commit/74d3a99df820f6c6d50fbe1cb6aa1decb8657839"
        },
        "date": 1798213804913,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194912,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56704,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198056,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56726,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197907,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58857,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}