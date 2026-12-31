window.BENCHMARK_DATA = {
  "lastUpdate": 1798699745201,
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
          "id": "bb7bb404fe0389ffbdcf4fb291f8d3dfe0bb58fd",
          "message": "Collect terms as UTF-8 bytes in buffers instead of strings\n\nTerms were kept as strings in maps until the dictionary was written.\nThese took 2 bytes per character plus the overhead of strings and map\nentries on the JavaScript heap, of which V8 keeps the pages once they\nare freed, so this memory stayed in use while the triples were built.\n\nA term table now stores the UTF-8 bytes of terms in chunks of 8 MiB,\nfinds them with its own hash table, and sorts their ids by their bytes\nwith a multikey quicksort. The dictionary sections are written from it\nbefore the triples are built, after which its buffers are returned to\nthe system. The estimate of memory per term is lowered accordingly.\n\nFiles are byte-identical. On WatDiv 300 (33M triples), the peak memory\nof creation goes from 1.8 to 1.35 GB on one thread and from 3.0 to\n1.8 GB on four, which is also 11% faster.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T11:07:47Z",
          "tree_id": "953b1304f9cdc0a437b8658e682d30ec05b4e358",
          "url": "https://github.com/rubensworks/hdt.js/commit/bb7bb404fe0389ffbdcf4fb291f8d3dfe0bb58fd"
        },
        "date": 1798629082841,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 794.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1086.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 284.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 93.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 93.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.933,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.819,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.55,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 34.168,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.927,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.772,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 64.616,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.638,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1566.9,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.775,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.218,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.01,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.354,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 136,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 31.6,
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
            "value": 335.8,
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
            "value": 966,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 11.3,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1131.7,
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
          "id": "40fa9158d0caa63e07affdac8c87be13621edaf1",
          "message": "Merge faster-triple-sort into term-arena\n\nBrings in master, with #32, #34 and #35. The writer of bitmap triples\ncounts objects with the sections of the dictionary. With #32, 4 threads\nstill write WatDiv 100 about 1.7 times as fast as one (9.8 against\n16.7 s) with 1.2 times as much memory, so the README keeps that.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:55:53Z",
          "tree_id": "2aad20d4f4204f286dc0eab6b05f0a5e0afe3489",
          "url": "https://github.com/rubensworks/hdt.js/commit/40fa9158d0caa63e07affdac8c87be13621edaf1"
        },
        "date": 1798639167649,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 839.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1103.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 271.5,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 90.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 98.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.461,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.639,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.709,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.427,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.818,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.105,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 67.112,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.834,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1578.494,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 9.769,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.729,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.101,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.363,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 106.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 20.9,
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
            "value": 326,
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
            "value": 975.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 11.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1165.4,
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
          "id": "94d9ed6c494c5e935cc4783c8464c71150e1c398",
          "message": "Merge master into term-arena\n\nMaster now holds #33 as one commit, with the same files as the head of\n#33 that this branch already merged, so the files are unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T15:30:11Z",
          "tree_id": "2aad20d4f4204f286dc0eab6b05f0a5e0afe3489",
          "url": "https://github.com/rubensworks/hdt.js/commit/94d9ed6c494c5e935cc4783c8464c71150e1c398"
        },
        "date": 1798644727126,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 796.7,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1080.5,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 272,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 88.3,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 94.2,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.1,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.854,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.43,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 34.382,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 32.151,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.854,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.022,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 59.677,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 25.926,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1567.746,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.802,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.516,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.121,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.396,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 101.2,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 19.8,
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
            "value": 321.5,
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
            "value": 968.3,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 10.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1117,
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
          "id": "152c6fa36f9c1e1e6ba0aa00f145a32ce264bf4c",
          "message": "Hash and compare terms 4 bytes at a time\n\nTerms were hashed and compared one UTF-16 code unit at a time with\ncodePointAt, which made adding terms to the table about twice as slow\nas finding them in the maps of master. One-thread creation was slower\nthan on master, by about 9% on WatDiv 10.\n\nStrings are now encoded into a buffer with encodeInto, and hashed and\ncompared as 32-bit words, for which strings start at multiples of 4\nbytes in chunks and are followed by zeros. Hashes are stored next to\nids in the slots, so that a probe reads one cache line.\n\nThe first chunk is 64 KiB instead of 8 MiB, and later chunks double up\nto 8 MiB, so that small tables, such as for an update of a dataset, no\nlonger allocate 8 MiB. That made the update of one quad 3 times as slow\nin the CI benchmark.\n\nOne thread with an index, medians of rotated runs, against master:\nWatDiv 10 1.62 instead of 1.69 s, WatDiv 100 16.9 instead of 20.6 s,\nwith the same peak memory as before this change (152 and 563 MiB).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T16:14:41Z",
          "tree_id": "27502a5e9826f2fe2f3a0f7df1d3e7da24bf604a",
          "url": "https://github.com/rubensworks/hdt.js/commit/152c6fa36f9c1e1e6ba0aa00f145a32ce264bf4c"
        },
        "date": 1798651143616,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 961.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1294.1,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 355.2,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 112.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 131.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.8,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.905,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.046,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 47.467,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 45.449,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.724,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 10.143,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 84.353,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 36.131,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2091.246,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 11.826,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.49,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.338,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.963,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 133.5,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 26.3,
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
            "value": 326.7,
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
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1536.1,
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
          "id": "0b2383e57da273aed12fdbf1fda45fb1da2a8e82",
          "message": "Keep the hashes of terms per id instead of in the slots\n\nSlots of a hash and an id took 8 bytes, so a rehash at about 2 million\nterms freed a 32 MiB array. glibc then raises its mmap threshold to\n32 MiB, keeps buffers below it on its heap and does not return them to\nthe system. Creating WatDiv 300 with one thread peaked at 1,430-1,443\nMiB instead of 1,305-1,376 MiB before the word-wise table. With 4-byte\nslots and hashes per id it peaks at 1,356-1,360 MiB, in the same time\n(42.4 s), and writes the same file. Adding terms is about 3% slower in\nisolation.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T16:57:05Z",
          "tree_id": "f7df97e8acf59124c7f51c9c14785ab08f2ef788",
          "url": "https://github.com/rubensworks/hdt.js/commit/0b2383e57da273aed12fdbf1fda45fb1da2a8e82"
        },
        "date": 1798651234163,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 713.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 999.3,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 273.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 90.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 102.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.97,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.954,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 36.664,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 33.978,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 15.206,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 6.91,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 66.364,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 28.267,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1577.711,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.717,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.847,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.06,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.357,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 103.5,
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
            "value": 325.2,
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
            "value": 970.1,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1054.4,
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
          "id": "2c75e42b3fd93dea6e700e6b252396790fa3a622",
          "message": "Benchmark the peak memory of hdt-js create, and creation on one thread\n\nThe benchmarks in CI only timed creation, with the default number of threads.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:46:24Z",
          "tree_id": "ae502bd2089fffd85d444ed15f4f3136e3f48f1b",
          "url": "https://github.com/rubensworks/hdt.js/commit/2c75e42b3fd93dea6e700e6b252396790fa3a622"
        },
        "date": 1798663817688,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1145.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1567.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 391.4,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 116.9,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 129.4,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.698,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.352,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 47.072,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 44.884,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 20.781,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.757,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.642,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.124,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2171.268,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.028,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.351,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.86,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.915,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 145.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 28.6,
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
            "value": 330.6,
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
            "value": 974.7,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1623.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 277.3,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 1222.8,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread: peak memory",
            "value": 148.3,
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
          "id": "41ab8364ab861b0b20ff136ef6dd9752b6cc2271",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T07:47:25+01:00",
          "tree_id": "f30ad9f77006a6032e1465ad6d4334e93bb831b0",
          "url": "https://github.com/rubensworks/hdt.js/commit/41ab8364ab861b0b20ff136ef6dd9752b6cc2271"
        },
        "date": 1798699742836,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 884.5,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1159.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 274,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 88.7,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 114.3,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.2,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 6.383,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.481,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 38.542,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.67,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 18.691,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 7.799,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 50.03,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 23.115,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1593.785,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 6.725,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.123,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.037,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.726,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 119,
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
            "value": 322.8,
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
            "value": 971,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 3.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1226.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples: peak memory",
            "value": 284.7,
            "unit": "MiB"
          },
          {
            "name": "hdt-js create from 1M N-Triples with 1 thread",
            "value": 972.9,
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