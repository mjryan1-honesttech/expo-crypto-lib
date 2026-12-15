# v3 to v4: what changed and why

v4 changes **no cryptographic output and no API**. It moves the cryptographic
dependencies to their 2.x line, which is published as ES modules only, and it moves the
supported Expo SDK and Node versions forward again.

**Migration reality, stated up front:** there is no data to migrate. Data encrypted with
2.0.0 or 3.0.0 decrypts unchanged under 4.0.0, and existing recovery phrases derive the same
keys. If your project is on Expo SDK 57 or newer, upgrading is a version bump. The one thing
that may need a config line is a Jest suite that imports this package: see
[Jest needs one config line](#jest-needs-one-config-line).

---

## At a glance

| | v3.0.0 | v4.0.0 |
| --- | --- | --- |
| Envelope format, key derivation, wordlist | | **identical** |
| Public API | | **identical** |
| `@noble/*` and `@scure/*` | 1.x | 2.x (ES modules only) |
| `peerDependencies` on `expo`, `expo-crypto`, `expo-secure-store` | `>=56.0.0` | `>=57.0.0` |
| `engines.node` | `>=22.0.0` | `>=22.12.0` |
| Supported Expo SDK | 57 or 56 | 58 or 57 (N and N-1) |

---

## 1. Your data is unaffected, and that is verifiable

Unlike v3, `src/` is not byte-identical to the previous release, so the claim needs more
than an empty diff. `git diff v3.0.0 -- src/` shows two kinds of change:

- Import paths in `envelope.ts`, `hpke.ts`, and `kdf.ts`. The 2.x libraries use explicit
  `.js` subpaths, for example `@noble/hashes/sha2.js` in place of `@noble/hashes/sha256`.
- In `kdf.ts`, the two HKDF `info` labels are now encoded to UTF-8 bytes before the call.
  The 2.x API accepts only bytes. The 1.x API accepted a string and UTF-8 encoded it
  internally, so the bytes that reach HKDF are the same.

That was checked three ways:

- **Against the published 3.0.0 build.** The identity private key, identity public key,
  and local key derived from the same phrase are byte-identical between `expo-crypto-lib@3.0.0`
  from npm and this release, with and without a passphrase. Data encrypted by either
  version decrypts with the other, for both the at-rest envelope and the HPKE envelope, at
  0 B, 1 B, 1 KB, and 64 KB.
- **Against the standards.** The RFC 9180 Appendix A.2 vector in `tests/hpke.test.ts` and the
  official BIP39 vectors in `tests/kdf.test.ts` pass with their expected values untouched.
- **Going forward.** `tests/kdf.test.ts` now pins the derived keys for a fixed phrase to the
  values 3.0.0 produces. Before this release those keys were only tested for being
  deterministic, which would not have caught a changed label.

Nothing needs decrypting before you upgrade. Ciphertexts, stored seeds, stored public keys,
and recovery phrases all carry over untouched.

## 2. What actually broke

### Expo SDK 56 and older no longer install

`peerDependencies` moved from `>=56.0.0` to `>=57.0.0` for `expo`, `expo-crypto`, and
`expo-secure-store`. On an older SDK, `npm install` fails with `ERESOLVE`. As in v3, marking
these peers `optional` excuses a peer being absent, not being present at the wrong version.

Stay on the release that matches your SDK:

```bash
npm install expo-crypto-lib@3   # Expo SDK 56
npm install expo-crypto-lib@2   # Expo SDK 55 or older
```

All three majors read and write the same data.

### Node older than 22.12 cannot load the package

The published `dist` is CommonJS and its cryptographic dependencies are now ES modules.
Node can `require()` an ES module starting with 22.12.0, so `engines.node` moved to
`>=22.12.0`. This one is not just a warning: on Node 22.11.0 loading the package throws
`ERR_REQUIRE_ESM`. On 22.12.0 it loads; Node 22.12 may print an `ExperimentalWarning` about
it, which 22.13 and later do not.

This does not affect React Native. Metro resolves ES modules, and both bundled apps were
bundled for Android and iOS on SDK 58 against this release.

### Jest needs one config line

Jest does not transform `node_modules` by default, so a suite that imports this package
fails with:

```
Must use import to load ES Module: .../node_modules/@noble/ciphers/chacha.js
```

Allow `@noble` and `@scure` through the transform. For a suite with no other exceptions,
which is what this repository uses:

```js
// jest.config.js
transformIgnorePatterns: ['/node_modules/(?!(@noble|@scure)/)'],
```

If you already have a `transformIgnorePatterns` allow-list, as most `jest-expo` projects do,
add `@noble|@scure` to the names inside its existing `(?!(...))` group rather than replacing
the pattern.

## 3. Why another major

The supported window is the latest major of Expo and npm, or the one before it (N and N-1).
Expo SDK 58 is now the latest, so the window is 58 and 57, and the published floor moves with
it. By the precedent set in v3, raising that floor is a breaking change for installs, so it is
a major. Expect this each time a new Expo SDK moves the window.

The `peerDependencies` still carry only a floor, never an upper bound, for the reason given
in [v2 to v3](v2-to-v3.md#3-why-the-floor-has-no-ceiling).

## 4. What did not change

- Every export, every method signature, every error code.
- The envelope format and its version byte.
- The HKDF labels, which still read `expo-crypto-lib/v2/...`. They name the key derivation
  scheme, not the package version, and changing them would change every derived key.
- No native modules, no prebuild, still runs in Expo Go.

## 5. For contributors

- `expo-module-scripts` is gone. Its newest release targets SDK 56, which the version policy
  no longer allows. Jest, `jest-expo`, `ts-jest`, ESLint, and `eslint-config-universe` are
  now direct `devDependencies`.
- Jest 29 to 30, `jest-expo` 56 to 58, ESLint 9 to 10.
- The lint base is `eslint-config-universe/flat/default` instead of the React Native variant.
  This package contains no React code, and `eslint-plugin-react` does not yet run on ESLint 10.
- TypeScript stays on 6.0.x. TypeScript 7 exists, but `typescript-eslint` and `ts-jest` do
  not accept it yet.
- CI tests Node 22, 24, and 26, and pins npm 12.2.3.

## Open caveats

- **4.0.0 has not been run on a physical device.** The 20-check harness passes on SDK 58 in
  Expo Go on an Android 16 emulator, and both bundled apps bundle for Android and iOS, but
  the last run on a physical device was on SDK 54. iOS has never been verified on any
  version.
- `demo/` installs `expo-crypto-lib` from npm, so it runs 3.0.0 until 4.0.0 is published.
  `example/` packs the working tree and is the app that exercises this release.
- The production dependencies audit clean. The development tree carries moderate advisories
  from one package, `glob`, reached through Jest 30.5.2, which is the latest Jest. The two
  apps carry a moderate `minimatch` advisory reached through the Expo CLI at build time.
  Neither is part of the published package.
