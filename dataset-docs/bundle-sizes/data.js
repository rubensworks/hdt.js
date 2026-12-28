window.BENCHMARK_DATA = {
  "lastUpdate": 1798437261253,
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
          "id": "09f2a4dffc9521367f99560194eb56592517943f",
          "message": "Document how updatable datasets work\n\nThe README explains how to use HdtDataset, but not how it works or which\nguarantees it gives, such as what readers see while others commit, what\nhappens when two writers update at the same time, and when files are\nremoved. docs/datasets.md describes this: the files of a dataset and the\ndeletion file format, reading and refreshing, the steps of an update,\ncommits, isolation levels and conflicts, locks, the merge policy, merges\nin the background, garbage collection, and limitations.\n\nIt uses standard terms where they apply (merge-on-read with position\ndeletes, MVCC snapshots, optimistic concurrency control, write skew), so\nthat readers can compare it with other systems.\n\nIt describes the behaviour after the dataset lock fix (LOCK directory)\nand snapshot isolation conflict detection (UpdateConflictError), so it\nshould be merged after both.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T05:51:09Z",
          "tree_id": "2f9b1e781b6be3e53a25d1384eda2b14f476a97b",
          "url": "https://github.com/rubensworks/hdt.js/commit/09f2a4dffc9521367f99560194eb56592517943f"
        },
        "date": 1798437260287,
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
      }
    ]
  }
}