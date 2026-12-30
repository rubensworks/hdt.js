window.BENCHMARK_DATA = {
  "lastUpdate": 1798638931863,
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
          "id": "2279856a72a0cadfb5e484a2381d27b440a7727c",
          "message": "Sort triples by subject, then the triples of each subject\n\nBuilding bitmap triples sorted all triples with three stable counting sorts,\nby object, predicate and subject, each scattering every triple to a random\nposition. Instead, put the triples in place by subject with one counting sort,\nwhich reads mostly in order as consecutive triples usually share a subject,\nand sort the few triples of each subject by predicate and object, packed into\none number when that is exact, and compared as pairs otherwise.\n\nThis also needs less memory, as the final ids of all triples are no longer\ncopied, and the lists of predicates and objects take 4 bytes per value.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T20:10:30Z",
          "tree_id": "043518d162a7d6bce772404c256bf6428d3adbc1",
          "url": "https://github.com/rubensworks/hdt.js/commit/2279856a72a0cadfb5e484a2381d27b440a7727c"
        },
        "date": 1798575291845,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213513,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61616,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216329,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63849,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213540,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61637,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216183,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63798,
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
          "id": "c9d822018718e4bef7096cac71f2f4171f1ad8d2",
          "message": "Merge master into faster-triple-sort\n\nResolves the conflict with #35 in TriplesBuilder: the writer of bitmap\ntriples now gives objects the bits of the largest object id, and the\ncomparison with hdt-cpp files allows for that, as on master.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:51:44Z",
          "tree_id": "ea0d96c639aabe32e32d58a4ef96939c2073bd39",
          "url": "https://github.com/rubensworks/hdt.js/commit/c9d822018718e4bef7096cac71f2f4171f1ad8d2"
        },
        "date": 1798638931310,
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