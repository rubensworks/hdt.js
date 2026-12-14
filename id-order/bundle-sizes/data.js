window.BENCHMARK_DATA = {
  "lastUpdate": 1797251198589,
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
          "id": "d60d417af2b90fe5b26833a39295697c2d09c106",
          "message": "Prototype: order bindings of subjects on their ids, for merge joins\n\nWith orderedBindings: 'ids', a synchronous document produces bindings\nwith a variable subject in the order of subject ids instead of\nComunica's term order. The ids of HDT already follow the triples, so\nthis needs no merging of runs of subjects per section and term type, no\nsorting of strings that compare differently in UTF-8 and UTF-16, and a\nseek is a restart at the target's id instead of a binary search over\nthe strings of the dictionary.\n\nStreams declare the order with a termComparator, which compares terms\non ids in one space for subjects and objects: shared ids first, then\nthe other subjects, then the other objects, then terms that are not in\nthe document in the term order. It finds the ids of produced keys in a\nWeakMap that is filled as bindings are read, and looks others up in the\ndictionary. The comparator is the same function for all streams of a\ndocument and its views, so that Comunica only merges streams of the\nsame document. Unions of several documents do not use it, and\nasynchronous documents keep the term order.\n\nThis needs the comparator support in Comunica's merge joins.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-14T12:25:03Z",
          "tree_id": "4a90ce7230202e8f85b8a4627158199afcae9005",
          "url": "https://github.com/rubensworks/hdt.js/commit/d60d417af2b90fe5b26833a39295697c2d09c106"
        },
        "date": 1797251198160,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 171435,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 50612,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 174857,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52507,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 171462,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 50622,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 174711,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52425,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}