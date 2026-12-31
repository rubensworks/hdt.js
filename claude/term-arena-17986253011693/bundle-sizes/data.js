window.BENCHMARK_DATA = {
  "lastUpdate": 1798699741318,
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
          "id": "bb7bb404fe0389ffbdcf4fb291f8d3dfe0bb58fd",
          "message": "Collect terms as UTF-8 bytes in buffers instead of strings\n\nTerms were kept as strings in maps until the dictionary was written.\nThese took 2 bytes per character plus the overhead of strings and map\nentries on the JavaScript heap, of which V8 keeps the pages once they\nare freed, so this memory stayed in use while the triples were built.\n\nA term table now stores the UTF-8 bytes of terms in chunks of 8 MiB,\nfinds them with its own hash table, and sorts their ids by their bytes\nwith a multikey quicksort. The dictionary sections are written from it\nbefore the triples are built, after which its buffers are returned to\nthe system. The estimate of memory per term is lowered accordingly.\n\nFiles are byte-identical. On WatDiv 300 (33M triples), the peak memory\nof creation goes from 1.8 to 1.35 GB on one thread and from 3.0 to\n1.8 GB on four, which is also 11% faster.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T11:07:47Z",
          "tree_id": "953b1304f9cdc0a437b8658e682d30ec05b4e358",
          "url": "https://github.com/rubensworks/hdt.js/commit/bb7bb404fe0389ffbdcf4fb291f8d3dfe0bb58fd"
        },
        "date": 1798629081264,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217258,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62798,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220068,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65003,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217285,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62819,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219922,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64950,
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
          "id": "40fa9158d0caa63e07affdac8c87be13621edaf1",
          "message": "Merge faster-triple-sort into term-arena\n\nBrings in master, with #32, #34 and #35. The writer of bitmap triples\ncounts objects with the sections of the dictionary. With #32, 4 threads\nstill write WatDiv 100 about 1.7 times as fast as one (9.8 against\n16.7 s) with 1.2 times as much memory, so the README keeps that.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:55:53Z",
          "tree_id": "2aad20d4f4204f286dc0eab6b05f0a5e0afe3489",
          "url": "https://github.com/rubensworks/hdt.js/commit/40fa9158d0caa63e07affdac8c87be13621edaf1"
        },
        "date": 1798639165662,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216557,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62559,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219385,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64754,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216584,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62581,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219239,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64699,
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
          "id": "94d9ed6c494c5e935cc4783c8464c71150e1c398",
          "message": "Merge master into term-arena\n\nMaster now holds #33 as one commit, with the same files as the head of\n#33 that this branch already merged, so the files are unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T15:30:11Z",
          "tree_id": "2aad20d4f4204f286dc0eab6b05f0a5e0afe3489",
          "url": "https://github.com/rubensworks/hdt.js/commit/94d9ed6c494c5e935cc4783c8464c71150e1c398"
        },
        "date": 1798644724961,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216557,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62559,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219385,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64754,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216584,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62581,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219239,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64699,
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
          "id": "152c6fa36f9c1e1e6ba0aa00f145a32ce264bf4c",
          "message": "Hash and compare terms 4 bytes at a time\n\nTerms were hashed and compared one UTF-16 code unit at a time with\ncodePointAt, which made adding terms to the table about twice as slow\nas finding them in the maps of master. One-thread creation was slower\nthan on master, by about 9% on WatDiv 10.\n\nStrings are now encoded into a buffer with encodeInto, and hashed and\ncompared as 32-bit words, for which strings start at multiples of 4\nbytes in chunks and are followed by zeros. Hashes are stored next to\nids in the slots, so that a probe reads one cache line.\n\nThe first chunk is 64 KiB instead of 8 MiB, and later chunks double up\nto 8 MiB, so that small tables, such as for an update of a dataset, no\nlonger allocate 8 MiB. That made the update of one quad 3 times as slow\nin the CI benchmark.\n\nOne thread with an index, medians of rotated runs, against master:\nWatDiv 10 1.62 instead of 1.69 s, WatDiv 100 16.9 instead of 20.6 s,\nwith the same peak memory as before this change (152 and 563 MiB).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T16:14:41Z",
          "tree_id": "27502a5e9826f2fe2f3a0f7df1d3e7da24bf604a",
          "url": "https://github.com/rubensworks/hdt.js/commit/152c6fa36f9c1e1e6ba0aa00f145a32ce264bf4c"
        },
        "date": 1798651141008,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216224,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62505,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219060,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64685,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216251,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62526,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 218914,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64631,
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
          "id": "0b2383e57da273aed12fdbf1fda45fb1da2a8e82",
          "message": "Keep the hashes of terms per id instead of in the slots\n\nSlots of a hash and an id took 8 bytes, so a rehash at about 2 million\nterms freed a 32 MiB array. glibc then raises its mmap threshold to\n32 MiB, keeps buffers below it on its heap and does not return them to\nthe system. Creating WatDiv 300 with one thread peaked at 1,430-1,443\nMiB instead of 1,305-1,376 MiB before the word-wise table. With 4-byte\nslots and hashes per id it peaks at 1,356-1,360 MiB, in the same time\n(42.4 s), and writes the same file. Adding terms is about 3% slower in\nisolation.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T16:57:05Z",
          "tree_id": "f7df97e8acf59124c7f51c9c14785ab08f2ef788",
          "url": "https://github.com/rubensworks/hdt.js/commit/0b2383e57da273aed12fdbf1fda45fb1da2a8e82"
        },
        "date": 1798651232223,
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
          "id": "2c75e42b3fd93dea6e700e6b252396790fa3a622",
          "message": "Benchmark the peak memory of hdt-js create, and creation on one thread\n\nThe benchmarks in CI only timed creation, with the default number of threads.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:46:24Z",
          "tree_id": "ae502bd2089fffd85d444ed15f4f3136e3f48f1b",
          "url": "https://github.com/rubensworks/hdt.js/commit/2c75e42b3fd93dea6e700e6b252396790fa3a622"
        },
        "date": 1798663816137,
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
          "id": "41ab8364ab861b0b20ff136ef6dd9752b6cc2271",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T07:47:25+01:00",
          "tree_id": "f30ad9f77006a6032e1465ad6d4334e93bb831b0",
          "url": "https://github.com/rubensworks/hdt.js/commit/41ab8364ab861b0b20ff136ef6dd9752b6cc2271"
        },
        "date": 1798699740881,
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
      }
    ]
  }
}