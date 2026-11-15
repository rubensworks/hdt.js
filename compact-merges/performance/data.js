window.BENCHMARK_DATA = {
  "lastUpdate": 1794736780511,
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
          "id": "42fae613a8376ce3ee409cc86f2d3aa394e48fa3",
          "message": "Read the bitmaps of merged documents in pages instead of loading them\n\nMerges loaded the bitmaps of all documents completely before merging,\nincluding those that documents load in pages because they are larger\nthan their `residentSize`. Loaded bitmaps take about 1.5 times their\nsize with their rank directories. For WDBench (1.25B triples), opened\nas a paged source such as HTTP or a Blob, that loaded 467 MiB before\nmerging anything; for all of Wikidata (about 16B triples) it would be\nabout 6 GiB.\n\nMerges now make sure the bits they need are loaded for each subject:\nthe selects of its lists, the selects of its triples, and the bits in\nbetween, which are scanned for the ends of lists. Finding which terms\nare still used after deletions reads the bitmaps in the same chunks as\nthe arrays, and detects the ends of subjects per bit instead of\nscanning ahead past the loaded chunk.\n\nChunked builds open their chunks with a `residentSize` equal to their\npage cache, so that the bitmaps and block offsets of large chunks of\nlater merge levels are loaded in pages too, while those of small chunks\nare still loaded completely.\n\nMeasured on the 20-way merge of 20M triples of WDBench of the previous\ncommit, of which the bitmaps are small (about 7 MB):\n\n- With bitmaps that are loaded completely at open, as by default for\n  files, the merge takes the same time: 13.6 s, as before\n  (medians of 3 runs each).\n- With bitmaps that are loaded in pages (`residentSize: 0`), the merge\n  takes 14.3 s instead of 13.7 s (medians of 3 runs each), as selects\n  and scans of paged bitmaps are slower, in exchange for not loading\n  the bitmaps.\n- A chunked build of 10M generated triples with a budget of 64 MiB, of\n  which the chunks stay resident, takes 20.5 s and 21.6 s against\n  21.0 s and 23.0 s before, with the same peak memory (about 350 MB).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T09:57:07Z",
          "tree_id": "57ea2e6e40e268d7103c1ae47e7e3bbbb645e48d",
          "url": "https://github.com/rubensworks/hdt.js/commit/42fae613a8376ce3ee409cc86f2d3aa394e48fa3"
        },
        "date": 1794736779962,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1068.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1088.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 220.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 73.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 109.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.302,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.445,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 32.075,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.854,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.003,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}