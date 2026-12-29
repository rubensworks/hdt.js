window.BENCHMARK_DATA = {
  "lastUpdate": 1798550518993,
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
          "id": "2d8c263a857e678561412b239f996a68f146e768",
          "message": "Default the threads of create to the CPU limit of a container\n\nThe number of threads of hdt-js create defaulted to the number of CPU\ncores, up to 8. In a container with a CPU limit, such as with\ndocker run --cpus 1, Node.js still reports all cores of the machine, so\ncreate started more threads than it can run at once, which are slower\nand take more memory.\n\nThe default is now also at most the CPU limit of the cgroups of the\nprocess, rounded up, in cgroup v1 and v2. This is the lowest quota of\nits cgroup and their parents, found through /proc/self/cgroup and\n/proc/self/mountinfo. Without a limit, or outside Linux, the default is\nunchanged.\n\nLDBC SNB 0.1 with --index and without --threads, in docker on a 4-core\nmachine, 4 runs each:\n\n  --cpus 1: 13.5-16.4 s with 1 thread instead of 16.3-19.6 s with 4,\n            and 0.85-0.89 GB instead of 1.34-1.42 GB at most\n  --cpus 2: 8.6-9.7 s with 2 threads instead of 8.9-11.0 s with 4,\n            and 1.03-1.10 GB instead of 1.39-1.45 GB at most\n\nThe HDT files are the same size. Rounding up gives 2 threads under\n--cpus 1.5, which took 12.1-12.2 s instead of 13.4 s with 1 thread.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-29T08:00:45Z",
          "tree_id": "7a1f749a6b6d2f460b729265f198c2a833677ba4",
          "url": "https://github.com/rubensworks/hdt.js/commit/2d8c263a857e678561412b239f996a68f146e768"
        },
        "date": 1798531439946,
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
        "date": 1798550518713,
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