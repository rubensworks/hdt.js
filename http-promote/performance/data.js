window.BENCHMARK_DATA = {
  "lastUpdate": 1797489213274,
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
          "id": "456f26a0d98c42c5d0f4cce2b5da630cb3ddd791",
          "message": "Read remote files in fewer and smaller requests, by paging bitmaps and reading parts completely once paging costs as much\n\nOver HTTP, each request costs a round trip on top of its bytes. Opening\nused to read every bitmap up to residentSize completely, and searches\nthen read arrays and bitmaps page by page, one round trip per step.\n\n- Sources have an optional readCost, the cost of a request in bytes.\n  ByteSourceHttp defaults to 256 KiB (about 20 ms at 100 Mbit/s);\n  readCost 0 disables what follows.\n- Over HTTP, bitmaps with a rank directory are paged whatever their\n  size, so opening reads none of their data.\n- A paged region charges readCost once per round of reads, plus the\n  bytes read. Once that is as much as readCost plus the bytes left, the\n  rest of the region is read at once (if it takes at most half of the\n  cache), so paging costs at most about twice a complete upfront read.\n- When a bitmap page must be loaded to locate a subject or object, the\n  array span the result must fall in is loaded along with it, if it\n  costs less than another request. Likewise for the subjects that a\n  ?PO or ??O search reads next.\n- A paged bitmap of which all pages are loaded is replaced by a\n  resident copy when a search starts; selects on paged bitmaps took\n  about 50% more CPU in warm queries.\n\nMeasured on WatDiv (10.9M triples, 78 MB, index 38 MB) through a\nsimulated link of 50 ms and 100 Mbit/s, with ranks files, against the\nprevious commit. Results are identical.\n\nCold, opening plus one triple pattern, median ms:\n  S??  497 -> 430    ?PO  739 -> 497\n  SP?  440 -> 370    ??O  722 -> 484\n  S?O  441 -> 372    ?P?  839 -> 692\n  SPO  389 -> 320\nBytes per pattern are 40-70% lower. Without latency, all patterns are\nequal or faster (?PO 28 -> 20 ms, ?P? 34 -> 24 ms).\n\nOne session of all patterns: 58.2 -> 33.9 s; opening 266 -> 127 ms.\nWatDiv SPARQL queries through Comunica, each cold: 84.8 -> 73.5 s, in\n1574 instead of 2142 requests (445 instead of 414 MB). Without latency:\n11.6 -> 10.5 s.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-17T06:30:14Z",
          "tree_id": "e31317810bb37685cd35e4f31d6f9233946dd1f9",
          "url": "https://github.com/rubensworks/hdt.js/commit/456f26a0d98c42c5d0f4cce2b5da630cb3ddd791"
        },
        "date": 1797489212950,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1629.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1980.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 410.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 142.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 174.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 15.256,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.977,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.655,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 47.959,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.235,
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