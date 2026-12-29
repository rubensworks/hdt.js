window.BENCHMARK_DATA = {
  "lastUpdate": 1798575293699,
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
          "id": "2279856a72a0cadfb5e484a2381d27b440a7727c",
          "message": "Sort triples by subject, then the triples of each subject\n\nBuilding bitmap triples sorted all triples with three stable counting sorts,\nby object, predicate and subject, each scattering every triple to a random\nposition. Instead, put the triples in place by subject with one counting sort,\nwhich reads mostly in order as consecutive triples usually share a subject,\nand sort the few triples of each subject by predicate and object, packed into\none number when that is exact, and compared as pairs otherwise.\n\nThis also needs less memory, as the final ids of all triples are no longer\ncopied, and the lists of predicates and objects take 4 bytes per value.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T20:10:30Z",
          "tree_id": "043518d162a7d6bce772404c256bf6428d3adbc1",
          "url": "https://github.com/rubensworks/hdt.js/commit/2279856a72a0cadfb5e484a2381d27b440a7727c"
        },
        "date": 1798575293425,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1383.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1821.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 390.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 128.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 128.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.162,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.275,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.831,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.688,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.15,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 10.843,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 67.289,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.758,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2170.229,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.303,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.731,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.855,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.014,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 192.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 44.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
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
            "value": 349.8,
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
            "value": 983.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 6.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1810,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}