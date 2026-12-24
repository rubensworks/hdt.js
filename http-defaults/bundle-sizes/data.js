window.BENCHMARK_DATA = {
  "lastUpdate": 1798095056520,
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
          "id": "588091d556b4b81095d4e866312cb220e518ec1f",
          "message": "Make at most 64 concurrent requests to each file, joining reads that wait\n\nOver HTTP, every read started its own request right away. Queries that need\nthousands of pages thereby opened as many connections: one query of WatDiv\nwith 109 million triples started 4,224 requests at once, which exceeded the\nconnect timeout of 10 s of Node.js, and 20 such queries opened 3,352\nconnections, which servers may refuse or throttle. At most `maxRequests`\nrequests (64 by default) are now made at once to each file. Further reads\nwait, and waiting reads that are less than `readCost / maxRequests` bytes\napart (4 KiB by default) are joined into one request, starting with the\noldest one.\n\nMeasured over HTTP with 50 ms of latency, 100 Mbit/s, and 2 round trips to\nset up each connection, for single queries on new documents (20 WatDiv\nqueries and 11 BSBM queries):\n- WatDiv with 10.9 million triples: 19.4 s with and without the maximum, with\n  68 instead of 260 connections.\n- BSBM with 3.6 million triples: 13.8 s instead of 13.9 s, with 65 instead of\n  460 connections.\n- WatDiv with 109 million triples: 77.7 s instead of 76.6 s, with 139 instead\n  of 3,352 connections.\n\nA maximum of 16 takes 19.8, 13.9 and 83.7 s, and of 6 takes 22.3, 15.8 and\n110.8 s. Joining reads up to `readCost` apart instead read 13 to 45% more,\nand took 20.4, 17.1 and 101.6 s with a maximum of 64. Joining only adjacent\nreads is as fast with a maximum of 64, but slower with 6 (121.9 s on the\nlatter).\n\nBrowsers make at most 6 requests at once over HTTP/1.1, and queue the others\nwithout joining them. Through a client with 6 connections, `maxRequests: 6`\ntakes 23.3, 16.2 and 114.3 s instead of 24.6, 16.3 and 132.7 s, which the\nREADME recommends.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-21T10:53:52Z",
          "tree_id": "0fcebebb94ef0f898f41e402c3f515425fd9ce80",
          "url": "https://github.com/rubensworks/hdt.js/commit/588091d556b4b81095d4e866312cb220e518ec1f"
        },
        "date": 1797850639500,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 196401,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58681,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 199450,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60662,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 196428,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58691,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 199304,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60580,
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
          "id": "e86d078c9709df1abe0bf24e27945dd46e99dda4",
          "message": "Merge master into http-defaults\n\nThrough bgp-evaluation, which already has master. The README keeps the\nparagraph of this branch on maxRequests, followed by master's section\non generating rank directories locally. All 865 tests pass with full\ncoverage, as do the browser tests in Chromium.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:45:16Z",
          "tree_id": "29cc99cf3da407feeb144fa5b1676fc331d4b11a",
          "url": "https://github.com/rubensworks/hdt.js/commit/e86d078c9709df1abe0bf24e27945dd46e99dda4"
        },
        "date": 1797940027442,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 196151,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 58669,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 199208,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 60636,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 196178,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 58679,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 199062,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 60554,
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
          "id": "af15c0ecf596a80014ec84a273b09098bf89464d",
          "message": "Merge bgp-evaluation into http-defaults\n\nThis brings in master through the rest of the stack, without conflicts.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T04:10:51Z",
          "tree_id": "7c697d4e5955691989d59b77850ce42da98922a6",
          "url": "https://github.com/rubensworks/hdt.js/commit/af15c0ecf596a80014ec84a273b09098bf89464d"
        },
        "date": 1798085547063,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213074,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62365,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215880,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64805,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213101,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62386,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215733,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64718,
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
          "id": "e0ff5dc57c679dc8949b711542c1b5d3be83f93a",
          "message": "Merge bgp-evaluation into http-defaults\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T05:11:01Z",
          "tree_id": "681836a749e2cd8d49099d088e36e74f20970789",
          "url": "https://github.com/rubensworks/hdt.js/commit/e0ff5dc57c679dc8949b711542c1b5d3be83f93a"
        },
        "date": 1798089129575,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212640,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62248,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215397,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64652,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212667,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62270,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215250,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64566,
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
          "id": "9d0616c4dbf455283fee660778f7ac23cc8b3a1a",
          "message": "Merge bgp-evaluation into http-defaults\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T06:29:08Z",
          "tree_id": "681836a749e2cd8d49099d088e36e74f20970789",
          "url": "https://github.com/rubensworks/hdt.js/commit/9d0616c4dbf455283fee660778f7ac23cc8b3a1a"
        },
        "date": 1798093832293,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212640,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62248,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215397,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64652,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212667,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62270,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215250,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64566,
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
          "id": "82f6246179760ac75468baa30bf65a5462ff96fe",
          "message": "Move the BGP evaluation out of this pull request\n\nThe evaluation of basic graph patterns will be merged later, if at all,\nso this branch now only contains its own changes on master. These only\ndepend on http-promote, which is on master.\n\nThe README of master no longer explains how remote reads are combined,\nso maxRequests is only described with the options of fromUrl, along\nwith the advice for browsers over HTTP/1.1.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T06:49:35Z",
          "tree_id": "a603974f766c9ee31bf28a72aefbf66299270a55",
          "url": "https://github.com/rubensworks/hdt.js/commit/82f6246179760ac75468baa30bf65a5462ff96fe"
        },
        "date": 1798095055892,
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