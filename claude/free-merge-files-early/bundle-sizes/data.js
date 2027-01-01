window.BENCHMARK_DATA = {
  "lastUpdate": 1798811658726,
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
          "id": "1e7fa488fa477cf9408b445bc008ffe4ed4955d4",
          "message": "Remove merged chunks and temporary files before writing merged files\n\nMerging kept its input chunks until the merged file was completely\nwritten, and the temporary files of the merged sections until the end,\nso that the input chunks, the merged sections, and the merged file all\ntook disk space at once.\n\ncatHdt now removes each temporary file once it is read into the result,\nand calls a new release option once the triples are merged, before the\nresult is written. Merging chunks in create uses it to close and remove\nthem.",
          "timestamp": "2027-01-01T09:22:45Z",
          "tree_id": "447d5a649c2f2a3f946e5ac9670077d87e276e7a",
          "url": "https://github.com/rubensworks/hdt.js/commit/1e7fa488fa477cf9408b445bc008ffe4ed4955d4"
        },
        "date": 1798801563891,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 220351,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63883,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 223078,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65958,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 220378,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63900,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 222935,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65917,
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
          "id": "d0ea82033c1f56e4b23dc32caefcf0eca09783b2",
          "message": "Benchmark the peak disk of merging chunks, and create in chunks\n\nWriting in chunks is benchmarked for time only, and create with the\ndefault budget of CI machines writes no chunks at all. The peak disk of\ntemporary files and results is now counted exactly for writing in\nchunks, and sampled for create in chunks, of which time and peak memory\nare also measured.",
          "timestamp": "2027-01-01T12:41:58Z",
          "tree_id": "91a92cd2f9243dd940c797e69da1207474df9bcd",
          "url": "https://github.com/rubensworks/hdt.js/commit/d0ea82033c1f56e4b23dc32caefcf0eca09783b2"
        },
        "date": 1798807419508,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 220351,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63883,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 223078,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65958,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 220378,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63900,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 222935,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65917,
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
          "id": "f4880fb764fe34a65eab9c03a0bc51879de52d9d",
          "message": "Document that parts of HDT files are read at most once\n\nParts in temporary files are removed once they are read, so a second read\nwould give no bytes, or fail.",
          "timestamp": "2027-01-01T13:51:02Z",
          "tree_id": "89bb5049cdf0d0d45c833bcb912b55c835ccb4f7",
          "url": "https://github.com/rubensworks/hdt.js/commit/f4880fb764fe34a65eab9c03a0bc51879de52d9d"
        },
        "date": 1798811658369,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 220351,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63883,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 223078,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65958,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 220378,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63900,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 222935,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65917,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}