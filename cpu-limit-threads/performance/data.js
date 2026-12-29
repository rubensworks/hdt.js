window.BENCHMARK_DATA = {
  "lastUpdate": 1798550520496,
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
          "id": "2d8c263a857e678561412b239f996a68f146e768",
          "message": "Default the threads of create to the CPU limit of a container\n\nThe number of threads of hdt-js create defaulted to the number of CPU\ncores, up to 8. In a container with a CPU limit, such as with\ndocker run --cpus 1, Node.js still reports all cores of the machine, so\ncreate started more threads than it can run at once, which are slower\nand take more memory.\n\nThe default is now also at most the CPU limit of the cgroups of the\nprocess, rounded up, in cgroup v1 and v2. This is the lowest quota of\nits cgroup and their parents, found through /proc/self/cgroup and\n/proc/self/mountinfo. Without a limit, or outside Linux, the default is\nunchanged.\n\nLDBC SNB 0.1 with --index and without --threads, in docker on a 4-core\nmachine, 4 runs each:\n\n  --cpus 1: 13.5-16.4 s with 1 thread instead of 16.3-19.6 s with 4,\n            and 0.85-0.89 GB instead of 1.34-1.42 GB at most\n  --cpus 2: 8.6-9.7 s with 2 threads instead of 8.9-11.0 s with 4,\n            and 1.03-1.10 GB instead of 1.39-1.45 GB at most\n\nThe HDT files are the same size. Rounding up gives 2 threads under\n--cpus 1.5, which took 12.1-12.2 s instead of 13.4 s with 1 thread.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T08:00:45Z",
          "tree_id": "7a1f749a6b6d2f460b729265f198c2a833677ba4",
          "url": "https://github.com/rubensworks/hdt.js/commit/2d8c263a857e678561412b239f996a68f146e768"
        },
        "date": 1798531441779,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1433.6,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1736.4,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 378.7,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 111.4,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 127.9,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.9,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 8.142,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.436,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 51.032,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 46.024,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 21.534,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 9.475,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 63.809,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 26.621,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 2163.18,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 7.97,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 3.362,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 3.051,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.914,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 190.6,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 45,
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
            "value": 341.9,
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
            "value": 973,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 4.9,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1695.9,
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
          "id": "6a339d2fb11430d6ce3e7e185f6303bb313c076a",
          "message": "Merge master with parallel compressed input into cpu-limit-threads\n\nKeeps both changes in the --threads help and the README paragraph on\nthreads: the CPU limit of a container as default, and parallel reading\nof compressed files and standard input.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T13:19:05Z",
          "tree_id": "850775c2f98ddc8527ab6e90344dd2d9c486ffc1",
          "url": "https://github.com/rubensworks/hdt.js/commit/6a339d2fb11430d6ce3e7e185f6303bb313c076a"
        },
        "date": 1798550520210,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1260.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1441.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 302.1,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 100,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 119.7,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.6,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 7.565,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.345,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 46.787,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 41.062,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 19.941,
            "unit": "us"
          },
          {
            "name": "bindings SP?",
            "value": 8.309,
            "unit": "us"
          },
          {
            "name": "bindings ?PO, in the order of subjects",
            "value": 77.978,
            "unit": "us"
          },
          {
            "name": "bindings ?P? with an unused subject, up to 100",
            "value": 35.635,
            "unit": "us"
          },
          {
            "name": "bindings ?P? from an offset, 10",
            "value": 1765.252,
            "unit": "us"
          },
          {
            "name": "bindings ??? from an offset, 10",
            "value": 11.433,
            "unit": "us"
          },
          {
            "name": "count S?O",
            "value": 2.712,
            "unit": "us"
          },
          {
            "name": "count ?PO",
            "value": 2.812,
            "unit": "us"
          },
          {
            "name": "count ??O",
            "value": 1.578,
            "unit": "us"
          },
          {
            "name": "distinct subjects and objects of each predicate",
            "value": 162.1,
            "unit": "ms"
          },
          {
            "name": "distinct objects of one predicate",
            "value": 36.3,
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
            "value": 966.6,
            "unit": "ms"
          },
          {
            "name": "dataset update of one quad",
            "value": 5.7,
            "unit": "ms"
          },
          {
            "name": "hdt-js create from 1M N-Triples",
            "value": 1338.5,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}