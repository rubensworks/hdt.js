window.BENCHMARK_DATA = {
  "lastUpdate": 1798644725507,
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
      }
    ]
  }
}