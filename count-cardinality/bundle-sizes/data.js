window.BENCHMARK_DATA = {
  "lastUpdate": 1797318332149,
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
          "id": "516ceaa7192a3f2e90ff0213538c7f286f446188",
          "message": "Tell Comunica whether counts are exact\n\nComunica takes the counts of countQuads to be exact and answers COUNT(*)\nwith them, but some counts are upper bounds: those of repeated variables,\nand those of patterns with a variable subject in documents without an\nindex. COUNT(*) of ?s <p0> ?o over the synthetic test document without\nan index gave 3518, the number of all triples, instead of 505.\n\nDocuments, unions and datasets now implement countQuadsCardinality,\nwhich comunica/comunica#2136 uses instead of countQuads. Its type is\nestimate for upper bounds, so that Comunica counts the bindings instead.\nExact counts are still answered without producing the bindings:\nCOUNT(*) of ?s friendOf ?o over WatDiv 100 still takes about 2 ms.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-15T07:02:25Z",
          "tree_id": "1852f3e7ebd8dd12eb68f5711959f4d6f35ccb84",
          "url": "https://github.com/rubensworks/hdt.js/commit/516ceaa7192a3f2e90ff0213538c7f286f446188"
        },
        "date": 1797318331649,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 164236,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48782,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167814,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50512,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 164263,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48792,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167666,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50433,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}