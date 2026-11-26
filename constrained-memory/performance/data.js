window.BENCHMARK_DATA = {
  "lastUpdate": 1795714870406,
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
          "id": "8723c27c26f8ca259eb06000598bc33992d9dd7e",
          "message": "Derive default memory limits from the memory limit of the process\n\nindexMemoryLimit and the memoryLimit of datasets defaulted to half of\nos.totalmem(), which is the memory of the host, also in a container\nwith a memory limit. With 4 GiB for a container on a 64 GiB host, the\nlimit was 32 GiB, so indexes of files that do not fit in the container\nwere generated in memory, and the process was killed. The memory is now\nthe lower of the host's and process.constrainedMemory(), which is the\nlimit of the cgroup of the process, or 0 without one. Some unlimited\ncgroups v1 report a huge limit instead, which the minimum ignores.\n\nMeasured on WatDiv 100 without an index file (125 MiB estimated for\ngenerating the index in memory), opening it with fromFile and getting\nthe index, in a cgroup v1 with a memory limit and no swap, with\nindexMemoryBudget set to 16 MiB:\n\n| Limit   | Before                     | After                  |\n|---------|----------------------------|------------------------|\n| 200 MiB | in memory, killed (OOM)    | on disk, 2.3 s         |\n| 170 MiB | in memory, killed (OOM)    | on disk, 2.3 s         |\n| 150 MiB | in memory, killed (OOM)    | on disk, 2.5 s         |\n| 130 MiB | in memory, killed (OOM)    | on disk, killed (OOM)  |\n\nBefore, the process saw the 15.7 GiB of the host as the limit; after,\nthe 200 MiB of the cgroup. With the default indexMemoryBudget of 1 GiB,\ngenerating on disk is also killed at 200 MiB, and works at 240 MiB,\nsince that budget does not depend on the memory of the process either.\nSo for very small containers, the budget is the next limit. Without a\nlimit for the process, nothing changes.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-26T17:38:00Z",
          "tree_id": "74e2419de6878ba8d75ec56b8377cfd7d79b14f8",
          "url": "https://github.com/rubensworks/hdt.js/commit/8723c27c26f8ca259eb06000598bc33992d9dd7e"
        },
        "date": 1795714869925,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1702.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1929.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 407.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 137.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.166,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.846,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.253,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 47.476,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.979,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.7,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}