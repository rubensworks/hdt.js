window.BENCHMARK_DATA = {
  "lastUpdate": 1798528164433,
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
          "id": "63370304651c7b51680821399e7d7839dbeaba93",
          "message": "Read compressed files and standard input in parallel threads\n\nhdt-js create only split uncompressed N-Triples and N-Quads files over\nthreads. Standard input and .gz files were read by one thread, so on\nLDBC SNB 0.1 (706 MB N-Triples, 47 MB with gzip -1) on 4 cores, 0.1.0\ntook 17.4 s for .nt with 1 thread and 9.5 s with 4, but 19.5 s and\n18.5 s for .nt.gz. Gzip on standard input was not supported at all.\n\nNow the main thread reads, decompresses and cuts these inputs at the\nfirst line start after about the piece size, and moves the bytes of\neach piece to a worker, which parses them as it parses pieces of files.\nAt most max(threads, 4) pieces are read ahead. Parser errors keep the\ninput name and the line number in the input. Standard input is\ndecompressed if it starts with the bytes of gzip, also for cat, and\ncorrupt gzip data fails with an error naming the input. If a stream is\nthe only input and has less than 4 pieces, the main thread reads it\nalone, as small files are, so small inputs start no workers.\n\nOn the same data, with 4 threads and the rest of the machine busy:\n\n  master: .nt 5.4 s, .nt.gz 10.6-12.1 s, gzip on stdin fails\n  this:   .nt 5.3-5.5 s, .nt.gz 5.9-6.5 s, gzip on stdin 6.2-6.9 s\n\nThe HDT files only differ in their issued date. The peak memory of\n.nt.gz with 4 threads is 2.6 GB, against 2.5 GB for .nt and 1.7 GB for\n.nt.gz on master, which used one thread.\n\nTests check that .gz files, standard input, gzip on standard input and\ncompressed N-Quads give the same HDT file as one thread, also with blank\nnodes in many pieces, that errors match those of one thread for bad\nlines, corrupt and truncated gzip data, and missing files, that small\nstreams use no workers, that read-ahead is bounded, and that reading\nstops once a worker fails.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T05:54:52Z",
          "tree_id": "25f4c6d8ebcdbaa5e179425174418a0864dca80d",
          "url": "https://github.com/rubensworks/hdt.js/commit/63370304651c7b51680821399e7d7839dbeaba93"
        },
        "date": 1798523865481,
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
        "date": 1798528163728,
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
      }
    ]
  }
}