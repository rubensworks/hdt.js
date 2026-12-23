window.BENCHMARK_DATA = {
  "lastUpdate": 1798029454974,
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
          "id": "eef9bb8582aa23f2644569e64549660f91744574",
          "message": "Describe the HDT format of hdt-cpp byte by byte\n\nThere is no maintained byte-level specification of the files that hdt-cpp\nwrites, which hdt.js reads and writes. The 2011 W3C Member Submission has\nanother binary layout: other control information, another default\ndictionary, and no global format or index file. So far, the code of hdt-cpp\nand hdt-java was the only description.\n\ndocs/format.md describes the building blocks (VByte, the three CRCs with\ntheir check values, control information, log sequences and bitmaps), the\nheader, the four-section dictionary with Plain Front Coding, bitmap triples,\nand .hdt.index.v1-1 files. It lists where hdt-cpp and hdt.js write different\nbytes for the same input, and the questions a final specification would have\nto decide.\n\nTo check it, a parser was written from the document alone, without the code\nof hdt.js. It decoded the 6 HDT and 4 index files of hdt-cpp in the tests,\nand 4 HDT and 3 index files of hdt.js, with all CRCs and conditions met. Its\ndictionaries and the results of 1004 patterns matched those of hdt-cpp, and\nencoding the files again gave the bytes of hdt-cpp apart from bits after the\nlast entry of 6 log sequences. The gaps it found are fixed in this version.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UeSuG6AZxG4jbUEdK9JaDj",
          "timestamp": "2026-12-23T11:54:15Z",
          "tree_id": "f8f2c675bf9a02d80cfe31cd730492fbbc080bce",
          "url": "https://github.com/rubensworks/hdt.js/commit/eef9bb8582aa23f2644569e64549660f91744574"
        },
        "date": 1798029454638,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "everything (webpack) - minified",
            "value": 163814,
            "unit": "bytes"
          },
          {
            "name": "everything (webpack) - gzipped",
            "value": 48765,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - minified",
            "value": 167390,
            "unit": "bytes"
          },
          {
            "name": "everything (vite) - gzipped",
            "value": 50453,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - minified",
            "value": 163841,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (webpack) - gzipped",
            "value": 48776,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - minified",
            "value": 167242,
            "unit": "bytes"
          },
          {
            "name": "HdtDocument only (vite) - gzipped",
            "value": 50375,
            "unit": "bytes"
          }
        ]
      }
    ]
  }
}