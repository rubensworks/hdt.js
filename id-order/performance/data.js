window.BENCHMARK_DATA = {
  "lastUpdate": 1797251200479,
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
          "id": "d60d417af2b90fe5b26833a39295697c2d09c106",
          "message": "Prototype: order bindings of subjects on their ids, for merge joins\n\nWith orderedBindings: 'ids', a synchronous document produces bindings\nwith a variable subject in the order of subject ids instead of\nComunica's term order. The ids of HDT already follow the triples, so\nthis needs no merging of runs of subjects per section and term type, no\nsorting of strings that compare differently in UTF-8 and UTF-16, and a\nseek is a restart at the target's id instead of a binary search over\nthe strings of the dictionary.\n\nStreams declare the order with a termComparator, which compares terms\non ids in one space for subjects and objects: shared ids first, then\nthe other subjects, then the other objects, then terms that are not in\nthe document in the term order. It finds the ids of produced keys in a\nWeakMap that is filled as bindings are read, and looks others up in the\ndictionary. The comparator is the same function for all streams of a\ndocument and its views, so that Comunica only merges streams of the\nsame document. Unions of several documents do not use it, and\nasynchronous documents keep the term order.\n\nThis needs the comparator support in Comunica's merge joins.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-14T12:25:03Z",
          "tree_id": "4a90ce7230202e8f85b8a4627158199afcae9005",
          "url": "https://github.com/rubensworks/hdt.js/commit/d60d417af2b90fe5b26833a39295697c2d09c106"
        },
        "date": 1797251200084,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1580.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1964.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 400.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 131.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.7,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.806,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.669,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.664,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.288,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.6,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}