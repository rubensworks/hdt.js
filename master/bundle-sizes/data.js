window.BENCHMARK_DATA = {
  "lastUpdate": 1798806418893,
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
          "distinct": false,
          "id": "fa8fa325b3b19a58cf62b2694b54da009ab2a748",
          "message": "Track performance and bundle sizes in CI\n\nLike Comunica, CI now keeps a history of performance and bundle sizes\nwith github-action-benchmark, which alerts on regressions, and compares\npull requests with their base commit in a comment. CodSpeed, the only\nperformance check so far, needs a token for private repositories, and\nits simulated benchmarks of the test files keep no history.\n\n- perf/scale.ts times writing, merging, indexing, opening, searching and\n  updating a generated dataset of a million triples, in about 15 s.\n  Shared machines vary between runs (by up to 25% here), so CI takes the\n  best of 2 runs, and alerts above 150%.\n- test/browser/sizes.js bundles the packed package with webpack and vite,\n  importing everything, or only HdtDocument, and measures the minified\n  and gzipped sizes: 164-167 kB and 49-50 kB. Both imports are equally\n  large, since bundlers can not leave out parts of a CommonJS package.\n  Sizes are deterministic, so CI alerts above 102%.\n- Pull requests measure their base commit with these scripts in the same\n  job, and update one comment per comparison.\n- Results are stored per branch on the gh-pages branch of this\n  repository, which CI creates if needed, by one job, so that two jobs\n  do not push at the same time.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T08:34:02Z",
          "tree_id": "18d8faf72428788ff377111ea4cd9b57c5460e52",
          "url": "https://github.com/rubensworks/hdt.js/commit/fa8fa325b3b19a58cf62b2694b54da009ab2a748"
        },
        "date": 1794732883564,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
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
          "id": "93595f0ed841c30eef295b0f146187de4acc8cce",
          "message": "Document what JavaScript lacks to match hdt-cpp\n\nThe remaining gaps with hdt-cpp come from what JavaScript can not do,\nrather than from the algorithms, which are the same. This lists them\nwith the measurements behind them:\n\n- Memory-mapped files: the mmap branch, with a native addon, made\n  WDBench lookups take 20-32 µs instead of 185-259 µs per subject once\n  the working set exceeded the page cache of hdt.js, with 0.34 GB of\n  private memory instead of 1.06 GB.\n- Fast comparison of bytes: over contiguous copies of the dictionary\n  sections of WatDiv 100, BSBM 10k and WDBench, string-to-id with the\n  same search as hdt.js took 0.65-1.27 µs against 0.2-0.6 µs for\n  hdt-cpp, and comparing with Buffer.compare made it 1.5 to 3 times\n  slower than comparing bytes in JavaScript.\n- Bit counting: the WebAssembly popcount that counts bitmaps at open\n  was measured 4 times faster than the JavaScript loop.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T11:01:24Z",
          "tree_id": "b0bb39a282275c9b772f51bee07d65a4ce6da465",
          "url": "https://github.com/rubensworks/hdt.js/commit/93595f0ed841c30eef295b0f146187de4acc8cce"
        },
        "date": 1794740578709,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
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
        "date": 1797256964448,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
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
          "id": "a6fd146faf84352c6c8d2e708e492a8dc7bb3e52",
          "message": "Correct the doc comments of page sizes and the cache limit\n\nIPage.size was documented as the number of pages in its buffer, but\nPagedRegion sets it to the byte length of the buffer, which PageCache\nadds to its count of bytes.\n\nmaxBytes was documented as the limit on the bytes of unpinned pages,\nbut the count it is compared with includes pinned pages, which eviction\nskips, so pinned pages can take the cache over the limit.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T06:20:05Z",
          "tree_id": "833215065e254598a0720a4b1ba08b6d96464b50",
          "url": "https://github.com/rubensworks/hdt.js/commit/a6fd146faf84352c6c8d2e708e492a8dc7bb3e52"
        },
        "date": 1797920511654,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
            "unit": "bytes"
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
        "date": 1797922733527,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163786,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48689,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167368,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50403,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163813,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48699,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167220,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50325,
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
          "distinct": false,
          "id": "713314e2e0572d86a35509d19f2f847f95b051c4",
          "message": "Test estimated cardinalities without an index\n\nThese tests come from the pull request that added countQuadsCardinality\nnext to countTriples, which the rename makes redundant: counts of\npatterns with repeated variables, of named graphs, and of patterns that\nneed an index in a document that has none, which are estimates of all\ntriples. The README now also says that estimates are upper bounds, which\nholds for each of these cases.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:20:04Z",
          "tree_id": "0a0f76ea46a3a0b7ebc45f00e35ff3dce46b0c27",
          "url": "https://github.com/rubensworks/hdt.js/commit/713314e2e0572d86a35509d19f2f847f95b051c4"
        },
        "date": 1797924518723,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163536,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48673,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167126,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50386,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163563,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48683,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 166978,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50306,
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
          "distinct": false,
          "id": "ffa3cc439adf360430da0d4e41c50a34cfea02f3",
          "message": "Close the rank files of documents, and of documents that fail to open\n\nThe Node.js 26 tests crashed in CI with \"A FileHandle object was closed\nduring garbage collection\", which Node.js 26 made an error: twice for\nthe branch of the rename and once for bgp-evaluation, while master\npassed with the same commit. Each time, the handle was of the first\nsegment of a dataset, which a test of HdtDatasetSource opened with\nasynchronous reads and never closed.\n\nFiles that are not closed are closed by a FinalizationRegistry of\nByteSourceFile. Jest loads modules once per test file, so once a test\nfile is done, its registry can be garbage collected along with the\nhandles it holds, which Node.js then closes itself, failing whichever\ntest file runs next in the same worker. Besides tests that did not close\ntheir documents, there were two causes in the library:\n\n- close did not close the sources of rank directories.\n- fromFile did not close the files it opened if opening failed, such as\n  for a corrupt rank directory.\n\nNow close closes them, fromFile closes its files when it fails, and the\ntests of HdtDatasetSource and of paged documents close what they open.\nListing the open files of the process after each test file shows that\nthose tests no longer leave any open. Other tests still leave\nsynchronous descriptors open, which Node.js does not close itself.\n\nThis is commit 8175c74 of the bgp-evaluation branch, without a test of\nranks files over HTTP that only exists there.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T07:39:12Z",
          "tree_id": "193b701fa1b7208b32d67889ac09df3d79cb0a48",
          "url": "https://github.com/rubensworks/hdt.js/commit/ffa3cc439adf360430da0d4e41c50a34cfea02f3"
        },
        "date": 1797926604575,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "id": "c3a7a6e5778eb1cfd857f484f3ced2c0550c9443",
          "message": "Document the format and purpose of rank directories\n\nThe README tells how to write and use .ranks files, but not what they\ncontain, why paged bitmaps need them, or when they are ignored, which\nwas only in the doc comments of RankDirectory and PagedBitmap.\n\ndocs/ranks.md now explains why paged bitmaps would otherwise be read\nonce when opening, what that saves (6.6 GB in about 3 minutes against 2\nto 3 seconds for LOD-a-lot over HTTP, and 1.89 MB against 236 KB for\nWatDiv with a residentSize of 64 KiB), which files and methods are\ninvolved, the byte layout, how directories are validated against their\nbitmaps, and the decoded rank directory of test/assets/synthetic.hdt,\nwhich equals what serializeRanks produces for it. The README links to it.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:10:33Z",
          "tree_id": "7d16d992998f84b8e8ba1640a137e0dd4e159a3f",
          "url": "https://github.com/rubensworks/hdt.js/commit/c3a7a6e5778eb1cfd857f484f3ced2c0550c9443"
        },
        "date": 1797934347604,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "distinct": false,
          "id": "25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c",
          "message": "Show how a rank directory helps to look up a triple pattern\n\nThe ranks documentation said what rank directories contain, but not how\na search uses them. It now follows the pattern of one WatDiv subject\nthrough bitmaps Y and Z: the directory locates the superblock that holds\nthe wanted one, so only 8 KiB of each bitmap is read, instead of\ncounting the ones before it. The numbers come from the WatDiv file and\nits rank directory. It also says that rank directories contain only\ncounts, so they can always be generated again.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:15:29Z",
          "tree_id": "7399fd766d32349042a8e38c6aee433a09fbf5a3",
          "url": "https://github.com/rubensworks/hdt.js/commit/25bacb1aba5c2d1a5d774e44ce67b8ad82c3cc1c"
        },
        "date": 1797934819520,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "id": "fd218e7349a5a10a523a880df186b284942aa0b4",
          "message": "Explain rank and select with a small bitmap\n\nThe ranks documentation defined rank and select in one sentence, which\ndoes not show why HDT needs them. It now shows sequence Y and bitmap Y\nof three subjects, how select leads from a subject to the positions of\nits predicates, how rank leads from a position back to its subject, and\nthat bitmap Z does the same for objects, before explaining that both\ncount ones and so need the counts that rank directories store.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:31:24Z",
          "tree_id": "99fa15d5d3b32751394cb942b0bb9c94b66fd3ef",
          "url": "https://github.com/rubensworks/hdt.js/commit/fd218e7349a5a10a523a880df186b284942aa0b4"
        },
        "date": 1797935573660,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "distinct": false,
          "id": "92f5e1e6921ccc6f71afbcac08c89228f7350014",
          "message": "Limit the retries of the test of conflicting commits\n\nThe test of commits of generations that another writer committed hides\nthe other commit from the first writer, so each retry conflicts again.\nWith the default of 50 retries and their random back-off, the failing\nupdate took 2.6 s of the test's 2.5 to 2.8 s on Node 26 locally, and it\nexceeded Jest's timeout of 5 s on a slower CI runner (Node 26 job of\nfd218e7, which only changed documentation). With 2 retries, the test\nstill covers retrying and giving up, and takes 85 ms. All 782 tests\npass with full coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T10:45:42Z",
          "tree_id": "bedfbc7a40c6569fdb1df7e89cba1c44f30b76c8",
          "url": "https://github.com/rubensworks/hdt.js/commit/92f5e1e6921ccc6f71afbcac08c89228f7350014"
        },
        "date": 1797937656695,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "distinct": false,
          "id": "73ece489fd19ab311151c56c4eeda671f6f53812",
          "message": "Alert on performance regressions beyond 3x after pushes\n\nAfter pushes, results are compared with the previous push to the same\nbranch, which usually ran on another shared CI machine. Across the 36\nconsecutive pairs of pushes stored since Nov 15, over all 23 branches,\n47 of the 432 values were more than 1.5x slower, 4 more than 2x, and\nnone more than 3x, the worst being 2.27x for generating an index in\nmemory. Commits that change no code, such as 92f5e1e, c3a7a6e and\n713314e, were alerted with 1.5x to 2.1x on all benchmarks. With 300%,\nnone of these would have been alerted, while regressions beyond about\n7x always are. Pull requests still compare with their base on the same\nmachine, which reports changes beyond 20%.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T12:18:30Z",
          "tree_id": "080b11facc6f348fa3c1e2e495753ead5f11ffa8",
          "url": "https://github.com/rubensworks/hdt.js/commit/73ece489fd19ab311151c56c4eeda671f6f53812"
        },
        "date": 1797947072912,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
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
        "date": 1797947568909,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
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
        "date": 1798009653759,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "id": "d5cba70efc2549ff797eeeb97792a09659bf3fec",
          "message": "Move the comment of HdtDocument back above its class\n\nThe comment of the class ended up above IHdtDocumentArgs when that\ninterface was added, so the class had no comment and the interface\nhad two.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T08:33:03Z",
          "tree_id": "36d9ccb94e313cf22da7c046e4edb5e147662824",
          "url": "https://github.com/rubensworks/hdt.js/commit/d5cba70efc2549ff797eeeb97792a09659bf3fec"
        },
        "date": 1798014875222,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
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
          "distinct": false,
          "id": "1b6727c66e85f0d5aa014e4bcef6aaab67bf9d4a",
          "message": "Remove and move doc comments that lost their code\n\nIn catHdt, the comment of isDeleted stayed behind when TripleDeletions.has\nreplaced it, which has the same comment. In SubjectOrderedSearch, the\ncomment of IKeyedBatch ended up above LazyBindings when that type was\ninserted between them.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T08:33:38Z",
          "tree_id": "e69431906e70727e2a8065d6b975e9988f9c7836",
          "url": "https://github.com/rubensworks/hdt.js/commit/1b6727c66e85f0d5aa014e4bcef6aaab67bf9d4a"
        },
        "date": 1798015206853,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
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
        "date": 1798028842271,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 174713,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51047,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 178180,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52911,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 174740,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51070,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 178033,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52832,
            "unit": "bytes"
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
        "date": 1798028938089,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 174713,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51047,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 178180,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52911,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 174740,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51070,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 178033,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52832,
            "unit": "bytes"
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
        "date": 1798029066827,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 175044,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51142,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 178501,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 52989,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 175071,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51164,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 178354,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52911,
            "unit": "bytes"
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
        "date": 1798080321759,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 175218,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51218,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 178679,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 53075,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 175245,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51241,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 178532,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 52999,
            "unit": "bytes"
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
        "date": 1798080972631,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 177586,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51683,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 181010,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 53612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 177613,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51705,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 180863,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 53530,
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
          "id": "28d6f738bb608f43cec91b8138f57f2f4f7679f7",
          "message": "Only alert on benchmark regressions after pushes to master\n\nResults are stored per branch, and a push is compared with the previous\nresult of its own branch. After master is merged into a branch, that\nprevious result predates master's changes, so they count as a\nregression. Merging master into faster-lookups (08e3d6d) was alerted as\n1.07 times larger bundles, which were the changes of master since the\nprevious push of that branch (44874b8). Pull requests already get a\ncomparison with their base commit in a comment.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T02:57:23Z",
          "tree_id": "edf733079f9b4aa139f2e085d3b07ec0d7a264f8",
          "url": "https://github.com/rubensworks/hdt.js/commit/28d6f738bb608f43cec91b8138f57f2f4f7679f7"
        },
        "date": 1798081144384,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 177586,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51683,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 181010,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 53612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 177613,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51705,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 180863,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 53530,
            "unit": "bytes"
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
        "date": 1798081513931,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 179147,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52057,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 182524,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54026,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 179174,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52078,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 182377,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 53943,
            "unit": "bytes"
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
        "date": 1798082518604,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 180225,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52284,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 183585,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54283,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 180252,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52304,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 183438,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 54200,
            "unit": "bytes"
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
        "date": 1798083251733,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 180716,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 52429,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 184052,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 54411,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 180743,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 52450,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 183904,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 54331,
            "unit": "bytes"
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
        "date": 1798089303907,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 188590,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 54881,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 191855,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 57023,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 188617,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 54901,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 191706,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 56931,
            "unit": "bytes"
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
        "date": 1798093447219,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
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
          "id": "cdc29f756917828d286c1398db4a1b891f7b0d1c",
          "message": "Only alert on bundle size jumps beyond 10% after pushes\n\nThe threshold of 102% alerted on b9f9618, which grew the bundles by 2.2%\nas intended, and as its pull request already reported. Pull requests\nreport their bundle sizes before they are merged, so the alert after a\npush only needs to catch jumps that nobody saw. The largest growth of\none commit on master so far is 6.7% (big-collections), followed by 4.4%\n(a92cab7) and 2.2% (b9f9618), none of which needs an alert.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T06:27:34Z",
          "tree_id": "3b092e0af384f03670e0868330663fcba32e202b",
          "url": "https://github.com/rubensworks/hdt.js/commit/cdc29f756917828d286c1398db4a1b891f7b0d1c"
        },
        "date": 1798093737380,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
            "unit": "bytes"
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
        "date": 1798096274441,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 192791,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56046,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 195981,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58277,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 192818,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 195832,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58187,
            "unit": "bytes"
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
        "date": 1798125568252,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194067,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56458,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 197233,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58691,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194094,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56480,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197084,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58603,
            "unit": "bytes"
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
        "date": 1798203837692,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194067,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56458,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 197233,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58691,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194094,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56480,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197084,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58603,
            "unit": "bytes"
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
        "date": 1798213820090,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194912,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56704,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198056,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56726,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197907,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58857,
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
          "id": "861a3f08e24437fc2d3418b139e453ef69a82bd4",
          "message": "Cast the batches of serializeHdtStrings to avoid a lint error by order\n\nLint of master failed in CI on the squash merge of #15, while the same\ntree passed in the CI of the pull request. TypeScript 6.0.3 types the\nloop variable of a for await over AsyncIterable<string[]> |\nIterable<string[]> as any once it has checked an async generator\nfunction that is passed as that union, as a test of serializeHdtStrings\ndoes. Which of the two it checks first depends on the order in which\nESLint lints files, so lint failed in 2 of 8 random orders, and in 3 of\n4 runs that lint that test and then serializeHdt.ts. A file of 7 lines\nreproduces it with the TypeScript API alone.\n\nIterating the batches as AsyncIterable<string[]> gives string[] in any\norder, and for await still iterates sync iterables. Lint passed in all\nof 20 random orders with this change, including the 2 that failed.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-25T16:10:49Z",
          "tree_id": "ac7879cf2dd203a766980033958bd6334492ee42",
          "url": "https://github.com/rubensworks/hdt.js/commit/861a3f08e24437fc2d3418b139e453ef69a82bd4"
        },
        "date": 1798215900222,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 194912,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56704,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198056,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 58944,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 194939,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56726,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 197907,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 58857,
            "unit": "bytes"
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
        "date": 1798282202946,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195199,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 56856,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198333,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59107,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195226,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 56878,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198184,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59021,
            "unit": "bytes"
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
        "date": 1798357559564,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
            "unit": "bytes"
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
        "date": 1798462916953,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 195785,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57039,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 198891,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59298,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 195812,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57061,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 198742,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59213,
            "unit": "bytes"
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
        "date": 1798463118045,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 196275,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 57134,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 199371,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 59404,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 196302,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 57155,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 199222,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 59317,
            "unit": "bytes"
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
        "date": 1798465053639,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 206204,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 59338,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 209024,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 61622,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 206231,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 59359,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 208880,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 61543,
            "unit": "bytes"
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
        "date": 1798468516772,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211243,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60853,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214068,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63096,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211270,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60875,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 213923,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63016,
            "unit": "bytes"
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
        "date": 1798469896074,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211243,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60853,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214068,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63096,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211270,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60875,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 213923,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63016,
            "unit": "bytes"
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
        "date": 1798483092560,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211443,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60923,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214270,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63169,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211470,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60946,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214125,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63091,
            "unit": "bytes"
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
        "date": 1798524933668,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211555,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60967,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214393,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63216,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211582,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60987,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214248,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63137,
            "unit": "bytes"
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
        "date": 1798525174135,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211555,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60967,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214393,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63216,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211582,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60987,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214248,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63137,
            "unit": "bytes"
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
        "date": 1798550202524,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211555,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 60967,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214393,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63216,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 211582,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 60987,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214248,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63137,
            "unit": "bytes"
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
        "date": 1798550280410,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212745,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61387,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215560,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63623,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212772,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61409,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215414,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63571,
            "unit": "bytes"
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
        "date": 1798551151358,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212745,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61387,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215560,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63623,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212772,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61409,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215414,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63571,
            "unit": "bytes"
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
        "date": 1798637347829,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212745,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61387,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215560,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63623,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212772,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61409,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215414,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63571,
            "unit": "bytes"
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
        "date": 1798637650089,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212776,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61397,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215587,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63632,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212803,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61419,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215441,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63581,
            "unit": "bytes"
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
        "date": 1798637773202,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 211993,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61143,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 214826,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63351,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61168,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 214680,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63300,
            "unit": "bytes"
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
        "date": 1798643465867,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212808,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61385,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215642,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63593,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212835,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215496,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63540,
            "unit": "bytes"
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
        "date": 1798698844640,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 212808,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61385,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 215642,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63593,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 212835,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61406,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 215496,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63540,
            "unit": "bytes"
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
        "date": 1798699803709,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216287,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62510,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219131,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64698,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216314,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62532,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 218985,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64643,
            "unit": "bytes"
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
        "date": 1798700112670,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216959,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62698,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219789,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64886,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216986,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62719,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219643,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64829,
            "unit": "bytes"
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
        "date": 1798700616657,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217736,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62958,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220554,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65031,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217763,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62980,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220411,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64980,
            "unit": "bytes"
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
        "date": 1798708090336,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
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
        "date": 1798708341915,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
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
        "date": 1798720633342,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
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
        "date": 1798722036536,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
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
        "date": 1798792303937,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217876,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62998,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220690,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65073,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217903,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63020,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220547,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65021,
            "unit": "bytes"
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
        "date": 1798792684205,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217853,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63065,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220666,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65156,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217880,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63087,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220523,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65110,
            "unit": "bytes"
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
        "date": 1798792730497,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 218664,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63350,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 221446,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65422,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 218691,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63372,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 221303,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65378,
            "unit": "bytes"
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
        "date": 1798792836377,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 220104,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63809,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 222838,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65893,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 220131,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63831,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 222695,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65850,
            "unit": "bytes"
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
        "date": 1798806418546,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 220104,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 63809,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 222838,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65893,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 220131,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 63831,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 222695,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 65850,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}