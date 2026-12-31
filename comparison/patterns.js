// Samples triple patterns of each shape from N-Triples, as tab-separated HDT strings, where empty is a variable.
// The same triples give the patterns of the shapes S??, SP?, S?O, SPO, ?PO and ??O, and ?P? has every predicate.
// Usage: node patterns.js <input.nt or -> <per shape> <output.tsv>
'use strict';
const { createReadStream, writeFileSync } = require('node:fs');
const { createInterface } = require('node:readline');

// Mulberry32, a seeded generator of numbers in [0, 1)
function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const hdtString = token => token.startsWith('<') ? token.slice(1, -1) : token;

async function main() {
  const [ input, perShapeArgument, output ] = process.argv.slice(2);
  const perShape = Number(perShapeArgument);
  const random = generator(42);
  // A uniform sample of twice as many triples as needed, by reservoir sampling
  const size = perShape * 2;
  const reservoir = [];
  const predicates = new Set();
  let seen = 0;
  const lines = createInterface({ input: input === '-' ? process.stdin : createReadStream(input), crlfDelay: Number.POSITIVE_INFINITY });
  for await (const line of lines) {
    if (!line || line.startsWith('#')) {
      continue;
    }
    const first = line.indexOf(' ');
    const second = line.indexOf(' ', first + 1);
    const subject = line.slice(0, first);
    const predicate = line.slice(first + 1, second);
    const object = line.slice(second + 1).replace(/\s*\.\s*$/u, '');
    predicates.add(predicate);
    // Escapes and tabs are stored differently by the implementations, or can not be in the patterns file
    if (object.includes('\\') || object.includes('\t')) {
      continue;
    }
    seen++;
    if (reservoir.length < size) {
      reservoir.push([ subject, predicate, object ]);
    } else {
      const index = Math.floor(random() * seen);
      if (index < size) {
        reservoir[index] = [ subject, predicate, object ];
      }
    }
  }
  for (let i = reservoir.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ reservoir[i], reservoir[j] ] = [ reservoir[j], reservoir[i] ];
  }
  const triples = reservoir.slice(0, perShape).map(triple => triple.map(hdtString));
  const shapes = {
    'S??': ([ s ]) => [ s, '', '' ],
    'SP?': ([ s, p ]) => [ s, p, '' ],
    'S?O': ([ s, , o ]) => [ s, '', o ],
    SPO: ([ s, p, o ]) => [ s, p, o ],
    '?PO': ([ , p, o ]) => [ '', p, o ],
    '??O': ([ , , o ]) => [ '', '', o ],
  };
  const rows = Object.entries(shapes).flatMap(([ shape, terms ]) => triples.map(triple => [ shape, ...terms(triple) ]));
  for (const predicate of [ ...predicates ].sort()) {
    rows.push([ '?P?', '', hdtString(predicate), '' ]);
  }
  writeFileSync(output, rows.map(row => `${row.join('\t')}\n`).join(''));
  console.error(`${rows.length} patterns, ${predicates.size} predicates`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
