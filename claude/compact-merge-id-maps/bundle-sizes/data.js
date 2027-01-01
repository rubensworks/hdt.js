window.BENCHMARK_DATA = {
  "lastUpdate": 1798820184399,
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
          "id": "55d6dcdd5d908c4e61e563b5ad9fb58e144cf9fc",
          "message": "Test merging with compact maps of ids in tests of their own\n\nMerging all test files with both kinds of maps in one test took twice as\nlong, which exceeded the timeout of 5 s on CI. Compact maps do not depend\non the storage, so they are tested once per split instead.",
          "timestamp": "2027-01-01T11:16:58Z",
          "tree_id": "fa9967fc4b6752c9a2cc1dd32f407ce3bafb9fd3",
          "url": "https://github.com/rubensworks/hdt.js/commit/55d6dcdd5d908c4e61e563b5ad9fb58e144cf9fc"
        },
        "date": 1798802387135,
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
          "id": "abff2c79eb4ad34c678d74b6677a069a12457b0f",
          "message": "Benchmark merging with compact maps of ids\n\nCompact maps of ids are only used for merges of which the arrays would\nexceed half of the memory, which the benchmarks never reach.",
          "timestamp": "2027-01-01T13:11:45Z",
          "tree_id": "bf1737a0a13668ff0e290b590eec8b2f396567c3",
          "url": "https://github.com/rubensworks/hdt.js/commit/abff2c79eb4ad34c678d74b6677a069a12457b0f"
        },
        "date": 1798809277602,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 223185,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 64796,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 225890,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 66975,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 223212,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 64817,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 225748,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 66919,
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
          "id": "7ef9f31f661f8d01c4259f394267d0082ee8b991",
          "message": "Allow arrays of ids half of the memory budget, and size bitmaps by merged terms\n\nThe documents and the merged result take memory beside the maps of ids,\nso arrays may now take half of the memory budget, or half of the memory\nof the system if that is more. Compact maps are not bounded by it, which\nthe option now says. The bitmaps of the categories of merged terms grow\nwith the merged terms, instead of being sized by the terms of all\ndocuments, which are more where documents share terms.",
          "timestamp": "2027-01-01T13:57:13Z",
          "tree_id": "befacb28a9f699e00f858a901da9b135ceeabe05",
          "url": "https://github.com/rubensworks/hdt.js/commit/7ef9f31f661f8d01c4259f394267d0082ee8b991"
        },
        "date": 1798812006565,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 223493,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 64866,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 226194,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 67047,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 223520,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 64887,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 226052,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 66991,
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
          "id": "728118f98c8c345f9006d986d442b55d3552018e",
          "message": "Share the memory for arrays of ids among files of threads written at once\n\nWithout shared buffers, each thread writes a file from its share of the\nmemory budget, and merges its chunks, at about the same time as the other\nthreads. Each merge allowed arrays of ids of half of the memory of the\nsystem, so together they could take that per thread. serializeHdtStrings\nnow takes maxIdMapBytes, which writePart passes on, set to an equal share\nof the memory for arrays of ids per thread.",
          "timestamp": "2027-01-01T16:13:12Z",
          "tree_id": "8d823e8a7f4fb62853c3b6cf9a76a26517c8d7a7",
          "url": "https://github.com/rubensworks/hdt.js/commit/728118f98c8c345f9006d986d442b55d3552018e"
        },
        "date": 1798820184038,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 223510,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 64870,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 226211,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 67052,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 223537,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 64892,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 226069,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 66996,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}