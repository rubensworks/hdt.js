window.BENCHMARK_DATA = {
  "lastUpdate": 1797956677395,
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
          "id": "f04e42ea84f339ddf0b7ab411055c672eff64857",
          "message": "Hold more than 2^24 terms and deletions via big-collections\n\nV8 limits native Maps and Sets to 2^24 entries, which broke writing\nand updating once those collections passed it:\n- DictionaryBuilder spread terms over 16 Maps by their length, but terms\n  of equal length, such as fixed-width identifiers, share one. Writing a\n  chunk of more than 2^24 of them failed with \"Map maximum size\n  exceeded\".\n- HdtDataset.update failed with more than 2^24 deleted or inserted\n  triples, and TripleDeletions with more than 2^24 deleted positions,\n  which reopening such a dataset needs.\n\nThese now use BigMap and BigSet of big-collections, which spread their\nentries over native collections. The 16 maps of terms stay, so that\nfewer of them pass 2^24 terms, beyond which a BigMap searches multiple\nnative maps. LargeSet is replaced by BigSet, which fills native sets\nup to 2^24 values instead of 2^23.\n\nWith 17M triples of subjects of equal length:\n- writing them: fails after 37 s, now 109 s and 4.4 GB\n- deletions of 17M positions: fails after 4.7 s, now 26.5 s\n- dataset update deleting 17M of 17.2M triples: fails after 315 s, now\n  327 s, after which 200k triples remain when reopened\n- dataset update inserting 17M triples: fails after 277 s, now 399 s\n\nWriting 5M triples of WatDiv takes 20.9-22.5 s before and 21.7-22.1 s\nafter, so it is no slower below the limit. Distinct terms over\n24.4M distinct numbers take 24.4-28.1 s instead of 34.0-36.5 s, and\n645 MB instead of 802 MB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T16:22:46Z",
          "tree_id": "75cd429d221e30a13d4ef6ebf95629c178cd3995",
          "url": "https://github.com/rubensworks/hdt.js/commit/f04e42ea84f339ddf0b7ab411055c672eff64857"
        },
        "date": 1797956676724,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1779.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1929.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 387.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 136.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 166.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.859,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.578,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.77,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.773,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 24.509,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.8,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}