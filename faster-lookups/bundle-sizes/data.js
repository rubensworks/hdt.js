window.BENCHMARK_DATA = {
  "lastUpdate": 1798080552928,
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
          "id": "d10a025722283327bec8b7755a855e15395841d1",
          "message": "Look up bindings of terms with known ids without steps\n\nJoins look up many patterns of which the terms were looked up before:\nthe constants of a query in every lookup, and terms of results,\nwhich star queries look up once per pattern. Each lookup still ran\nseveral generators, to look up its terms, combine their ids, search,\nand resolve the result terms, plus a generator per binary search.\n\nSynchronous documents now look up such patterns without steps:\n- `knownIds` recognizes the 8 most recently looked up IRIs per role\n  by reference, and other IRIs from the dictionary's cache of ids,\n  without starting steps\n- `knownBindings` searches and resolves terms directly if all ids\n  are known, and otherwise falls back to `bindingsSteps`\n- `toIdPatternsSteps` combines known ids without starting steps\n- binary searches of resident data run as plain loops\n- checking for repeated variables and releasing empty pin sets\n  allocate nothing\n\nReplaying the 231,295 lookups of WatDiv 100 (without C3) from one\ncore, a lookup takes 1,650 to 1,800 ns instead of 2,500 to 2,800 ns\n(median of 20 rounds).\n\nThrough Comunica's endpoint, two runs each:\n- WatDiv 100: queries take 17.5% less time in geometric mean, with\n  all classes but C3 (merge joins), F5 and S5 15 to 37% faster, and\n  the same results; total time is unchanged, as C3 dominates it\n- BSBM 10k: unchanged (10,263 and 11,930 query mixes per hour before,\n  13,093 and 11,643 after; geometric mean of query types 1.02)\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-11-15T16:31:01Z",
          "tree_id": "e3f127f7279a3c860067452ee794263fe45e89a4",
          "url": "https://github.com/rubensworks/hdt.js/commit/d10a025722283327bec8b7755a855e15395841d1"
        },
        "date": 1794760434800,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 166339,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49264,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 169888,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51028,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 166366,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49275,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 169740,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50952,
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
          "id": "bce6cb1e942ff9f85d5b8f7353f6e13106038c56",
          "message": "Merge master into faster-lookups\n\nThrough unused-variables, which already has master. The synchronous\ngetBindings tries knownBindings first and otherwise uses bindingsSteps\nwith the given options. searchBindingBatches is dropped, since master\nreplaced it with matchBindingBatches, and the known bindings test uses\nmatch and passes unused variables as options. All 792 tests pass with\nfull coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-22T11:17:05Z",
          "tree_id": "0dfce025b5a25db3bbf74eb1e5641a82a58dc39f",
          "url": "https://github.com/rubensworks/hdt.js/commit/bce6cb1e942ff9f85d5b8f7353f6e13106038c56"
        },
        "date": 1797938332468,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 166356,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49316,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 169899,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 166383,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49327,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 169751,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50994,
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
          "id": "44874b897ee1d15c2c333c33acba4685c1e7e827",
          "message": "Merge master into faster-lookups\n\nVia unused-variables, which has master merged in. No conflicts. tsc, lint, and all tests pass, at 100% coverage.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T12:27:13Z",
          "tree_id": "6c05dfd73643c1836494024ed1463980aa35b8c4",
          "url": "https://github.com/rubensworks/hdt.js/commit/44874b897ee1d15c2c333c33acba4685c1e7e827"
        },
        "date": 1798029337596,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 166356,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 49316,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 169899,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 51068,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 166383,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 49327,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 169751,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50994,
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
          "id": "08e3d6d123cdaecafff8ecdb83c977cc4bd0a9c2",
          "message": "Merge master into faster-lookups\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-24T02:47:50Z",
          "tree_id": "31042e5c46e1bdf23cf9f596f60bd474e70bf603",
          "url": "https://github.com/rubensworks/hdt.js/commit/08e3d6d123cdaecafff8ecdb83c977cc4bd0a9c2"
        },
        "date": 1798080552671,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 177586,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 51683,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 181010,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 53612,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 177613,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 51705,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 180863,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 53530,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}