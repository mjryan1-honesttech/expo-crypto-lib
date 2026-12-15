// Loads the built package the way a Node consumer does (a plain require, with no
// test runner and no transform) and round-trips both encryption modes. CI runs it
// on every Node version in the matrix and on the engines floor.
const lib = require('../dist');

(async () => {
  const alice = lib.createCryptoManager({ platform: 'node' });
  const bob = lib.createCryptoManager({ platform: 'node' });
  await alice.generate();
  await bob.generate();

  const data = new Uint8Array([1, 2, 3]);
  const same = (bytes) => String(bytes) === String(data);
  if (!same(alice.decryptLocal(alice.encryptLocal(data)))) {
    throw new Error('local round trip failed');
  }
  if (!same(bob.decrypt(alice.encryptFor(bob.publicKey, data)))) {
    throw new Error('HPKE round trip failed');
  }
  console.log(`dist round trip ok on Node ${process.version}`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
