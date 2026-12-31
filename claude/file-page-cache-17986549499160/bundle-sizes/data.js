window.BENCHMARK_DATA = {
  "lastUpdate": 1798700594446,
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
          "id": "c7a011d6fdae96032169052807e6be6cab6f95b6",
          "message": "Share one page cache between documents of local files\n\nDocuments of local files without a cacheSize now share one page cache of\na quarter of the memory that the process may use, by the memory of the\nsystem and the limit of its cgroup, and at least 512 MiB. Before, each\ndocument had its own cache of 512 MiB, so files of more than 512 MiB\nread the same pages again in long query sequences, while documents of\nseveral files or dataset segments could together cache more than the\nmemory of the system.\n\nThe pages of a document are evicted from the shared cache once it is\nclosed or garbage collected, or if it can not be opened, so superseded\ndataset segments still close their files. Searches for blank nodes when\nopening a document and patterns of distinct term counts no longer keep\ntheir pages pinned, which kept them in the cache forever.\n\nCommands of the CLI that read files once, index writes of datasets, and\nmerges keep caches of 512 MiB of their own, as they have memory limits.\nDocuments of other sources, such as over HTTP, are unchanged.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T18:39:06Z",
          "tree_id": "5b0c3c8f90c3384236e358da2322d5dbdc156549",
          "url": "https://github.com/rubensworks/hdt.js/commit/c7a011d6fdae96032169052807e6be6cab6f95b6"
        },
        "date": 1798656263576,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213585,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61635,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216407,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63739,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61657,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216264,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63694,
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
          "id": "498e0dfdeb9ab0a2a058c2c46135ecfb644e285b",
          "message": "Say why documents of files share a large page cache\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-30T20:26:38Z",
          "tree_id": "6c4c91d8fafd5a10bf4d017a09940385cb752e9e",
          "url": "https://github.com/rubensworks/hdt.js/commit/498e0dfdeb9ab0a2a058c2c46135ecfb644e285b"
        },
        "date": 1798662610873,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213585,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61635,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216407,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63739,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61657,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216264,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63694,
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
          "id": "4ef407d1880e0437f049686ad42bc76b37ff0f0a",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T08:00:29+01:00",
          "tree_id": "e42f1b4013c2e80e438749be8105478e47822101",
          "url": "https://github.com/rubensworks/hdt.js/commit/4ef407d1880e0437f049686ad42bc76b37ff0f0a"
        },
        "date": 1798700523124,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213585,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61635,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216407,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63739,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61657,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216264,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63694,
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
          "id": "4ba9b123bd4ee6dd2ac035936f73cfae8215d041",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T08:00:22+01:00",
          "tree_id": "5cb6e7575194be8da788ce623457bb8413b2efa5",
          "url": "https://github.com/rubensworks/hdt.js/commit/4ba9b123bd4ee6dd2ac035936f73cfae8215d041"
        },
        "date": 1798700559206,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213585,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61635,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216407,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63739,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61657,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216264,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63694,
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
          "id": "915f28ab9f543768d3957d5ef01ac74ff3578c34",
          "message": "Apply suggestion from @rubensworks",
          "timestamp": "2026-12-31T08:00:38+01:00",
          "tree_id": "30788933ab6addd956cb4c07c15c92b93ee49006",
          "url": "https://github.com/rubensworks/hdt.js/commit/915f28ab9f543768d3957d5ef01ac74ff3578c34"
        },
        "date": 1798700593997,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 213585,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 61635,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 216407,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 63739,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 213612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 61657,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 216264,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 63694,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}