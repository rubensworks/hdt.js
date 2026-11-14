// Updates a dataset forever, replacing its single item each time, until it is killed
const { DataFactory } = require('rdf-data-factory');
const { HdtDataset } = require('../../lib/dataset/HdtDataset');

const DF = new DataFactory();
const EX = 'http://ex.org/';
const [ directory, round ] = process.argv.slice(2);

(async() => {
  const dataset = await HdtDataset.open(directory, {
    mergeFactor: 2,
    minimumMergeSize: 1,
    compactionRatio: 0.5,
    // Writers that crash during compactions in the background or not take turns
    backgroundCompaction: Number(round) % 2 === 0,
  });
  const item = i => DF.quad(DF.namedNode(`${EX}round${round}`), DF.namedNode(`${EX}item`), DF.literal(String(i)));
  const existing = await dataset.source.match(undefined, DF.namedNode(`${EX}item`)).toArray();
  let previous = existing;
  for (let i = 0; ; i++) {
    await dataset.update({ delete: previous, insert: [ item(i) ]});
    previous = [ item(i) ];
    process.stdout.write(`${i}\n`);
  }
})();
