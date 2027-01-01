window.BENCHMARK_DATA = {
  "lastUpdate": 1798806420497,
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
          "distinct": false,
          "id": "fa8fa325b3b19a58cf62b2694b54da009ab2a748",
          "message": "Track performance and bundle sizes in CI\n\nLike Comunica, CI now keeps a history of performance and bundle sizes\nwith github-action-benchmark, which alerts on regressions, and compares\npull requests with their base commit in a comment. CodSpeed, the only\nperformance check so far, needs a token for private repositories, and\nits simulated benchmarks of the test files keep no history.\n\n- perf/scale.ts times writing, merging, indexing, opening, searching and\n  updating a generated dataset of a million triples, in about 15 s.\n  Shared machines vary between runs (by up to 25% here), so CI takes the\n  best of 2 runs, and alerts above 150%.\n- test/browser/sizes.js bundles the packed package with webpack and vite,\n  importing everything, or only HdtDocument, and measures the minified\n  and gzipped sizes: 164-167 kB and 49-50 kB. Both imports are equally\n  large, since bundlers can not leave out parts of a CommonJS package.\n  Sizes are deterministic, so CI alerts above 102%.\n- Pull requests measure their base commit with these scripts in the same\n  job, and update one comment per comparison.\n- Results are stored per branch on the gh-pages branch of this\n  repository, which CI creates if needed, by one job, so that two jobs\n  do not push at the same time.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T08:34:02Z",
          "tree_id": "18d8faf72428788ff377111ea4cd9b57c5460e52",
          "url": "https://github.com/rubensworks/hdt.js/commit/fa8fa325b3b19a58cf62b2694b54da009ab2a748"
        },
        "date": 1794732885110,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1594,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1793.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 390.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 178.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.196,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.968,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.869,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.151,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.836,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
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
          "id": "93595f0ed841c30eef295b0f146187de4acc8cce",
          "message": "Document what JavaScript lacks to match hdt-cpp\n\nThe remaining gaps with hdt-cpp come from what JavaScript can not do,\nrather than from the algorithms, which are the same. This lists them\nwith the measurements behind them:\n\n- Memory-mapped files: the mmap branch, with a native addon, made\n  WDBench lookups take 20-32 µs instead of 185-259 µs per subject once\n  the working set exceeded the page cache of hdt.js, with 0.34 GB of\n  private memory instead of 1.06 GB.\n- Fast comparison of bytes: over contiguous copies of the dictionary\n  sections of WatDiv 100, BSBM 10k and WDBench, string-to-id with the\n  same search as hdt.js took 0.65-1.27 µs against 0.2-0.6 µs for\n  hdt-cpp, and comparing with Buffer.compare made it 1.5 to 3 times\n  slower than comparing bytes in JavaScript.\n- Bit counting: the WebAssembly popcount that counts bitmaps at open\n  was measured 4 times faster than the JavaScript loop.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T11:01:24Z",
          "tree_id": "b0bb39a282275c9b772f51bee07d65a4ce6da465",
          "url": "https://github.com/rubensworks/hdt.js/commit/93595f0ed841c30eef295b0f146187de4acc8cce"
        },
        "date": 1794740580467,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1311.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1567.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 308.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 100.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 169.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.839,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.627,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 43.052,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 38.841,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.634,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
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
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "312708690c1f2e66adb0a56209deafc37114da33",
          "message": "Derive default memory limits from the memory limit of the process\n\nindexMemoryLimit and the memoryLimit of datasets defaulted to half of\nos.totalmem(), which is the memory of the host, also in a container\nwith a memory limit. With 4 GiB for a container on a 64 GiB host, the\nlimit was 32 GiB, so indexes of files that do not fit in the container\nwere generated in memory, and the process was killed. The memory is now\nthe lower of the host's and process.constrainedMemory(), which is the\nlimit of the cgroup of the process, or 0 without one. Some unlimited\ncgroups v1 report a huge limit instead, which the minimum ignores.\n\nMeasured on WatDiv 100 without an index file (125 MiB estimated for\ngenerating the index in memory), opening it with fromFile and getting\nthe index, in a cgroup v1 with a memory limit and no swap, with\nindexMemoryBudget set to 16 MiB:\n\n| Limit   | Before                     | After                  |\n|---------|----------------------------|------------------------|\n| 200 MiB | in memory, killed (OOM)    | on disk, 2.3 s         |\n| 170 MiB | in memory, killed (OOM)    | on disk, 2.3 s         |\n| 150 MiB | in memory, killed (OOM)    | on disk, 2.5 s         |\n| 130 MiB | in memory, killed (OOM)    | on disk, killed (OOM)  |\n\nBefore, the process saw the 15.7 GiB of the host as the limit; after,\nthe 200 MiB of the cgroup. With the default indexMemoryBudget of 1 GiB,\ngenerating on disk is also killed at 200 MiB, and works at 240 MiB,\nsince that budget does not depend on the memory of the process either.\nSo for very small containers, the budget is the next limit. Without a\nlimit for the process, nothing changes.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-14T15:01:12+01:00",
          "tree_id": "74e2419de6878ba8d75ec56b8377cfd7d79b14f8",
          "url": "https://github.com/rubensworks/hdt.js/commit/312708690c1f2e66adb0a56209deafc37114da33"
        },
        "date": 1797256967263,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1686.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2106.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 432.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 123.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 160.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 15.437,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.703,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 59.239,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 56.459,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 26.064,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.2,
            "unit": "ms"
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
          "id": "a6fd146faf84352c6c8d2e708e492a8dc7bb3e52",
          "message": "Correct the doc comments of page sizes and the cache limit\n\nIPage.size was documented as the number of pages in its buffer, but\nPagedRegion sets it to the byte length of the buffer, which PageCache\nadds to its count of bytes.\n\nmaxBytes was documented as the limit on the bytes of unpinned pages,\nbut the count it is compared with includes pinned pages, which eviction\nskips, so pinned pages can take the cache over the limit.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T06:20:05Z",
          "tree_id": "833215065e254598a0720a4b1ba08b6d96464b50",
          "url": "https://github.com/rubensworks/hdt.js/commit/a6fd146faf84352c6c8d2e708e492a8dc7bb3e52"
        },
        "date": 1797920513455,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1821.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2114.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 429.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 139.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 164.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 14.981,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.42,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 57.23,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 51.653,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 25.415,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "178042931fd66e00d72c6757e511018899807018",
          "message": "Polish README",
          "timestamp": "2026-12-22T07:57:08+01:00",
          "tree_id": "bb63775c87422be3cb0fd802ff497daf00e6733d",
          "url": "https://github.com/rubensworks/hdt.js/commit/178042931fd66e00d72c6757e511018899807018"
        },
        "date": 1797922735683,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1368.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1503.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 299.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 107,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 160,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.511,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.597,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.542,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.4,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.184,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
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
          "distinct": false,
          "id": "713314e2e0572d86a35509d19f2f847f95b051c4",
          "message": "Test estimated cardinalities without an index\n\nThese tests come from the pull request that added countQuadsCardinality\nnext to countTriples, which the rename makes redundant: counts of\npatterns with repeated variables, of named graphs, and of patterns that\nneed an index in a document that has none, which are estimates of all\ntriples. The README now also says that estimates are upper bounds, which\nholds for each of these cases.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:20:04Z",
          "tree_id": "0a0f76ea46a3a0b7ebc45f00e35ff3dce46b0c27",
          "url": "https://github.com/rubensworks/hdt.js/commit/713314e2e0572d86a35509d19f2f847f95b051c4"
        },
        "date": 1797924520761,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1167,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1454.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 288.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 97.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 161.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.599,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.382,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.278,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.927,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.078,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4,
            "unit": "ms"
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
          "distinct": false,
          "id": "ffa3cc439adf360430da0d4e41c50a34cfea02f3",
          "message": "Close the rank files of documents, and of documents that fail to open\n\nThe Node.js 26 tests crashed in CI with \"A FileHandle object was closed\nduring garbage collection\", which Node.js 26 made an error: twice for\nthe branch of the rename and once for bgp-evaluation, while master\npassed with the same commit. Each time, the handle was of the first\nsegment of a dataset, which a test of HdtDatasetSource opened with\nasynchronous reads and never closed.\n\nFiles that are not closed are closed by a FinalizationRegistry of\nByteSourceFile. Jest loads modules once per test file, so once a test\nfile is done, its registry can be garbage collected along with the\nhandles it holds, which Node.js then closes itself, failing whichever\ntest file runs next in the same worker. Besides tests that did not close\ntheir documents, there were two causes in the library:\n\n- close did not close the sources of rank directories.\n- fromFile did not close the files it opened if opening failed, such as\n  for a corrupt rank directory.\n\nNow close closes them, fromFile closes its files when it fails, and the\ntests of HdtDatasetSource and of paged documents close what they open.\nListing the open files of the process after each test file shows that\nthose tests no longer leave any open. Other tests still leave\nsynchronous descriptors open, which Node.js does not close itself.\n\nThis is commit 8175c74 of the bgp-evaluation branch, without a test of\nranks files over HTTP that only exists there.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:39:12Z",
          "tree_id": "193b701fa1b7208b32d67889ac09df3d79cb0a48",
          "url": "https://github.com/rubensworks/hdt.js/commit/ffa3cc439adf360430da0d4e41c50a34cfea02f3"
        },
        "date": 1797926606893,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 974.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1101.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 211.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 58.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 117.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.183,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.321,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.099,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 24.022,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.301,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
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
          "id": "c3a7a6e5778eb1cfd857f484f3ced2c0550c9443",
          "message": "Document the format and purpose of rank directories\n\nThe README tells how to write and use .ranks files, but not what they\ncontain, why paged bitmaps need them, or when they are ignored, which\nwas only in the doc comments of RankDirectory and PagedBitmap.\n\ndocs/ranks.md now explains why paged bitmaps would otherwise be read\nonce when opening, what that saves (6.6 GB in about 3 minutes against 2\nto 3 seconds for LOD-a-lot over HTTP, and 1.89 MB against 236 KB for\nWatDiv with a residentSize of 64 KiB), which files and methods are\ninvolved, the byte layout, how directories are validated against their\nbitmaps, and the decoded rank directory of test/assets/synthetic.hdt,\nwhich equals what serializeRanks produces for it. The README links to it.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:10:33Z",
          "tree_id": "7d16d992998f84b8e8ba1640a137e0dd4e159a3f",
          "url": "https://github.com/rubensworks/hdt.js/commit/c3a7a6e5778eb1cfd857f484f3ced2c0550c9443"
        },
        "date": 1797934349512,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1510.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1866.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 392.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 133.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 182.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 13.55,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.528,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.149,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.987,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.597,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.6,
            "unit": "ms"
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
          "distinct": false,
          "id": "25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c",
          "message": "Show how a rank directory helps to look up a triple pattern\n\nThe ranks documentation said what rank directories contain, but not how\na search uses them. It now follows the pattern of one WatDiv subject\nthrough bitmaps Y and Z: the directory locates the superblock that holds\nthe wanted one, so only 8 KiB of each bitmap is read, instead of\ncounting the ones before it. The numbers come from the WatDiv file and\nits rank directory. It also says that rank directories contain only\ncounts, so they can always be generated again.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:15:29Z",
          "tree_id": "7399fd766d32349042a8e38c6aee433a09fbf5a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c"
        },
        "date": 1797934821371,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1301.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1442.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 300.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 95.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 160.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.085,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.505,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.402,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.111,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.856,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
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
          "id": "fd218e7349a5a10a523a880df186b284942aa0b4",
          "message": "Explain rank and select with a small bitmap\n\nThe ranks documentation defined rank and select in one sentence, which\ndoes not show why HDT needs them. It now shows sequence Y and bitmap Y\nof three subjects, how select leads from a subject to the positions of\nits predicates, how rank leads from a position back to its subject, and\nthat bitmap Z does the same for objects, before explaining that both\ncount ones and so need the counts that rank directories store.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:31:24Z",
          "tree_id": "99fa15d5d3b32751394cb942b0bb9c94b66fd3ef",
          "url": "https://github.com/rubensworks/hdt.js/commit/fd218e7349a5a10a523a880df186b284942aa0b4"
        },
        "date": 1797935575430,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1087.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1195.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 215.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 64.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.434,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.562,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 31.987,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 27.443,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.202,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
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
          "distinct": false,
          "id": "92f5e1e6921ccc6f71afbcac08c89228f7350014",
          "message": "Limit the retries of the test of conflicting commits\n\nThe test of commits of generations that another writer committed hides\nthe other commit from the first writer, so each retry conflicts again.\nWith the default of 50 retries and their random back-off, the failing\nupdate took 2.6 s of the test's 2.5 to 2.8 s on Node 26 locally, and it\nexceeded Jest's timeout of 5 s on a slower CI runner (Node 26 job of\nfd218e7, which only changed documentation). With 2 retries, the test\nstill covers retrying and giving up, and takes 85 ms. All 782 tests\npass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:45:42Z",
          "tree_id": "bedfbc7a40c6569fdb1df7e89cba1c44f30b76c8",
          "url": "https://github.com/rubensworks/hdt.js/commit/92f5e1e6921ccc6f71afbcac08c89228f7350014"
        },
        "date": 1797937658440,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1650.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 2047.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 437.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 134.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 178,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 15.389,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 6.237,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 56.885,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 54.211,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.522,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 6.1,
            "unit": "ms"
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
          "distinct": false,
          "id": "73ece489fd19ab311151c56c4eeda671f6f53812",
          "message": "Alert on performance regressions beyond 3x after pushes\n\nAfter pushes, results are compared with the previous push to the same\nbranch, which usually ran on another shared CI machine. Across the 36\nconsecutive pairs of pushes stored since Nov 15, over all 23 branches,\n47 of the 432 values were more than 1.5x slower, 4 more than 2x, and\nnone more than 3x, the worst being 2.27x for generating an index in\nmemory. Commits that change no code, such as 92f5e1e, c3a7a6e and\n713314e, were alerted with 1.5x to 2.1x on all benchmarks. With 300%,\nnone of these would have been alerted, while regressions beyond about\n7x always are. Pull requests still compare with their base on the same\nmachine, which reports changes beyond 20%.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T12:18:30Z",
          "tree_id": "080b11facc6f348fa3c1e2e495753ead5f11ffa8",
          "url": "https://github.com/rubensworks/hdt.js/commit/73ece489fd19ab311151c56c4eeda671f6f53812"
        },
        "date": 1797947074952,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1020.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1124.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 212.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 70.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 112.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.618,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.89,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.177,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 24.781,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.429,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "a5989ff1ce934781943a379139602464e8863d0b",
          "message": "Polish README",
          "timestamp": "2026-12-22T14:51:08+01:00",
          "tree_id": "9f197a0512532f07bec953f48be767ffdecc8f32",
          "url": "https://github.com/rubensworks/hdt.js/commit/a5989ff1ce934781943a379139602464e8863d0b"
        },
        "date": 1797947570900,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1198.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1412.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 306.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 105.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 153.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 11.371,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.257,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.092,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.325,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.405,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "9fcf5272df7d9ff5cf9d1db7fef53210c8bf3cea",
          "message": "Add code comments to BitmapTriples and TriplesIndex",
          "timestamp": "2026-12-23T08:05:44+01:00",
          "tree_id": "d8ae00779551f261089a8f06f19e4a19f9109c2a",
          "url": "https://github.com/rubensworks/hdt.js/commit/9fcf5272df7d9ff5cf9d1db7fef53210c8bf3cea"
        },
        "date": 1798009655625,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1558.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1868.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 397.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 128.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 187.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 12.976,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 5.362,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 52.291,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.226,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.568,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.8,
            "unit": "ms"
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
          "id": "d5cba70efc2549ff797eeeb97792a09659bf3fec",
          "message": "Move the comment of HdtDocument back above its class\n\nThe comment of the class ended up above IHdtDocumentArgs when that\ninterface was added, so the class had no comment and the interface\nhad two.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T08:33:03Z",
          "tree_id": "36d9ccb94e313cf22da7c046e4edb5e147662824",
          "url": "https://github.com/rubensworks/hdt.js/commit/d5cba70efc2549ff797eeeb97792a09659bf3fec"
        },
        "date": 1798014878294,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1229.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1377.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 294.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 98.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 133.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.18,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.889,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.581,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.463,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.99,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.4,
            "unit": "ms"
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
          "distinct": false,
          "id": "1b6727c66e85f0d5aa014e4bcef6aaab67bf9d4a",
          "message": "Remove and move doc comments that lost their code\n\nIn catHdt, the comment of isDeleted stayed behind when TripleDeletions.has\nreplaced it, which has the same comment. In SubjectOrderedSearch, the\ncomment of IKeyedBatch ended up above LazyBindings when that type was\ninserted between them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T08:33:38Z",
          "tree_id": "e69431906e70727e2a8065d6b975e9988f9c7836",
          "url": "https://github.com/rubensworks/hdt.js/commit/1b6727c66e85f0d5aa014e4bcef6aaab67bf9d4a"
        },
        "date": 1798015209166,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1266.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1473.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 299.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 104,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 156.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 10.224,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.989,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.49,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.16,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.311,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "986a9b8934e807a10824639817517a796a9a4e1a",
          "message": "Bypass V8 size limits of Map and Set via big-collections (#14)",
          "timestamp": "2026-12-23T13:26:04+01:00",
          "tree_id": "d9aeeff0eb2207c9dc9b204a96bd4002ac96bfa8",
          "url": "https://github.com/rubensworks/hdt.js/commit/986a9b8934e807a10824639817517a796a9a4e1a"
        },
        "date": 1798028844492,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1271,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1406.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 282.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 89.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 139.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.303,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.88,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.845,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.93,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.286,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.8,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "50624805edcbef2d4bb2e96a1869cec448be2422",
          "message": "Add unit test for estimated countQuadsCardinality",
          "timestamp": "2026-12-23T13:27:32+01:00",
          "tree_id": "c63070111f912b24a965d60d44552736ae30d7ac",
          "url": "https://github.com/rubensworks/hdt.js/commit/50624805edcbef2d4bb2e96a1869cec448be2422"
        },
        "date": 1798028940177,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1159.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1321.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 278.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 83.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 128,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.062,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.478,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.675,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.906,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.637,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "485f59213f19d50781ce53da8c691e8d28ca076b",
          "message": "Count the triples of a subject and object exactly (#7)",
          "timestamp": "2026-12-23T13:29:43+01:00",
          "tree_id": "2ae192122c08d2cf2cec105831390fb569d27933",
          "url": "https://github.com/rubensworks/hdt.js/commit/485f59213f19d50781ce53da8c691e8d28ca076b"
        },
        "date": 1798029068651,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1356.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1565.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 328.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 105,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 149.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.726,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.587,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 46.806,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 41.628,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.548,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "d83674a3e3f7c226fc61e15e38a2117f823320a3",
          "message": "Skip matching unused variables (#1)",
          "timestamp": "2026-12-24T03:43:59+01:00",
          "tree_id": "dd8995fbbaa647c8ae111cd9b2ded190c78185f7",
          "url": "https://github.com/rubensworks/hdt.js/commit/d83674a3e3f7c226fc61e15e38a2117f823320a3"
        },
        "date": 1798080323297,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1042.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1258.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 281.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 121.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.277,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.83,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.407,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 32.372,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.793,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "a6e6ef6280e24798ef1e524dcbab54137119145b",
          "message": "Process bindings without async steps for resident data (#2)\n\nThis is slightly faster for resident data.",
          "timestamp": "2026-12-24T03:54:44+01:00",
          "tree_id": "31042e5c46e1bdf23cf9f596f60bd474e70bf603",
          "url": "https://github.com/rubensworks/hdt.js/commit/a6e6ef6280e24798ef1e524dcbab54137119145b"
        },
        "date": 1798080973945,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1054.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1278.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 276.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 77.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 127.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.059,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.388,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.643,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 31.978,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.359,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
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
          "id": "28d6f738bb608f43cec91b8138f57f2f4f7679f7",
          "message": "Only alert on benchmark regressions after pushes to master\n\nResults are stored per branch, and a push is compared with the previous\nresult of its own branch. After master is merged into a branch, that\nprevious result predates master's changes, so they count as a\nregression. Merging master into faster-lookups (08e3d6d) was alerted as\n1.07 times larger bundles, which were the changes of master since the\nprevious push of that branch (44874b8). Pull requests already get a\ncomparison with their base commit in a comment.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T02:57:23Z",
          "tree_id": "edf733079f9b4aa139f2e085d3b07ec0d7a264f8",
          "url": "https://github.com/rubensworks/hdt.js/commit/28d6f738bb608f43cec91b8138f57f2f4f7679f7"
        },
        "date": 1798081146010,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1063.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1259.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 280.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 87.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 124.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.806,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.408,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.229,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.087,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.428,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "49ce1b62ada218fe78751399cc1195f82a88b457",
          "message": "Count distinct subjects and objects of predicates from the index (#3)",
          "timestamp": "2026-12-24T04:03:45+01:00",
          "tree_id": "1a8d8b78938589e82b175ec135f752e5f0b1888b",
          "url": "https://github.com/rubensworks/hdt.js/commit/49ce1b62ada218fe78751399cc1195f82a88b457"
        },
        "date": 1798081515602,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1682.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1988.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 401.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 124.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 159.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.193,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.275,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 56.708,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 51.228,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.747,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "0609fa67da5d4c36ed3910d533956808c53f799b",
          "message": "Look up subjects and predicates synchronously when possible (#4)",
          "timestamp": "2026-12-24T04:20:34+01:00",
          "tree_id": "25eb55c18b1f590e5a0b246d7222807ad38c2989",
          "url": "https://github.com/rubensworks/hdt.js/commit/0609fa67da5d4c36ed3910d533956808c53f799b"
        },
        "date": 1798082520854,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1306,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1443.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 286.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 85.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 137.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.373,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.142,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.449,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.733,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.728,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "13ac33696575fa07d256fa019b0882d2594af646",
          "message": "Accept offsets and limits in matchBindings (#6)",
          "timestamp": "2026-12-24T04:33:03+01:00",
          "tree_id": "b13f3a426d5816072a289fbb088273a99d0f41d1",
          "url": "https://github.com/rubensworks/hdt.js/commit/13ac33696575fa07d256fa019b0882d2594af646"
        },
        "date": 1798083253677,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 932.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 977.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 200.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 62.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 88.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.532,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.397,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 26.647,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 24.21,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.22,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "a92cab74c1fba4fa4839278caed6bc98042015c1",
          "message": "Read files over HTTP in fewer sequential round trips using ranks file (#9)",
          "timestamp": "2026-12-24T06:13:46+01:00",
          "tree_id": "1d9624b5a93901de878b4ac4161cf706b7a97ea6",
          "url": "https://github.com/rubensworks/hdt.js/commit/a92cab74c1fba4fa4839278caed6bc98042015c1"
        },
        "date": 1798089305865,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1511.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1737.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 356,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 101.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 146.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.807,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.307,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.905,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.617,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.742,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.7,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "b9f96180a115958b7369956cbbba58a79940e4b5",
          "message": "Read remote files in fewer and smaller requests (#10)",
          "timestamp": "2026-12-24T07:22:16+01:00",
          "tree_id": "b04f42686d6e4453646358ea099be2486d553996",
          "url": "https://github.com/rubensworks/hdt.js/commit/b9f96180a115958b7369956cbbba58a79940e4b5"
        },
        "date": 1798093449763,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1301.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1423,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 286.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 84.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 179.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.968,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.411,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.44,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.228,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.806,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 4,
            "unit": "ms"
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
          "id": "cdc29f756917828d286c1398db4a1b891f7b0d1c",
          "message": "Only alert on bundle size jumps beyond 10% after pushes\n\nThe threshold of 102% alerted on b9f9618, which grew the bundles by 2.2%\nas intended, and as its pull request already reported. Pull requests\nreport their bundle sizes before they are merged, so the alert after a\npush only needs to catch jumps that nobody saw. The largest growth of\none commit on master so far is 6.7% (big-collections), followed by 4.4%\n(a92cab7) and 2.2% (b9f9618), none of which needs an alert.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T06:27:34Z",
          "tree_id": "3b092e0af384f03670e0868330663fcba32e202b",
          "url": "https://github.com/rubensworks/hdt.js/commit/cdc29f756917828d286c1398db4a1b891f7b0d1c"
        },
        "date": 1798093738989,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1477.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1794.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 387.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 109.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 167.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.084,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.367,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.466,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.989,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.835,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "4a310786ced6abcfa97b82ff0a5453c98990246c",
          "message": "Add the hdt-js command line interface (#13)",
          "timestamp": "2026-12-24T08:09:49+01:00",
          "tree_id": "2391a2a8e3975d9a99bd5d7b01b5f3626fe8af64",
          "url": "https://github.com/rubensworks/hdt.js/commit/4a310786ced6abcfa97b82ff0a5453c98990246c"
        },
        "date": 1798096276337,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1504.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1852.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 390.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 121.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 167.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.659,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.06,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.404,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.441,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.933,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "b4a834d2e1ca9eb8bca586f0679737d0157648bb",
          "message": "Cache more, read fewer huge regions, and limit concurrent requests over HTTP (#12)",
          "timestamp": "2026-12-24T16:18:04+01:00",
          "tree_id": "c89929ebfd040076233520e4ee8329b3f9ada4e1",
          "url": "https://github.com/rubensworks/hdt.js/commit/b4a834d2e1ca9eb8bca586f0679737d0157648bb"
        },
        "date": 1798125570280,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1098.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1285.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 278.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 85.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 121.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.612,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.54,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.506,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.358,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.894,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "50fa52cd8df78d6e363fd9c453f5c675d37978e0",
          "message": "Benchmark bindings, counts, reads over HTTP, and hdt-js create (#18)",
          "timestamp": "2026-12-25T14:02:01+01:00",
          "tree_id": "aea15e43d0f276782278790afce115041c9d3204",
          "url": "https://github.com/rubensworks/hdt.js/commit/50fa52cd8df78d6e363fd9c453f5c675d37978e0"
        },
        "date": 1798203838990,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1501.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1799.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 390.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 119.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 168,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.834,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.834,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.3,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.484,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.961,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.148,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 65.314,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.898,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2168.86,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.889,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.365,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.146,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.963,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 152.4,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 339.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 977.5,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 2888.9,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "87414eddea1750076ce1ad690b8eafd115f4f954",
          "message": "Avoid data factory overhead when parsing from N-Triples into HDT (#15)",
          "timestamp": "2026-12-25T16:48:50+01:00",
          "tree_id": "b87a261d94cf681bb945acf665946f6da30f451d",
          "url": "https://github.com/rubensworks/hdt.js/commit/87414eddea1750076ce1ad690b8eafd115f4f954"
        },
        "date": 1798213821408,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 805.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1032.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 210.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 67.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.856,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.799,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.609,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 27.446,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.078,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.128,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 54.085,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.439,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1355.155,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.485,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.517,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.219,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.338,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 107.6,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 327.6,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 959,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1159.2,
            "unit": "ms"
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
          "id": "861a3f08e24437fc2d3418b139e453ef69a82bd4",
          "message": "Cast the batches of serializeHdtStrings to avoid a lint error by order\n\nLint of master failed in CI on the squash merge of #15, while the same\ntree passed in the CI of the pull request. TypeScript 6.0.3 types the\nloop variable of a for await over AsyncIterable<string[]> |\nIterable<string[]> as any once it has checked an async generator\nfunction that is passed as that union, as a test of serializeHdtStrings\ndoes. Which of the two it checks first depends on the order in which\nESLint lints files, so lint failed in 2 of 8 random orders, and in 3 of\n4 runs that lint that test and then serializeHdt.ts. A file of 7 lines\nreproduces it with the TypeScript API alone.\n\nIterating the batches as AsyncIterable<string[]> gives string[] in any\norder, and for await still iterates sync iterables. Lint passed in all\nof 20 random orders with this change, including the 2 that failed.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T16:10:49Z",
          "tree_id": "ac7879cf2dd203a766980033958bd6334492ee42",
          "url": "https://github.com/rubensworks/hdt.js/commit/861a3f08e24437fc2d3418b139e453ef69a82bd4"
        },
        "date": 1798215901697,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1018.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1243,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 283.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 84.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.936,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.114,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.042,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.019,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.058,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.782,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 52.125,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.202,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1592.38,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.828,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.913,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.965,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.641,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 128.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 334.6,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 967,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1350.2,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "d26f0076ab11309aea1785b83adbb0b08d1f0685",
          "message": "Support reading and creating HDT files in parallel threads (#16)",
          "timestamp": "2026-12-26T11:48:20+01:00",
          "tree_id": "91e29da1e5e00e18e04357224da6be1a987a4824",
          "url": "https://github.com/rubensworks/hdt.js/commit/d26f0076ab11309aea1785b83adbb0b08d1f0685"
        },
        "date": 1798282204628,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1364,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1532.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 353.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 116.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.277,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.955,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.965,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 48.147,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 23.352,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.88,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.494,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.115,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2056.994,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.745,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.818,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.778,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.053,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 164.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 351.4,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 984.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1733.1,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "da22b2689b02da6f63925d6b98fc0b61be815167",
          "message": "Implement getBindingsBatch (#19)\n\nQuery engines look up many bound patterns in index nested-loop joins.\nThese can now be batched together.",
          "timestamp": "2026-12-27T08:44:11+01:00",
          "tree_id": "ab6d3d7e3419275a2f7406afa9957237a7b74e18",
          "url": "https://github.com/rubensworks/hdt.js/commit/da22b2689b02da6f63925d6b98fc0b61be815167"
        },
        "date": 1798357561200,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1227.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1534.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 362,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 114.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 140.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.269,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.274,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.241,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.361,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.188,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.577,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 82.167,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 40.256,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2132.078,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.689,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.579,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.018,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.97,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 146.6,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 345.2,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 973.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1665,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "316559e2c8f56ca5d043b7d4d5fa038b6358f85b",
          "message": "Document how to use rank directories of files on other servers (#22)",
          "timestamp": "2026-12-28T14:00:10+01:00",
          "tree_id": "6c03cef0c5da936d737a9893634ec9396e0d86a1",
          "url": "https://github.com/rubensworks/hdt.js/commit/316559e2c8f56ca5d043b7d4d5fa038b6358f85b"
        },
        "date": 1798462919081,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1240.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1538.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 377,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 113.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 121.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.915,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.28,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.377,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.578,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.262,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.223,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 62.316,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.891,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2181.6,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.711,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.27,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.046,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.864,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 148.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 335.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 972.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1746,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "cd8da56edf44154c1bec9b886b24a3d2c6b488cc",
          "message": "Count distinct objects of each predicate when first needed (#25)\n\nThe first count of the distinct objects of a predicate scanned the\nwhole object index, to count them for all predicates.",
          "timestamp": "2026-12-28T14:03:11+01:00",
          "tree_id": "99cca09f23950ac83d1ddafcb76c3b909e5019f4",
          "url": "https://github.com/rubensworks/hdt.js/commit/cd8da56edf44154c1bec9b886b24a3d2c6b488cc"
        },
        "date": 1798463119940,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1324.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1654.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 384.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 120.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 124.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.157,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.738,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 54.378,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 49.12,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.622,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.845,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 69.529,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.005,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2183.186,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.435,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.742,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.994,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.949,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 196.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 45.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 345.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 987.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1844.4,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "0efa8b3af29ae5fe7db3fd4faae82ef8b46e4d9c",
          "message": "Allow encoded terms to be returned from match methods (#20)\n\nThis allows engines such as Comunica to work with encoded terms,\nwhich avoids dictionary decodings, which can sometimes get expensive,\nespecially when HDT files are requested over HTTP.",
          "timestamp": "2026-12-28T14:36:16+01:00",
          "tree_id": "9a3f9fc1d26ace7e65a858f61077d80e1f85730b",
          "url": "https://github.com/rubensworks/hdt.js/commit/0efa8b3af29ae5fe7db3fd4faae82ef8b46e4d9c"
        },
        "date": 1798465055171,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 771.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 874.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 192,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 64.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 82.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.854,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.733,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 27.626,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.288,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.015,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 5.415,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 53.995,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.045,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1219.296,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.949,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.229,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.005,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.253,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 115.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 24.8,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 8,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 328.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 129,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 959.5,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1076.2,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "f7c9e104a82817a9cc9593e824791069a5f11d9b",
          "message": "Optimize distinct subjects and objects of predicates in a counts file (#26)\n\nThis makes it so that these counts only need to be computed once.",
          "timestamp": "2026-12-28T15:33:37+01:00",
          "tree_id": "5c4e1557eda94d8b4a09bd40f72e7342f183184e",
          "url": "https://github.com/rubensworks/hdt.js/commit/f7c9e104a82817a9cc9593e824791069a5f11d9b"
        },
        "date": 1798468518378,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 947.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1218,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 303.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 109.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.819,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.139,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.422,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.049,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.924,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.358,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.95,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 30.389,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1772.114,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.392,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.102,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.614,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.611,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 141.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 33.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 331.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 960.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1352.8,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "46c50b95278b75fd07ba780c1105afd7e3289859",
          "message": "0.1.0",
          "timestamp": "2026-12-28T15:55:22+01:00",
          "tree_id": "c2993c00e7c25d9497aad8cc6fc98126eb99cade",
          "url": "https://github.com/rubensworks/hdt.js/commit/46c50b95278b75fd07ba780c1105afd7e3289859"
        },
        "date": 1798469898257,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 909.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1141.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 262.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 83.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.498,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.912,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.388,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.94,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.108,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.653,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 68.502,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 30.336,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1502.196,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.423,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.009,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.295,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.448,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 135.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 31.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 330.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 962.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1199.4,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "cf529ebf7a0423c253f13a095505f51c4b07d411",
          "message": "Handle auxiliary HDT files at URLs with a query string (#27)",
          "timestamp": "2026-12-28T19:36:26+01:00",
          "tree_id": "7e1d4cc717df67af1759c84cbd5752de240bd360",
          "url": "https://github.com/rubensworks/hdt.js/commit/cf529ebf7a0423c253f13a095505f51c4b07d411"
        },
        "date": 1798483094991,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1028.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1310.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 273.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 87.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 131.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.771,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.542,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.75,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.51,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.966,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.488,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 54.182,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.213,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1594.367,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.179,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.941,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.006,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.717,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 155.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 34.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 332.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 973.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1483,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "bba4c1d9b7e5cc32a4315e86678c77b595961ed8",
          "message": "Fix chunks of inputs being kept in memory during generation (#29)",
          "timestamp": "2026-12-29T07:14:14+01:00",
          "tree_id": "120bd3159f16902af64d20f3cf92989b294683b9",
          "url": "https://github.com/rubensworks/hdt.js/commit/bba4c1d9b7e5cc32a4315e86678c77b595961ed8"
        },
        "date": 1798524935296,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 830.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 976.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 193.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 64.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 76.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.047,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.271,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.37,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 24.904,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.163,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.366,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 52.545,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.603,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1198.215,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.756,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.931,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.831,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.184,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 111.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 24.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 326.5,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 956.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1011.8,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "221fa0d1594a361f8aed57cc3f40e82b69ea0ed1",
          "message": "0.1.1",
          "timestamp": "2026-12-29T07:16:06+01:00",
          "tree_id": "6db33bd36718de249f27f81e687bf4c4cb5c4330",
          "url": "https://github.com/rubensworks/hdt.js/commit/221fa0d1594a361f8aed57cc3f40e82b69ea0ed1"
        },
        "date": 1798525176210,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1338.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1638.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 355.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 114.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.777,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.582,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.326,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.499,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.685,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.24,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 62.161,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 29.093,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2116.375,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.186,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.097,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.074,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.935,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 179.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 40.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 334.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 962.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1586.9,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "e4e9c1cf713fff03f5644822a9e87d2b37d275ac",
          "message": "Read compressed files and standard input in parallel threads (#30)",
          "timestamp": "2026-12-29T14:15:17+01:00",
          "tree_id": "3aa7a0c894c8d4eb112b6684e9a159a0aef5b5a0",
          "url": "https://github.com/rubensworks/hdt.js/commit/e4e9c1cf713fff03f5644822a9e87d2b37d275ac"
        },
        "date": 1798550204085,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 966,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1043.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 202.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 65.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 79.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.691,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.588,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.607,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.477,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.295,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.666,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 56.921,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.887,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1288.135,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.53,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.698,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.126,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.268,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 120.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 26.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 328.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 963.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1062.8,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "b7b0780c3174f437580738df925642efad92d5a9",
          "message": "Optionally skip invalid index, ranks and counts files with a warning (#28)",
          "timestamp": "2026-12-29T14:16:05+01:00",
          "tree_id": "0689cc2334b14b96e92986954d6a4aa28ea94d0a",
          "url": "https://github.com/rubensworks/hdt.js/commit/b7b0780c3174f437580738df925642efad92d5a9"
        },
        "date": 1798550282650,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1492.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1786.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 384.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 128.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 126.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.128,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.935,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.087,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.576,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.246,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 10.556,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 65.822,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.28,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2182.739,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.059,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.476,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.149,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.934,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 190.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 44.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 337.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 973.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1703.2,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "18b05d132bcb90d75ec057ff2bb6b8dbc3c62aa2",
          "message": "Default creation threads to the CPU limit when inside of a container (#31)",
          "timestamp": "2026-12-29T14:31:04+01:00",
          "tree_id": "535ded701af34bc179f07a8278a72fd063695b33",
          "url": "https://github.com/rubensworks/hdt.js/commit/18b05d132bcb90d75ec057ff2bb6b8dbc3c62aa2"
        },
        "date": 1798551153135,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 903.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 957.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 189.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 69,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 72.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.5,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.932,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.779,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 24.874,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.476,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.485,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.352,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.021,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1364.392,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.459,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.339,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.9,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.187,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 114.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 24.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 329.8,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 959.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1055.5,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "79cfb89e750a682944d95bfe3e7e4ffed8f37a2b",
          "message": "Cap the young generation of create workers (#32)\n\nThis reduces memory usage when multiple threads are enabled.",
          "timestamp": "2026-12-30T14:27:44+01:00",
          "tree_id": "a427441de1c8820fbb64768312b49bd715f10510",
          "url": "https://github.com/rubensworks/hdt.js/commit/79cfb89e750a682944d95bfe3e7e4ffed8f37a2b"
        },
        "date": 1798637349632,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 955.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1027.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 198.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 69.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 75.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.245,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.046,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.902,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.511,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.062,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.242,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 55.602,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.899,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1204.994,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.025,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.501,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.082,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.196,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 119.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 25.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 327.1,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 962.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1011.5,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "7930fe5b178ad123d4aa1e5bc9dbf8b00ade164a",
          "message": "Touch and pin pages in consecutive ranges only once (#34)",
          "timestamp": "2026-12-30T14:32:31+01:00",
          "tree_id": "5303fe6354cda064757dc5bc717b2d067ab0b29d",
          "url": "https://github.com/rubensworks/hdt.js/commit/7930fe5b178ad123d4aa1e5bc9dbf8b00ade164a"
        },
        "date": 1798637652253,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1136.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1320.9,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 280.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 80.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 106.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.225,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.365,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.929,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.847,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.861,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.104,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.233,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 21.872,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1588.188,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.374,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.349,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.563,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.691,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 118,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 21.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 52,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6820056,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 335.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 973.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1339.6,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "1b000315785c3ac68db04bb84cfe1679782fa634",
          "message": "Reduce HDT files by writing object ids with the bits of the largest object id (#35)",
          "timestamp": "2026-12-30T14:34:54+01:00",
          "tree_id": "35043b3b98a8a470bdbb52d6d8ba11fc9a875ce2",
          "url": "https://github.com/rubensworks/hdt.js/commit/1b000315785c3ac68db04bb84cfe1679782fa634"
        },
        "date": 1798637775935,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 840.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 927.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 188.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 60.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 72.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.793,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.472,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 25.66,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 23.808,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.122,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 5.374,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.05,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 21.22,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1192.619,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.644,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.084,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.056,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.147,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 78.9,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 315.1,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 957.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 955.7,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "4758922074a0d4033e226071eea1b540f5bd4af4",
          "message": "First sort triples by subject, and then sort triples per subject (#33)\n\nThis is 9% faster and requires 17% less memory.",
          "timestamp": "2026-12-30T16:09:27+01:00",
          "tree_id": "ea0d96c639aabe32e32d58a4ef96939c2073bd39",
          "url": "https://github.com/rubensworks/hdt.js/commit/4758922074a0d4033e226071eea1b540f5bd4af4"
        },
        "date": 1798643467730,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1053.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1336.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 284.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 109.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.259,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.473,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.761,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.858,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.572,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.482,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 72.689,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 32.701,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1595.64,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 10.103,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.93,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.823,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.713,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 116.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 22.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 320.6,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 967.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1263,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "967c96ed17ba548d8ee525c88b3613c8da357841",
          "message": "Skip synchronizing dataset directories on Windows (#40)\n\nWindows refuses to flush a directory with EPERM, so creating or updating\na dataset failed there.",
          "timestamp": "2026-12-31T07:32:44+01:00",
          "tree_id": "1de231cd39fb30bc48a1f0b5d4d814b6086d61b1",
          "url": "https://github.com/rubensworks/hdt.js/commit/967c96ed17ba548d8ee525c88b3613c8da357841"
        },
        "date": 1798698846721,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 833.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 997.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 191.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 70.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 81.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.558,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.776,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 27.903,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 25.611,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.113,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.192,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 55.3,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.992,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1265.2,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.347,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.353,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.169,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.205,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 83,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 318.6,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 964.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 991.9,
            "unit": "ms"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "f4e6ffb6a51bfc0f521bf55678afb20a35086639",
          "message": "Reduce peak memory usage by storing term strings as UTF-8 bytes in buffers (#36)",
          "timestamp": "2026-12-31T07:48:22+01:00",
          "tree_id": "35a3e37b76156e3d0b0df5e8debdb91100805fbb",
          "url": "https://github.com/rubensworks/hdt.js/commit/f4e6ffb6a51bfc0f521bf55678afb20a35086639"
        },
        "date": 1798699805220,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 928.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1210.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 286.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 142.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.642,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.4,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.355,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 38.119,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.208,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.622,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 52.933,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.9,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1599.859,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.66,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.131,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.917,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.754,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 116.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 24.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 328.8,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 976.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1272.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 270.9,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 998.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 143,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "4bf5fa3cae40880110df949ce298f8bbed9b4b70",
          "message": "Optimize scans by decoding terms in a single pass (#38)",
          "timestamp": "2026-12-31T07:53:49+01:00",
          "tree_id": "543901468ec62f257548fa2ad321ecafe3ad6412",
          "url": "https://github.com/rubensworks/hdt.js/commit/4bf5fa3cae40880110df949ce298f8bbed9b4b70"
        },
        "date": 1798700114204,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 752.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 981.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 266.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 90.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 109.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.157,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.897,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 33.648,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 30.964,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.272,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 58.5,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 154.3,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 153.7,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.565,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 45.006,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.091,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1567.009,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.095,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.464,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.443,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.454,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 107.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 20.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 324,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 963.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1103.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 292.6,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 890.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 146.8,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "24a347ec77f3a959cbce2d879b325a2c33dd95c8",
          "message": "Share page cache between local documents (#39)\n\nThis improves performance of large documents,\nat the cost of slightly higher peak memory usage.",
          "timestamp": "2026-12-31T08:01:51+01:00",
          "tree_id": "7c4d756f46a290b915622d5c1cbbe7ffd08801d3",
          "url": "https://github.com/rubensworks/hdt.js/commit/24a347ec77f3a959cbce2d879b325a2c33dd95c8"
        },
        "date": 1798700618460,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 948.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1189.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 276.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.2,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 100.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.583,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.865,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 35.757,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 32.66,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.126,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 60.6,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 163,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 157.6,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.505,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.547,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.457,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1629.057,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.545,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.393,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.282,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.729,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 114.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 22.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 332,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 989.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1288.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 283.9,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1019.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 133.3,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "f35444829b4e2f2428a4d2842e1fc288abed5a3a",
          "message": "Collect terms and triples of worker threads in shared memory (#37)",
          "timestamp": "2026-12-31T10:06:18+01:00",
          "tree_id": "bfa999b1a0d2c1956191ab2af3453f0d668de06d",
          "url": "https://github.com/rubensworks/hdt.js/commit/f35444829b4e2f2428a4d2842e1fc288abed5a3a"
        },
        "date": 1798708092408,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1098.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1508.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 379.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 116.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 125.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.362,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.712,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.15,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.858,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.486,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 75.7,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 207.4,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 183.7,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 12.116,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 53.178,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.055,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2181.184,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.653,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.59,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.317,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.888,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 138.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 27.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 324.9,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 969.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1312.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 226.4,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1201.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 153.5,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "ruben.taelman@ugent.be",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "distinct": true,
          "id": "24c9ca659e7cb15b96cd47a6ade83305e820a7e9",
          "message": "0.2.0",
          "timestamp": "2026-12-31T10:08:59+01:00",
          "tree_id": "4165f6736e061c864a97eeaf70b0e392980ad697",
          "url": "https://github.com/rubensworks/hdt.js/commit/24c9ca659e7cb15b96cd47a6ade83305e820a7e9"
        },
        "date": 1798708344069,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1179,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1554.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 390,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 131,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.346,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.428,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 41.532,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 39.687,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.901,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 77,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 209.5,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 189.2,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 8.794,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 57.208,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.346,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2196.149,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.153,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.326,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.133,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.039,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 141.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 27.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 330.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 989.5,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1365,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.8,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1299.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 156.5,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "63d1d0e1bd003a5e83e2be3bfcf0730a21f2dec1",
          "message": "Add performance comparison with other HDT implementations (#41)",
          "timestamp": "2026-12-31T13:35:20+01:00",
          "tree_id": "b8b51fba65b5583927009d5e07af999ea7d4c993",
          "url": "https://github.com/rubensworks/hdt.js/commit/63d1d0e1bd003a5e83e2be3bfcf0730a21f2dec1"
        },
        "date": 1798720635043,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 848.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1141.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 328.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 102.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.4,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.938,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.691,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.992,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.942,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.033,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 65.9,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 181,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 150,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 8.809,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 50.076,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 24.758,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1956.04,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.582,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.411,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.889,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.964,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 118,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 23.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 323.3,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 971.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1144.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 229.5,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1008.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 151,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "ff668840778ee4b278e73b837e11f426fc8eb0d2",
          "message": "Fix the date in the test of chunks written from shared memory (#42)",
          "timestamp": "2026-12-31T13:59:21+01:00",
          "tree_id": "0094ec82b5eaa9aef1be5c8d796f14137f690059",
          "url": "https://github.com/rubensworks/hdt.js/commit/ff668840778ee4b278e73b837e11f426fc8eb0d2"
        },
        "date": 1798722038418,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 613.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 807,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 185.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 64.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 73.5,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.351,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.609,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 22.218,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 20.023,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.674,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 38.5,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 103.8,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 108.8,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.625,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 29.268,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 15.398,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1325.966,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 4.283,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 1.991,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.717,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.147,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 78.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 15,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 315.1,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 957.2,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 771.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 229.7,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 641.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 152,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "220d62179284dd5e4a802801ce6a29a90329bec2",
          "message": "Re-read the length of shared buffers to avoid race conditions (#46)",
          "timestamp": "2027-01-01T09:30:18+01:00",
          "tree_id": "4157e919e78c8df5f80e0f88d479d9d55b8d1c1e",
          "url": "https://github.com/rubensworks/hdt.js/commit/220d62179284dd5e4a802801ce6a29a90329bec2"
        },
        "date": 1798792305650,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 751.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1074.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 301.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 100.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.502,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.402,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 34.332,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 31.488,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.14,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 62.1,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 169.9,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 150.1,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.404,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 46.012,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.965,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1719.822,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.204,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.169,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.871,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.545,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 111.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 21.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 322.7,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 960.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 997.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.1,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 912.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 160.1,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "23fb23afcd50d989c449fbab04f613dcec7b0d65",
          "message": "Optimize rank+select of bitmaps using blocks of 8 words (#43)\n\nThis avoids binary searching over the counts of every word.",
          "timestamp": "2027-01-01T09:36:23+01:00",
          "tree_id": "88b4b49903909d1a02a43f1fbf1d4cc0386e0e78",
          "url": "https://github.com/rubensworks/hdt.js/commit/23fb23afcd50d989c449fbab04f613dcec7b0d65"
        },
        "date": 1798792685755,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1134.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1524.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 366.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 111.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 125,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.81,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.006,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.975,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.778,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.721,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 71.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 208.1,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 184,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.694,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 55.088,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.595,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1507.031,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.08,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.498,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.753,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.772,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 116.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 23.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 328.4,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 971.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1317.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 228.7,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1239.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 150.8,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "5ce737131fa6b754b63b4d708b4211b68ad344e4",
          "message": "Pin loaded pages of arrays directly, and binary search loaded ranges without steps (#44)",
          "timestamp": "2027-01-01T09:37:36+01:00",
          "tree_id": "221f6396a5a346d740a21288143b245a26c9ce08",
          "url": "https://github.com/rubensworks/hdt.js/commit/5ce737131fa6b754b63b4d708b4211b68ad344e4"
        },
        "date": 1798792732281,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 642,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 804.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 175.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 60.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 80.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.542,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.011,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 20.022,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 20.345,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 10.363,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 36.7,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 105.2,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 99.6,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 5.001,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 41.028,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 13.197,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 804.172,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.085,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.153,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.849,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.052,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 54.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 13.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 316,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 956.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.1,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 781,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 239.8,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 678.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 149.5,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "b98cbfa22ea42821f13e98411f2376117efaa9c0",
          "message": "Decode triples of small subject results in one go (#45)",
          "timestamp": "2027-01-01T09:39:01+01:00",
          "tree_id": "1c98dd4fecb548820b76466ad3d8b70fb41ce677",
          "url": "https://github.com/rubensworks/hdt.js/commit/b98cbfa22ea42821f13e98411f2376117efaa9c0"
        },
        "date": 1798792837826,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 704.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 955,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 249.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 81.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 4.887,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.253,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.399,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 27.171,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 12.031,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 46.7,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 142.6,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 126,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 6.074,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 44.044,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 16.871,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1101.019,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 5.376,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.101,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.892,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.289,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 67,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 17.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.1,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 324.8,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 970.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 896.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 232.9,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 845.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 151,
            "unit": "MiB"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "rubensworks@users.noreply.github.com",
            "name": "Ruben Taelman",
            "username": "rubensworks"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "50d8fa2239e9ed5390377e063d9ca273331dc527",
          "message": "Rerun the lookups and opening times of the comparison on the current master (#49)",
          "timestamp": "2027-01-01T13:25:22+01:00",
          "tree_id": "7a6ee722aeb580b7a4afa0bc193f1c6872a4d9db",
          "url": "https://github.com/rubensworks/hdt.js/commit/50d8fa2239e9ed5390377e063d9ca273331dc527"
        },
        "date": 1798806420144,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1122.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1504.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 352.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 111,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 126.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.732,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.898,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 37.209,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.302,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.062,
            "unit": "us"
          },
          {
            "name": "scan ?P?, 375k quads",
            "value": 67.8,
            "unit": "ms"
          },
          {
            "name": "scan ???, 1M quads",
            "value": 206.4,
            "unit": "ms"
          },
          {
            "name": "bindings ?P?, 375k",
            "value": 179.4,
            "unit": "ms"
          },
          {
            "name": "bindings SP?",
            "value": 7.693,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 57.221,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 21.435,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1545.557,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.544,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.543,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.044,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.833,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 88.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 21.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate, with a counts file",
            "value": 0.2,
            "unit": "ms"
          },
          {
            "name": "open over HTTP: requests",
            "value": 9,
            "unit": "requests"
          },
          {
            "name": "open over HTTP: bytes",
            "value": 241014,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP: requests",
            "value": 51,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP: bytes",
            "value": 6678664,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP, 10 ms per request",
            "value": 328.1,
            "unit": "ms"
          },
          {
            "name": "60 patterns over HTTP with small pages: requests",
            "value": 130,
            "unit": "requests"
          },
          {
            "name": "60 patterns over HTTP with small pages: bytes",
            "value": 1833624,
            "unit": "bytes"
          },
          {
            "name": "60 patterns over HTTP with small pages, 10 ms per request",
            "value": 974.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1330.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 224.9,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1215.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 147.9,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}