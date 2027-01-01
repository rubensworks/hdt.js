// Delays reads of dataset locks, so that locks change between reading them and acting on them:
// node -r ./slow-locks.cjs ...
// eslint-disable-next-line import/no-nodejs-modules
const fs = require('node:fs/promises');

for (const name of [ 'open', 'readdir', 'readFile' ]) {
  const original = fs[name];
  fs[name] = async(path, ...args) => {
    const result = await original(path, ...args);
    if (/[/\\]LOCK(?:[/\\][\da-f]+)?$/u.test(String(path))) {
      await new Promise(resolve => setTimeout(resolve, Math.random() * 200));
    }
    return result;
  };
}
