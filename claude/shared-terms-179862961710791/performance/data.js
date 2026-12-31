window.BENCHMARK_DATA = {
  "lastUpdate": 1798707681576,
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
          "id": "782bb644504d771d28373b896d676ddd60130533",
          "message": "Collect terms and triples of worker threads in shared memory\n\nWhen all inputs are N-Triples or N-Quads that workers read, the workers\nadd their terms and triples to one hash table and triple arrays in\nSharedArrayBuffers, so the dictionary and triples are built once\ninstead of from an HDT file per worker that is merged afterwards.\nOnce a generation of collected triples exceeds half of the memory\nbudget, another worker writes it to a chunk while the workers continue\nwith a second generation, and the chunks are merged at the end.\nInputs in other formats still use an HDT file per thread.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:05:32Z",
          "tree_id": "c9d3765039c7f4302affaee7be771334624ba542",
          "url": "https://github.com/rubensworks/hdt.js/commit/782bb644504d771d28373b896d676ddd60130533"
        },
        "date": 1798636147459,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 771.1,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 946,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 194.3,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 68.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 79.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.573,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.865,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 29.951,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.642,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.338,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.858,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.594,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.11,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1389.074,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.069,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.278,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.966,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.316,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 118.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 26,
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
            "value": 331.2,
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
            "value": 965.8,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 9.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 884.6,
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
          "id": "32a72d796a45568cd539d1b82ce46a4c427ab09f",
          "message": "Write a file per thread if shared memory cannot be reserved\n\nThe shared buffers reserve about 450 GiB of address space up front,\nwhich fails under a lower ulimit -v, so creation falls back to an HDT\nfile per thread then.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:10:57Z",
          "tree_id": "d5903b4c24b6b629f3ab8cd9211837175f0591fa",
          "url": "https://github.com/rubensworks/hdt.js/commit/32a72d796a45568cd539d1b82ce46a4c427ab09f"
        },
        "date": 1798636480628,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 931.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1216.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 281.8,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 91.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 111.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.172,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.074,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.903,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.949,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.589,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.054,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.725,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.273,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1594.39,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.057,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.122,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.85,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.651,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 148.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 34.6,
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
            "value": 335.6,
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
            "value": 11.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1097,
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
          "id": "d6a6e2c84ebf4b8eecada90c4580cf360e55857c",
          "message": "Fix a hang of workers that start once the first generation is full\n\nThe main thread counts each worker in the first generation until it\nreports to have left it, but a worker that started late began in the\ncurrent generation and never reported that, so the first generation\nwas never written, and workers waited forever once the next was full.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:22:02Z",
          "tree_id": "e931df9452e1ce8b1187154dc0ced3a9be3504de",
          "url": "https://github.com/rubensworks/hdt.js/commit/d6a6e2c84ebf4b8eecada90c4580cf360e55857c"
        },
        "date": 1798637152644,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 917.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1200.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 274.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 107.1,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.543,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.013,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.858,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.513,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.663,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.065,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 48.167,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.937,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1606.087,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.435,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.802,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.59,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.625,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 150.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 34.3,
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
            "value": 333.2,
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
            "value": 966.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 12.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1092.7,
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
          "id": "43e7cd3f854c3fb0b44cd7d0ea86486242ec8818",
          "message": "Fix lost writes to shared arrays that other threads were growing\n\nA thread that refreshed its views while another one grew the arrays of\nids, or of triples, one after another could get views of different\nlengths. It then checked only one of them before it wrote to all, and\ntyped arrays drop writes beyond their length, so a string lost its\noffset or hash and was added again, and a triple could lose a term.\nViews of the arrays now cover the length that all of them have.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:36:20Z",
          "tree_id": "af5a3251f929d2181218aaa0f2546d94b33eff8c",
          "url": "https://github.com/rubensworks/hdt.js/commit/43e7cd3f854c3fb0b44cd7d0ea86486242ec8818"
        },
        "date": 1798638001525,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 999.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1253.6,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 276.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 95.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 136.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.485,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.135,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 42.964,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.684,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.518,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.394,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 54.672,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 24.27,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1611.042,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.238,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.247,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.844,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.69,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 157.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 38,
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
            "value": 334.2,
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
            "value": 969.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 12,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1126.5,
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
          "id": "6fdaa7bb8573beac3700d61c1164b9bbf922b197",
          "message": "Merge term-arena into shared-terms\n\nBrings in master, with #32, #34 and #35. As #32 does for the workers\nthat write HDT files, the workers that collect into shared memory and\nthe one that writes their chunks get a young generation of 16 MiB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:59:17Z",
          "tree_id": "f0930c6b0a95009c895484c992e9cbeb3a3a28b5",
          "url": "https://github.com/rubensworks/hdt.js/commit/6fdaa7bb8573beac3700d61c1164b9bbf922b197"
        },
        "date": 1798639388004,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 881.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1190.8,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 304.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 98.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 109.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.811,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.734,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.411,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.449,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 16.95,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.505,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.125,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 29.417,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1779.66,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.546,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.805,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.485,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.738,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 110,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 22.4,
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
            "value": 323.1,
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
            "value": 961.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 11.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1128.7,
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
          "id": "145c6abfce3e17b363b9bb084c54222e1a61986a",
          "message": "Update the comparison of 4 threads with one in the README\n\nWith #32 from master, 4 threads write WatDiv 100 2.15 times as fast as\none (7.85 against 16.87 s) with 2% more memory (591 against 579 MiB).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T14:11:39Z",
          "tree_id": "c966d0111c24f33c334a7225d1d8aec6c8ecffb6",
          "url": "https://github.com/rubensworks/hdt.js/commit/145c6abfce3e17b363b9bb084c54222e1a61986a"
        },
        "date": 1798640119990,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 978.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1253.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 280.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 92.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 108,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.887,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.489,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 40.284,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 36.832,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.953,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.781,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 51.614,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 22.124,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1602.184,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.414,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.428,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.777,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.671,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 124.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 23.1,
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
            "value": 326.1,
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
            "value": 979.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 12.5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1103.1,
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
          "id": "7bd74148135cad6ee18419655ec7654d1d50c18f",
          "message": "Merge remote-tracking branch 'origin/claude/term-arena-17986253011693' into claude/shared-terms-179862961710791",
          "timestamp": "2026-12-30T17:00:38Z",
          "tree_id": "bc76fb5d3bd5137d559c92b51f8b133e521aa396",
          "url": "https://github.com/rubensworks/hdt.js/commit/7bd74148135cad6ee18419655ec7654d1d50c18f"
        },
        "date": 1798651278150,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1107.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1492.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 399.6,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 122.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.06,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.909,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 53.785,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 50.76,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 22.948,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.426,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 71.822,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 30.694,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2414.578,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.579,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 4.17,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.283,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 2.102,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 146.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 28.9,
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
            "value": 330.4,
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
            "value": 985.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1317.1,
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
          "id": "05939962e0322e7ccac2a167b4808bce531724f4",
          "message": "Update the speedup of 4 threads in the README\n\nOne thread got faster with the word-wise table of term-arena. On WatDiv\n100, 4 threads take 8.20 s against 15.23 s for one (medians of 3 runs),\nwith 576 against 567 MiB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T17:12:33Z",
          "tree_id": "624d37621b4721df9e37da1a01777e2fe138ec68",
          "url": "https://github.com/rubensworks/hdt.js/commit/05939962e0322e7ccac2a167b4808bce531724f4"
        },
        "date": 1798651301796,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 736,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 921.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 210,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 73.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 99,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.7,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.466,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.926,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 28.974,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.312,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 13.629,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.023,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 62.277,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.784,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1273.038,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.393,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.398,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.308,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.358,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 85.4,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 16,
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
            "value": 982.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 904.8,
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
          "id": "b27f3f7e6fb6ee74ed938dd9e8626d788bbee09f",
          "message": "Merge remote-tracking branch 'origin/claude/term-arena-17986253011693' into claude/shared-terms-179862961710791",
          "timestamp": "2026-12-30T20:48:33Z",
          "tree_id": "3143f4f53b1b8ed833a94ff90f235cb75ef0583a",
          "url": "https://github.com/rubensworks/hdt.js/commit/b27f3f7e6fb6ee74ed938dd9e8626d788bbee09f"
        },
        "date": 1798663832456,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 940.3,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1199.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 267,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 93.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 107.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.486,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.786,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.634,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 37.173,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.19,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.264,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 80.776,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 34.838,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1693.458,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 12.437,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.599,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.264,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.754,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 118,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 23.1,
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
            "value": 331.3,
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
            "value": 983.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.4,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1188.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1057,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 152.1,
            "unit": "MiB"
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
          "id": "a03516a969caa0ca72fad52420c048ab312a39dc",
          "message": "Merge master into shared-terms\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T06:49:28Z",
          "tree_id": "3d37b3087bc0d8248423b39eefee0caf6f20115d",
          "url": "https://github.com/rubensworks/hdt.js/commit/a03516a969caa0ca72fad52420c048ab312a39dc"
        },
        "date": 1798699980378,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1157.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1565.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 402,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 125.5,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 127.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.928,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.095,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 50.009,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 48.316,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.059,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 10.712,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 68.687,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.204,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2169.982,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.666,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.643,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.018,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.946,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 147.7,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 28.9,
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
            "value": 990.4,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1367.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 232.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1311.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 146.5,
            "unit": "MiB"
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
          "id": "92c68550c990743831aa6c7a8b341cf9d1a876c1",
          "message": "Simplify docs of shared memory creation, as suggested in review\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T08:57:47Z",
          "tree_id": "37cbf59c9633c69e07c8bce550781e31c11735e7",
          "url": "https://github.com/rubensworks/hdt.js/commit/92c68550c990743831aa6c7a8b341cf9d1a876c1"
        },
        "date": 1798707681037,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1177.8,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1583.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 393.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 123.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.384,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.909,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 49.684,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 47.013,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.837,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.403,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.258,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.949,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2183.706,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.568,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.949,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.107,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.922,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 150.8,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 28.1,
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
            "value": 328.3,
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
            "value": 977.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1368,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 227.7,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1298.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 151.1,
            "unit": "MiB"
          }
        ]
      }
    ]
  }
}