window.BENCHMARK_DATA = {
  "lastUpdate": 1798629081615,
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
      }
    ]
  }
}