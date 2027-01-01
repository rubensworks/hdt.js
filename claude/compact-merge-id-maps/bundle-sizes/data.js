window.BENCHMARK_DATA = {
  "lastUpdate": 1798801736964,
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
          "id": "b96e2515a0d4c635136d1de455e1169b6b1682b4",
          "message": "Map ids compactly when merging documents whose id maps exceed a budget\n\nMerging kept a map from the ids of each section of each document to merged\nids, as an Int32Array, or a Float64Array once the documents have 2^31 ids,\nwhich is most of the memory of merging large documents.\n\ncatHdt takes a new maxIdMapBytes option. If the arrays would take more,\nthe maps are compact instead: per section, an Elias-Fano sequence of the\npositions of its terms among all merged terms, which increase with the ids,\nand for all positions, bitmaps of which terms are shared and which are\nobjects, from whose ranks the merged ids follow. Merging chunks in create,\nand in serializeHdt with a memory budget, passes the budget.",
          "timestamp": "2027-01-01T11:07:06Z",
          "tree_id": "8c9917bbdfc71e1b90868487de86e4fd9eca88a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/b96e2515a0d4c635136d1de455e1169b6b1682b4"
        },
        "date": 1798801736320,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 222654,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 64600,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 225377,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 66771,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 222681,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 64622,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 225235,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 66717,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}