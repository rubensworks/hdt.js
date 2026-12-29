window.BENCHMARK_DATA = {
  "lastUpdate": 1798528166711,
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
          "id": "63370304651c7b51680821399e7d7839dbeaba93",
          "message": "Read compressed files and standard input in parallel threads\n\nhdt-js create only split uncompressed N-Triples and N-Quads files over\nthreads. Standard input and .gz files were read by one thread, so on\nLDBC SNB 0.1 (706 MB N-Triples, 47 MB with gzip -1) on 4 cores, 0.1.0\ntook 17.4 s for .nt with 1 thread and 9.5 s with 4, but 19.5 s and\n18.5 s for .nt.gz. Gzip on standard input was not supported at all.\n\nNow the main thread reads, decompresses and cuts these inputs at the\nfirst line start after about the piece size, and moves the bytes of\neach piece to a worker, which parses them as it parses pieces of files.\nAt most max(threads, 4) pieces are read ahead. Parser errors keep the\ninput name and the line number in the input. Standard input is\ndecompressed if it starts with the bytes of gzip, also for cat, and\ncorrupt gzip data fails with an error naming the input. If a stream is\nthe only input and has less than 4 pieces, the main thread reads it\nalone, as small files are, so small inputs start no workers.\n\nOn the same data, with 4 threads and the rest of the machine busy:\n\n  master: .nt 5.4 s, .nt.gz 10.6-12.1 s, gzip on stdin fails\n  this:   .nt 5.3-5.5 s, .nt.gz 5.9-6.5 s, gzip on stdin 6.2-6.9 s\n\nThe HDT files only differ in their issued date. The peak memory of\n.nt.gz with 4 threads is 2.6 GB, against 2.5 GB for .nt and 1.7 GB for\n.nt.gz on master, which used one thread.\n\nTests check that .gz files, standard input, gzip on standard input and\ncompressed N-Quads give the same HDT file as one thread, also with blank\nnodes in many pieces, that errors match those of one thread for bad\nlines, corrupt and truncated gzip data, and missing files, that small\nstreams use no workers, that read-ahead is bounded, and that reading\nstops once a worker fails.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T05:54:52Z",
          "tree_id": "25f4c6d8ebcdbaa5e179425174418a0864dca80d",
          "url": "https://github.com/rubensworks/hdt.js/commit/63370304651c7b51680821399e7d7839dbeaba93"
        },
        "date": 1798523867109,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1132.2,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1433.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 339,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 113.8,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 124.6,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.5,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.703,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 4.125,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 48.343,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 43.408,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.325,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.97,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 60.494,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 27.378,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2010.213,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.82,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.063,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.517,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.867,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 168,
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
            "value": 966.9,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.6,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1565,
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
          "id": "71797719154e19186257c84fb030fc6bf6b30353",
          "message": "Merge remote-tracking branch 'origin/master' into parallel-stream-input\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T07:03:41Z",
          "tree_id": "3aa7a0c894c8d4eb112b6684e9a159a0aef5b5a0",
          "url": "https://github.com/rubensworks/hdt.js/commit/71797719154e19186257c84fb030fc6bf6b30353"
        },
        "date": 1798528166064,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 889.4,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1006.2,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 196.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 72.1,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 89.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 1.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 5.718,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 2.938,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 30.009,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 26.625,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 14.166,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 5.671,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 56.465,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 24.883,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1253.71,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 8.982,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.397,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 1.992,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.25,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 117.3,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 25.7,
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
            "value": 328.7,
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
            "value": 3.2,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1088.1,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}