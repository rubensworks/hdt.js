// Updates a dataset concurrently with other processes:
// node concurrent-writer.cjs <dir> <id> <count> <isolation> <mode> [background]
// With mode counter, each update reads the counter of the dataset and increments it,
// and with mode insert, each update inserts a triple of its own and deletes one that all writers insert.
const { DataFactory } = require('rdf-data-factory');
const { HdtDataset } = require('../../lib/dataset/HdtDataset');

const DF = new DataFactory();
const EX = 'http://ex.org/';
const [ directory, id, count, isolation, mode, background ] = process.argv.slice(2);
const counter = DF.namedNode(`${EX}counter`);
const value = DF.namedNode(`${EX}value`);

(async() => {
  const dataset = await HdtDataset.open(directory, {
    mergeFactor: 2,
    minimumMergeSize: 2,
    lockTimeout: 120_000,
    backgroundCompaction: background === 'background',
  });
  for (let i = 0; i < Number(count); i++) {
    if (mode === 'counter') {
      let current = 0;
      // The quads are read once the update holds the lock, if it is serializable
      async function* read() {
        for (const quad of await dataset.source.match(counter, value).toArray()) {
          current = Number(quad.object.value);
          yield quad;
        }
      }
      async function* increment() {
        yield DF.quad(counter, value, DF.literal(String(current + 1)));
      }
      await dataset.update({ delete: read(), insert: increment() }, { isolation });
    } else {
      await dataset.update({
        insert: [
          DF.quad(DF.namedNode(`${EX}writer${id}`), DF.namedNode(`${EX}item`), DF.literal(String(i))),
          DF.quad(DF.namedNode(`${EX}shared`), DF.namedNode(`${EX}item`), DF.literal(String(i))),
        ],
        delete: [ DF.quad(DF.namedNode(`${EX}shared`), DF.namedNode(`${EX}item`), DF.literal(String(i - 1))) ],
      }, { isolation });
    }
  }
  // Compactions in the background fail here
  await dataset.idle();
  await dataset.close();
})().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
