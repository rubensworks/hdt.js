window.BENCHMARK_DATA = {
  "lastUpdate": 1797969974360,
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
          "id": "1609bbf22e832ab333742d5eae7857dbfa97c105",
          "message": "Merge remote-tracking branch 'origin/cli' into parallel-create\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T20:03:55Z",
          "tree_id": "615cec3941ac52dc0673870ac2ea9694b07685ef",
          "url": "https://github.com/rubensworks/hdt.js/commit/1609bbf22e832ab333742d5eae7857dbfa97c105"
        },
        "date": 1797969973788,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "write 1M triples",
            "value": 1216.9,
            "unit": "ms"
          },
          {
            "name": "write 1M triples in chunks of 16 MB, merged via temporary files",
            "value": 1334.7,
            "unit": "ms"
          },
          {
            "name": "merge 2 files of 500k triples",
            "value": 286.9,
            "unit": "ms"
          },
          {
            "name": "generate index in memory",
            "value": 101.6,
            "unit": "ms"
          },
          {
            "name": "generate index on disk",
            "value": 102.8,
            "unit": "ms"
          },
          {
            "name": "open file with index",
            "value": 2.3,
            "unit": "ms"
          },
          {
            "name": "lookup S??, up to 100 quads",
            "value": 9.897,
            "unit": "us"
          },
          {
            "name": "lookup SPO, up to 100 quads",
            "value": 3.903,
            "unit": "us"
          },
          {
            "name": "lookup ??O, up to 100 quads",
            "value": 39.499,
            "unit": "us"
          },
          {
            "name": "lookup ?PO, up to 100 quads",
            "value": 35.48,
            "unit": "us"
          },
          {
            "name": "lookup ?P? (first 100), up to 100 quads",
            "value": 17.018,
            "unit": "us"
          },
          {
            "name": "dataset update of one quad",
            "value": 2.2,
            "unit": "ms"
          }
        ]
      }
    ]
  }
}