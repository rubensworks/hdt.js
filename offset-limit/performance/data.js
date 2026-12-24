window.BENCHMARK_DATA = {
  "lastUpdate": 1798083272947,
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
          "id": "f36a3f0908f20949b6383dc29cf11a221131421e",
          "message": "Accept offsets and limits in matchBindings\n\nComunica can now pass the OFFSET and LIMIT of a query of a single\npattern to RDF/JS sources that declare the offsetLimit feature.\nDocuments skip to the offset in their indexes, as searchTriples already\ndoes, instead of producing every skipped binding.\n\nThrough Comunica on WatDiv 100 (11M triples), median of 31 runs:\n- SELECT * { ?s ?p ?o } OFFSET 5000000 LIMIT 10: 7113 ms -> 2.0 ms\n- ?s friendOf ?o OFFSET 1000000 LIMIT 10: 1153 ms -> 4.2 ms\n- ?s a Role0 OFFSET 20000 LIMIT 10: 18 ms -> 1.1 ms\n- SELECT * { ?s ?p ?o } LIMIT 10: 1.3-1.5 ms -> 1.1 ms\n\nPaging through seven patterns, including a projection and ?x friendOf ?x,\nin pages of 7919 gives every binding exactly once.\n\nSliced bindings come in the order of the triple indexes, not in the\norder of orderedBindings, so the ordered and known-bindings paths are\nskipped for them. Patterns with only a predicate still skip per subject,\nand repeated variables and deletions count through the skipped triples.\nA union of several documents does not declare the feature, because it\nwould have to count its offset over all of them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-15T06:03:05Z",
          "tree_id": "9a0f2ae52d5111b74db138545a1542d01dafa011",
          "url": "https://github.com/rubensworks/hdt.js/commit/f36a3f0908f20949b6383dc29cf11a221131421e"
        },
        "date": 1797314675790,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1643.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2047.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 420.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 161.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.934,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.258,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 58.412,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 50.99,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 25.264,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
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
          "id": "ba200539d03e5032659e3621435d7a44b823a3cd",
          "message": "Test sliced bindings of datasets that are stale\n\nThe branch of datasets that predicts no order for sliced bindings was\nonly covered when a test happened to find its dataset stale, which\ndepends on the timing of directory changes. CI did not, and failed on\nbranch coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-15T06:30:00Z",
          "tree_id": "60236ee0f63e9e2f91bb11a953c119ef3315192d",
          "url": "https://github.com/rubensworks/hdt.js/commit/ba200539d03e5032659e3621435d7a44b823a3cd"
        },
        "date": 1797316286952,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1497.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1789.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 379.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 113.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 158.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.445,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.568,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.627,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.903,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.186,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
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
          "id": "3083c5504c38daf7c336e72a84a3f8abb6f9cebd",
          "message": "Merge master into offset-limit\n\nThrough direct-lookups, which already has master. Master also accepts\nan offset and limit in HdtDocument.matchBindings, through IMatchOptions.\nSince IMatchBindingsOptions now has them as well, HdtDocument takes\nonly IMatchBindingsOptions, the synchronous getBindings skips the known\nbindings when sliced, and matchBindings only orders bindings without an\noffset or limit, as both sides did. The union passes only the unused\nvariables to its documents when it slices their bindings itself.\n\nThe README paragraph on offsets and limits moved to the section on\nquerying with SPARQL, since the paragraph on term orders that it\nfollowed was removed on master. All 891 tests pass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:24:07Z",
          "tree_id": "b6db3fcc57e8645371894be4bfcfbecc7f8e201c",
          "url": "https://github.com/rubensworks/hdt.js/commit/3083c5504c38daf7c336e72a84a3f8abb6f9cebd"
        },
        "date": 1797938759998,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1698.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2054.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 410.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 128.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 174.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.033,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.966,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 57.588,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 49.933,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.676,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 6.3,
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
          "id": "589daedf33218cac8f123dbb74dbf9684f719ece",
          "message": "Merge master into offset-limit\n\nVia direct-lookups, which has master merged in. No conflicts. tsc, lint, and all tests pass, at 100% coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T12:31:40Z",
          "tree_id": "319db5b1281e79d38a4499c16b8acbc097e3c842",
          "url": "https://github.com/rubensworks/hdt.js/commit/589daedf33218cac8f123dbb74dbf9684f719ece"
        },
        "date": 1798029377875,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1207.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1366.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 277.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 83.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 137.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.671,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.551,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.591,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.578,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.459,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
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
          "id": "ea5b0928a3b2d294758a9842010b71517d9dfb2d",
          "message": "Merge master into offset-limit\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T03:23:48Z",
          "tree_id": "375b0cacdef2bd59e57846e4e65f9067507cc47b",
          "url": "https://github.com/rubensworks/hdt.js/commit/ea5b0928a3b2d294758a9842010b71517d9dfb2d"
        },
        "date": 1798082692499,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1127,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1231.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 204.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 66.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.323,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.902,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 31.986,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 28.138,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.391,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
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
          "id": "8ef2957011aeb470dd78771cfc50069baa4f7a6e",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-24T04:32:52+01:00",
          "tree_id": "b13f3a426d5816072a289fbb088273a99d0f41d1",
          "url": "https://github.com/rubensworks/hdt.js/commit/8ef2957011aeb470dd78771cfc50069baa4f7a6e"
        },
        "date": 1798083272465,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1454.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1818.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 389.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 116.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 166,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.005,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.493,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.284,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.268,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.699,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}