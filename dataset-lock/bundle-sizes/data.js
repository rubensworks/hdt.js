window.BENCHMARK_DATA = {
  "lastUpdate": 1798699106326,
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
          "id": "2a57132743eeed7689ba12c3b6b80bc62f2cecdf",
          "message": "Take over and release only the dataset lock that was found abandoned or held\n\nSerializable updates of several processes could be lost. A writer that\nwaited for the lock read its holder, and if that process had exited by\nthe time it checked, removed the lock. If the holder had released the\nlock and another writer had acquired it in between, the lock of that\nother writer was removed, so that two writers held it. Releasing also\nremoved the lock whoever held it, so that this went on for several\nupdates. Their commits then conflicted, and were retried with the quads\nthat were read before, so that increments were lost. The test of\nserializable counters failed this way once on CI, at 14 instead of 20.\n\nThe lock is now a directory with one file of its holder, of which the\nname is random. It is created with its file, by renaming a temporary\ndirectory, so that it never exists without one. A writer that finds a\nholder abandoned only removes the file of that holder, and the\ndirectory only if it is then empty, so that a lock that another writer\nacquired since is kept. Releasing likewise only removes the file of the\nwriter. A directory without holder file, which a writer that stops\nwhile releasing leaves, is replaced or removed. Lock files of earlier\nversions are still waited for, and taken over if abandoned.\n\nWith reads of locks delayed by up to 200 ms, which makes the window\nwider, the counter test of 4 processes of 5 increments each ended at 20\nin 5 of 18 runs on master, and in 18 of 18 runs with this change, and\nin 24 of 24 runs with the final version of it. That variant is added to\nthe tests. Without delays, a serializable update of one quad takes\nabout 0.1 ms more, at about 5 ms, in alternating runs of 300 updates.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-27T08:44:24Z",
          "tree_id": "7a335f864dc927a4c0e720809cf4c5ecd7018d81",
          "url": "https://github.com/rubensworks/hdt.js/commit/2a57132743eeed7689ba12c3b6b80bc62f2cecdf"
        },
        "date": 1798361238850,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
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
          "id": "dcbd04191869d43005c5159a6bf0d45df87e161c",
          "message": "Merge master into dataset-lock\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T06:35:15Z",
          "tree_id": "087ff55e6591c6bdfd73a91788f6758ae8aef111",
          "url": "https://github.com/rubensworks/hdt.js/commit/dcbd04191869d43005c5159a6bf0d45df87e161c"
        },
        "date": 1798699106053,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212808,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61385,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215642,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63593,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212835,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215496,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63540,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}