window.BENCHMARK_DATA = {
  "lastUpdate": 1798437263113,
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
          "id": "09f2a4dffc9521367f99560194eb56592517943f",
          "message": "Document how updatable datasets work\n\nThe README explains how to use HdtDataset, but not how it works or which\nguarantees it gives, such as what readers see while others commit, what\nhappens when two writers update at the same time, and when files are\nremoved. docs/datasets.md describes this: the files of a dataset and the\ndeletion file format, reading and refreshing, the steps of an update,\ncommits, isolation levels and conflicts, locks, the merge policy, merges\nin the background, garbage collection, and limitations.\n\nIt uses standard terms where they apply (merge-on-read with position\ndeletes, MVCC snapshots, optimistic concurrency control, write skew), so\nthat readers can compare it with other systems.\n\nIt describes the behaviour after the dataset lock fix (LOCK directory)\nand snapshot isolation conflict detection (UpdateConflictError), so it\nshould be merged after both.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-28T05:51:09Z",
          "tree_id": "2f9b1e781b6be3e53a25d1384eda2b14f476a97b",
          "url": "https://github.com/rubensworks/hdt.js/commit/09f2a4dffc9521367f99560194eb56592517943f"
        },
        "date": 1798437262755,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 965.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1201.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 84.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 100.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.244,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.052,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.157,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.076,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.187,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.216,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.173,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.616,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1589.355,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.457,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.082,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.775,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.648,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 129,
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
            "value": 329.9,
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
            "value": 965,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1369.2,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}