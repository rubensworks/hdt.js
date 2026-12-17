window.BENCHMARK_DATA = {
  "lastUpdate": 1797484314431,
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
          "id": "8ca1c00bfbfd7e9522070d098d69f332d32f3fe6",
          "message": "Prototype: fewer sequential round trips when reading over HTTP\n\nOpening a document over HTTP took a chain of 10 to 12 sequential range\nrequests, opening the index another 8, a term lookup 2 to 4 rounds of\nbinary-search probes, and finding a predicate in the object index one\nread per probe. At 50 ms RTT these chains dominated cold lookups.\n\nChanges:\n- Ranks files get format version 2: tagged sections with the rank\n  directories (as in version 1), the byte ranges that opening reads\n  (data of bitmaps is marked, so readers that page bitmaps skip it),\n  and per dictionary section sampled keys, which are the shortest\n  prefixes that separate every k-th block from the block before it,\n  with k chosen so that a sample spans about 64 KiB of text.\n  Version 1 files are still read. For WatDiv 100 (78 MB HDT) the file\n  is 10 KB, of which 7.4 KB are samples.\n- fromUrl fetches both ranks files in parallel with the start of the\n  HDT file, and then fetches all ranges that opening reads in parallel\n  (PrefetchingByteSource), so opening takes 2 rounds instead of 10.\n  The index is opened in 1 round the same way.\n- Remote lookups in a dictionary section first narrow the blocks via\n  the samples and load them in one read, so a lookup takes 1 round.\n  Samples are only used if they match the section, and a separator\n  must be a prefix of the first string of its block, else they are\n  dropped.\n- Patterns that need the index load it in parallel with their terms.\n- Predicate bounds in the object index compare 8 positions per load.\n- Searches of a subject load its Z values with its Y values.\n\nCold single-pattern lookups (fresh open per pattern, WatDiv 100,\nmedian ms, 50 ms RTT and 100 Mbit/s, before -> with version 2 ranks\nfiles, resident / paged bitmaps):\n  S??  920 -> 502 / 440\n  SPO 1088 -> 391 / 332\n  ?PO 2012 -> 738 / 570\n  ??O 1655 -> 723 / 551\n  ?P? 1477 -> 842 / 681\nCold WatDiv SPARQL via Comunica (20 queries): 106.9 s -> 85.8 s.\nSessions gain less (SPARQL, 100 queries: 68.9 s -> 59.6 s), since\nthere lookups mostly miss on random dictionary pages, and heavy queries\ndecode most of the objects section (34 to 37 MB of 38 MB for C1, F2,\nL5, S3).\n\nThis is a prototype: the new code lacks tests, and the README does not\nyet describe version 2 ranks files.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T04:58:39Z",
          "tree_id": "78882e45b0ae5432b6f779bc47fd450a1680e997",
          "url": "https://github.com/rubensworks/hdt.js/commit/8ca1c00bfbfd7e9522070d098d69f332d32f3fe6"
        },
        "date": 1797484313902,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 171379,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 174936,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52710,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 171406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51056,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 174787,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52642,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}