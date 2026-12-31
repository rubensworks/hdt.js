window.BENCHMARK_DATA = {
  "lastUpdate": 1798707679483,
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
        "date": 1798637999745,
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
          "id": "6fdaa7bb8573beac3700d61c1164b9bbf922b197",
          "message": "Merge term-arena into shared-terms\n\nBrings in master, with #32, #34 and #35. As #32 does for the workers\nthat write HDT files, the workers that collect into shared memory and\nthe one that writes their chunks get a young generation of 16 MiB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T13:59:17Z",
          "tree_id": "f0930c6b0a95009c895484c992e9cbeb3a3a28b5",
          "url": "https://github.com/rubensworks/hdt.js/commit/6fdaa7bb8573beac3700d61c1164b9bbf922b197"
        },
        "date": 1798639386335,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216697,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62596,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219521,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64799,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216724,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62619,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219375,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64745,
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
          "id": "145c6abfce3e17b363b9bb084c54222e1a61986a",
          "message": "Update the comparison of 4 threads with one in the README\n\nWith #32 from master, 4 threads write WatDiv 100 2.15 times as fast as\none (7.85 against 16.87 s) with 2% more memory (591 against 579 MiB).\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T14:11:39Z",
          "tree_id": "c966d0111c24f33c334a7225d1d8aec6c8ecffb6",
          "url": "https://github.com/rubensworks/hdt.js/commit/145c6abfce3e17b363b9bb084c54222e1a61986a"
        },
        "date": 1798640117564,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216697,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62596,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219521,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64799,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216724,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62619,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219375,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64745,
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
          "id": "7bd74148135cad6ee18419655ec7654d1d50c18f",
          "message": "Merge remote-tracking branch 'origin/claude/term-arena-17986253011693' into claude/shared-terms-179862961710791",
          "timestamp": "2026-12-30T17:00:38Z",
          "tree_id": "bc76fb5d3bd5137d559c92b51f8b133e521aa396",
          "url": "https://github.com/rubensworks/hdt.js/commit/7bd74148135cad6ee18419655ec7654d1d50c18f"
        },
        "date": 1798651276294,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216427,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62549,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219267,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216454,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219121,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64687,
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
          "id": "05939962e0322e7ccac2a167b4808bce531724f4",
          "message": "Update the speedup of 4 threads in the README\n\nOne thread got faster with the word-wise table of term-arena. On WatDiv\n100, 4 threads take 8.20 s against 15.23 s for one (medians of 3 runs),\nwith 576 against 567 MiB.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T17:12:33Z",
          "tree_id": "624d37621b4721df9e37da1a01777e2fe138ec68",
          "url": "https://github.com/rubensworks/hdt.js/commit/05939962e0322e7ccac2a167b4808bce531724f4"
        },
        "date": 1798651299931,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216427,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62549,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219267,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216454,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219121,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64687,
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
          "id": "b27f3f7e6fb6ee74ed938dd9e8626d788bbee09f",
          "message": "Merge remote-tracking branch 'origin/claude/term-arena-17986253011693' into claude/shared-terms-179862961710791",
          "timestamp": "2026-12-30T20:48:33Z",
          "tree_id": "3143f4f53b1b8ed833a94ff90f235cb75ef0583a",
          "url": "https://github.com/rubensworks/hdt.js/commit/b27f3f7e6fb6ee74ed938dd9e8626d788bbee09f"
        },
        "date": 1798663830477,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216427,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62549,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219267,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216454,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219121,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64687,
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
          "id": "a03516a969caa0ca72fad52420c048ab312a39dc",
          "message": "Merge master into shared-terms\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T06:49:28Z",
          "tree_id": "3d37b3087bc0d8248423b39eefee0caf6f20115d",
          "url": "https://github.com/rubensworks/hdt.js/commit/a03516a969caa0ca72fad52420c048ab312a39dc"
        },
        "date": 1798699978226,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216427,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62549,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219267,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216454,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219121,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64687,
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
          "id": "92c68550c990743831aa6c7a8b341cf9d1a876c1",
          "message": "Simplify docs of shared memory creation, as suggested in review\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-31T08:57:47Z",
          "tree_id": "37cbf59c9633c69e07c8bce550781e31c11735e7",
          "url": "https://github.com/rubensworks/hdt.js/commit/92c68550c990743831aa6c7a8b341cf9d1a876c1"
        },
        "date": 1798707678631,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 216427,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 62549,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 219267,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 64741,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 216454,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 62572,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 219121,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 64687,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}