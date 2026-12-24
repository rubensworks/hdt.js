// Tests of the packed package in browsers, which run.js runs via globalThis.hdtTests.
// Like the Node.js tests, they compare results with those of hdt-cpp.
import { HdtDocument, serializeHdt, TermConverter } from 'hdt-js';
import { DataFactory } from 'rdf-data-factory';

const DF = new DataFactory();
const converter = new TermConverter(DF);
const EX = 'http://example.org/';
const NAMES = [ 'edge', 'single', 'synthetic', 'lists' ];
const CROSS_ORIGIN = new URLSearchParams(globalThis.location.search).get('crossOrigin');
// A minimal bindings factory, which represents bindings as objects
const BF = {
  bindings: (entries = []) => Object.fromEntries(entries.map(([ variable, term ]) => [ variable.value, term ])),
};

const tests = {};
function test(name, run) {
  tests[name] = run;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual, expected, message) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  assert(
    actualJson === expectedJson,
    `${message}:\nexpected ${expectedJson.slice(0, 1_000)}\nactual   ${actualJson.slice(0, 1_000)}`,
  );
}

function assertBytes(actual, expected, message) {
  const difference = actual.findIndex((byte, i) => byte !== expected[i]);
  assert(
    actual.length === expected.length && difference < 0,
    `${message} has ${actual.length} bytes instead of ${expected.length}, and differs first at byte ${difference}`,
  );
}

function url(path) {
  return new URL(path, globalThis.location.href).href;
}

async function fetchAsset(name) {
  const response = await fetch(url(`/assets/${name}`));
  assert(response.ok, `Could not fetch ${name}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function readQuads(name) {
  const document = await HdtDocument.fromBuffer(await fetchAsset(`${name}.hdt`));
  const quads = await document.match().toArray();
  await document.close();
  return quads;
}

async function concat(chunks) {
  const parts = [];
  for await (const chunk of chunks) {
    // Copies, since chunks may be reused
    parts.push(new Uint8Array(chunk));
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

function termKey(term) {
  return term.termType === 'Literal' ?
    `"${term.value}"@${term.language}^^${term.datatype.value}` :
    `${term.termType}:${term.value}`;
}

function quadKey(quad) {
  return [ quad.subject, quad.predicate, quad.object ].map(termKey).join(' ');
}

/**
 * A key that is the same for terms that HDT can contain as different strings, such as "a" and "a"^^xsd:string.
 */
function equalityKey(term) {
  return term.termType === 'Literal' ?
    termKey(DF.literal(term.value, term.language.toLowerCase() || term.datatype)) :
    termKey(term);
}

/**
 * Compare a document with the results of hdt-cpp: its dictionary, and the ids, quads, bindings, and counts of patterns.
 */
async function compareWithExpected(document, name) {
  const response = await fetch(url(`/assets/${name}.expected.json`));
  const { dictionary, patterns } = await response.json();
  const strings = [ new Map(), new Map(), new Map() ];
  const equalStrings = new Map();
  for (const [ role, id, value ] of dictionary) {
    await document.dictionary.ensureIds([ id ], 1, role);
    assertEqual(document.dictionary.idToString(id, role), value, `string of id ${id} in role ${role}`);
    assertEqual(await document.dictionary.stringToId(value, role), id, `id of ${value} in role ${role}`);
    strings[role].set(id, value);
    const key = `${role} ${equalityKey(converter.stringToTerm(value))}`;
    equalStrings.set(key, (equalStrings.get(key) ?? 0) + 1);
  }

  const variables = [ DF.variable('s'), DF.variable('p'), DF.variable('o') ];
  for (const [ s, p, o, offset, limit, count, exact, triples ] of patterns) {
    const description = `${s} ${p} ${o} with offset ${offset} and limit ${limit}`;
    const ids = [];
    for await (const batch of document.matchTripleIds(s, p, o, { offset, limit })) {
      for (let i = 0; i < batch.length; i++) {
        ids.push(batch.subjects[i], batch.predicates[i], batch.objects[i]);
      }
    }
    assertEqual(ids, triples, `ids of ${description}`);
    // Unlike hdt-cpp, which counts all triples of the subject, counts of a subject and object are exact
    const subjectObject = s > 0 && p === 0 && o > 0;
    let matches = count;
    if (subjectObject) {
      matches = 0;
      for await (const batch of document.matchTripleIds(s, p, o)) {
        matches += batch.length;
      }
    }
    assertEqual(matches <= count, true, `count of ids of ${description} at most that of hdt-cpp`);
    assertEqual(
      await document.searcher.count(s, p, o),
      { count: matches, exact: subjectObject || exact },
      `count of ids of ${description}`,
    );

    // Patterns of terms, of which results are complete, and of which bound terms only occur as one string
    const pattern = [ s, p, o ]
      .map((id, role) => id === 0 ? variables[role] : converter.stringToTerm(strings[role].get(id)));
    if (offset > 0 || triples.length / 3 >= limit ||
      pattern.some((term, role) => equalStrings.get(`${role} ${equalityKey(term)}`) > 1)) {
      continue;
    }
    const results = [];
    for (let i = 0; i < triples.length; i += 3) {
      results.push([ 0, 1, 2 ].map(role => converter.stringToTerm(strings[role].get(triples[i + role]))));
    }
    const quads = await document.match(...pattern).toArray();
    assertEqual(
      quads.map(quadKey).sort(),
      results.map(terms => terms.map(termKey).join(' ')).sort(),
      `quads of ${description}`,
    );
    const bound = [ 0, 1, 2 ].filter(role => pattern[role].termType === 'Variable');
    const bindings = await document.matchBindings(BF, ...pattern, DF.defaultGraph()).toArray();
    assertEqual(
      bindings.map(entries => bound.map(role => termKey(entries[variables[role].value])).join(' ')).sort(),
      results.map(terms => bound.map(role => termKey(terms[role])).join(' ')).sort(),
      `bindings of ${description}`,
    );
    assertEqual(
      await document.countQuadsCardinality(...pattern),
      { type: subjectObject || exact ? 'exact' : 'estimate', value: matches },
      `count of ${description}`,
    );
  }
}

const modes = {
  // Generates the index in memory, synchronously
  buffer: async name => HdtDocument.fromBuffer(await fetchAsset(`${name}.hdt`)),
  // Reads small pages, and generates the index in memory, asynchronously
  blob: async name => HdtDocument.fromBlob(new Blob([ await fetchAsset(`${name}.hdt`) ]), { pageSize: 256 }),
  // Reads the index of hdt-cpp next to the file
  url: name => HdtDocument.fromUrl(url(`/assets/${name}.hdt`)),
  'cross-origin url': name => HdtDocument.fromUrl(`${CROSS_ORIGIN}/assets/${name}.hdt`),
};
for (const [ mode, open ] of Object.entries(modes)) {
  for (const name of NAMES) {
    test(`${mode} of ${name} has the same results as hdt-cpp`, async() => {
      const document = await open(name);
      try {
        await compareWithExpected(document, name);
      } finally {
        await document.close();
      }
    });
  }
}

test('fromUrl reads only the needed parts of a large file via Range requests', async() => {
  const hdt = await concat(serializeHdt(Array.from({ length: 60_000 }, (_, i) => DF.quad(
    DF.namedNode(`${EX}s${i % 6_000}`),
    DF.namedNode(`${EX}p${i % 13}`),
    DF.literal(`value ${i}`),
  ))));
  const location = url(`/uploads/${Math.random().toString(36).slice(2)}.hdt`);
  assert((await fetch(location, { method: 'PUT', body: hdt })).ok, 'Could not upload the file');
  const responses = [];
  const remote = await HdtDocument.fromUrl(location, {
    pageSize: 4_096,
    dictionaryPageSize: 4_096,
    fetch: async(input, init) => {
      const response = await fetch(input, init);
      responses.push({ input, status: response.status, length: Number(response.headers.get('content-length')) });
      return response;
    },
  });
  const local = await HdtDocument.fromBuffer(hdt);
  const same = async(...pattern) => {
    assertEqual(
      (await remote.match(...pattern).toArray()).map(quadKey).sort(),
      (await local.match(...pattern).toArray()).map(quadKey).sort(),
      `quads of ${pattern.map(term => term?.value)}`,
    );
    assertEqual(
      await remote.countQuadsCardinality(...pattern),
      await local.countQuadsCardinality(...pattern),
      `count of ${pattern.map(term => term?.value)}`,
    );
  };

  await same(DF.namedNode(`${EX}s42`));
  await same(DF.namedNode(`${EX}s4242`), DF.namedNode(`${EX}p4`));
  const reads = responses.filter(({ input }) => input === location);
  assert(reads.every(({ status }) => status === 206), `Statuses ${reads.map(({ status }) => status)}`);
  const length = reads.reduce((sum, read) => sum + read.length, 0);
  assert(length < hdt.length / 2, `Read ${length} of ${hdt.length} bytes`);

  // Patterns that need the index, which is generated
  await same(undefined, DF.namedNode(`${EX}p3`));
  await same(undefined, undefined, DF.literal('value 12345'));
  await same(undefined, DF.namedNode(`${EX}p5`), DF.literal('value 5'));
  await remote.close();
  await local.close();
});

for (const name of [ 'single', 'synthetic', 'lists' ]) {
  test(`serializeIndex writes generated indexes of ${name} identical to hdt-cpp`, async() => {
    const hdt = await fetchAsset(`${name}.hdt`);
    const expected = await fetchAsset(`${name}.hdt.index.v1-1`);
    for (const document of [ await HdtDocument.fromBuffer(hdt), await HdtDocument.fromBlob(new Blob([ hdt ])) ]) {
      assertBytes(await concat(document.serializeIndex()), expected, 'index');
      await document.close();
    }
  });
}

for (const name of [ 'single', 'lists' ]) {
  test(`serializeHdt writes ${name} like hdt-cpp`, async() => {
    const document = await HdtDocument.fromBuffer(await concat(serializeHdt(await readQuads(name))));
    await compareWithExpected(document, name);
  });
}

test('serializeHdt writes the same in chunks, which are stored in memory', async() => {
  const quads = await readQuads('lists');
  const issued = new Date('2024-01-02T03:04:05.678Z');
  // Dozens of chunks, which are merged in multiple levels
  const chunked = await concat(serializeHdt(quads, { issued, memoryBudget: 2_000, mergeFactor: 2 }));
  assertBytes(chunked, await concat(serializeHdt(quads, { issued })), 'HDT written in chunks');
});

test('serializeHdt writes the quads of synthetic, of which equal literals are merged', async() => {
  const quads = await readQuads('synthetic');
  const document = await HdtDocument.fromBuffer(await concat(serializeHdt(quads)));
  const expected = [ ...new Set(quads.map(quadKey)) ].sort();
  assertEqual(document.triples.numTriples, expected.length, 'number of triples');
  assertEqual((await document.match().toArray()).map(quadKey).sort(), expected, 'quads');
});

globalThis.hdtTests = {
  names: Object.keys(tests),
  async run(name) {
    const start = performance.now();
    try {
      await tests[name]();
      return { ok: true, milliseconds: performance.now() - start };
    } catch (error) {
      // Stacks only include the message in some browsers
      const stack = String(error?.stack);
      return { ok: false, error: stack.includes(error?.message) ? stack : `${error}\n${stack}` };
    }
  },
};
