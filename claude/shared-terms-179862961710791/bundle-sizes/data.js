window.BENCHMARK_DATA = {
  "lastUpdate": 1798637151541,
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
          "id": "782bb644504d771d28373b896d676ddd60130533",
          "message": "Collect terms and triples of worker threads in shared memory\n\nWhen all inputs are N-Triples or N-Quads that workers read, the workers\nadd their terms and triples to one hash table and triple arrays in\nSharedArrayBuffers, so the dictionary and triples are built once\ninstead of from an HDT file per worker that is merged afterwards.\nOnce a generation of collected triples exceeds half of the memory\nbudget, another worker writes it to a chunk while the workers continue\nwith a second generation, and the chunks are merged at the end.\nInputs in other formats still use an HDT file per thread.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:05:32Z",
          "tree_id": "c9d3765039c7f4302affaee7be771334624ba542",
          "url": "https://github.com/rubensworks/hdt.js/commit/782bb644504d771d28373b896d676ddd60130533"
        },
        "date": 1798636145472,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217398,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62832,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220204,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65045,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217425,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62853,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220058,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64992,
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
          "id": "32a72d796a45568cd539d1b82ce46a4c427ab09f",
          "message": "Write a file per thread if shared memory cannot be reserved\n\nThe shared buffers reserve about 450 GiB of address space up front,\nwhich fails under a lower ulimit -v, so creation falls back to an HDT\nfile per thread then.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:10:57Z",
          "tree_id": "d5903b4c24b6b629f3ab8cd9211837175f0591fa",
          "url": "https://github.com/rubensworks/hdt.js/commit/32a72d796a45568cd539d1b82ce46a4c427ab09f"
        },
        "date": 1798636478735,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217398,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62832,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220204,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65045,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217425,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62853,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220058,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64992,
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
          "id": "d6a6e2c84ebf4b8eecada90c4580cf360e55857c",
          "message": "Fix a hang of workers that start once the first generation is full\n\nThe main thread counts each worker in the first generation until it\nreports to have left it, but a worker that started late began in the\ncurrent generation and never reported that, so the first generation\nwas never written, and workers waited forever once the next was full.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:22:02Z",
          "tree_id": "e931df9452e1ce8b1187154dc0ced3a9be3504de",
          "url": "https://github.com/rubensworks/hdt.js/commit/d6a6e2c84ebf4b8eecada90c4580cf360e55857c"
        },
        "date": 1798637151263,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 217398,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62832,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 220204,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 65045,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 217425,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62853,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 220058,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64992,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}