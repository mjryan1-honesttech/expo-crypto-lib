# v3 to v4: what changed and why

v4 changes **no cryptographic output and no API**. It moves the cryptographic
dependencies to their 2.x line, which is published as ES modules only, and that raises the
minimum Node version. The Expo SDK floor does not move.

**Migration reality, stated up front:** there is no data to migrate. Data encrypted with
2.0.0 or 3.0.0 decrypts unchanged under 4.0.0, and existing recovery phrases derive the same
keys. In an Expo or React Native app, upgrading is a version bump. The one thing that may
need a config line is a Jest suite that imports this package: see
[Jest needs one config line](#jest-needs-one-config-line).

---

## At a glance

| | v3.0.0 | v4.0.0 |
| --- | --- | --- |
| Envelope format, key derivation, wordlist | | **identical** |
| Public API | | **identical** |
| `@noble/*` and `@scure/*` | 1.x, `^` ranges | 2.x (ES modules only), exact versions |
| `engines.node` | `>=22.0.0` | `>=22.12.0` |
| `peerDependencies` on `expo`, `expo-crypto`, `expo-secure-store` | `>=56.0.0` | `>=56.0.0` (unchanged) |
| Expo SDK the bundled apps and device harness run on | 57 | 58 |

---

## 1. Your data is unaffected, and that is verifiable

Unlike v3, `src/` is not byte-identical to the previous release, so the claim needs more
than an empty diff. `git diff v3.0.0 -- src/` shows these changes:

- Import paths in `envelope.ts`, `hpke.ts`, and `kdf.ts`. The 2.x libraries use explicit
  `.js` subpaths, for example `@noble/hashes/sha2.js` in place of `@noble/hashes/sha256`.
- In `kdf.ts`, the two HKDF `info` labels are now encoded to UTF-8 bytes before the call.
  The 2.x API accepts only bytes. The 1.x API accepted a string and UTF-8 encoded it
  internally, so the bytes that reach HKDF are the same.
- `envelope.ts` and `hpke.ts` each carried a private copy of a byte-concatenation helper.
  Both now use `concatBytes` from `@noble/hashes`, which does the same thing.
- The Expo adapter lost its fallbacks for missing platform functions. See
  [Hardening in this release](#4-hardening-in-this-release).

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

### Node older than 22.12 cannot load the package

The published `dist` is CommonJS and its cryptographic dependencies are now ES modules.
Node can `require()` an ES module starting with 22.12.0, so `engines.node` moved to
`>=22.12.0`. This one is not just a warning: on Node 22.11.0 loading the package throws
`ERR_REQUIRE_ESM`. On 22.12.0 it loads; Node 22.12 may print an `ExperimentalWarning` about
it, which 22.13 and later do not. CI loads the built package on Node 22.12.0 on every run.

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

## 3. Why a major, and why the Expo floor did not move

The two changes above can break a Node consumer or a test suite, so this is a major.

The Expo side is different, and it is a change of policy from v3. v3 said the published
`peerDependencies` floor would follow the supported window (the latest Expo SDK or the one
before it) and that each move would be a new major. Nothing in this package needs a newer SDK
than 56: the Expo adapter calls `getRandomValues` from `expo-crypto` and three functions from
`expo-secure-store`, all present in SDK 56. Moving the floor anyway would have locked out
SDK 56 for no technical reason, and would force a new major every time Expo ships an SDK.

From v4 on:

- The **peer floor moves only when the code needs a newer SDK**. It stays `>=56.0.0`, and
  still has no upper bound, for the reason given in
  [v2 to v3](v2-to-v3.md#3-why-the-floor-has-no-ceiling).
- The **N and N-1 window still applies to what this repository runs**: the bundled apps, and
  the npm version used for development. `npm run check:versions` enforces that.

What that means in practice: v4 is developed and verified on SDK 58. SDK 56 and 57 install
and are expected to work, but they are not exercised by this repository's apps. On SDK 55 or
older, use `expo-crypto-lib@2`.

## 4. Hardening in this release

- **Random values fail closed.** `createExpoRandomValues()` used to fall back to returning the
  buffer untouched if `expo-crypto` exposed no `getRandomValues`. No supported SDK lacks it, so
  the path could not be reached, but it would have produced all-zero keys and nonces with no
  error. It now throws.
- **Exact versions for the cryptographic dependencies.** The five `@noble` and `@scure`
  packages are declared as exact versions, the same way those packages pin each other. You get
  one copy of each in your bundle, and updates to them arrive through releases of this package.
- **CI loads what you load.** The test suite compiles the ES-module-only dependencies before
  running them, so it never exercised a plain `require()` of the built package. CI now does
  that on Node 22, 24, and 26, and on the 22.12.0 floor.

## 5. What did not change

- Every export, every method signature, every error code.
- The envelope format and its version byte.
- The HKDF labels, which still read `expo-crypto-lib/v2/...`. They name the key derivation
  scheme, not the package version, and changing them would change every derived key.
- No native modules, no prebuild, still runs in Expo Go.

## 6. For contributors

- `expo-module-scripts`, `jest-expo`, `babel-preset-expo`, and `eslint-config-universe` are
  gone. The tests never loaded Expo or React Native, so the development tooling no longer
  follows the Expo SDK. The development dependency tree went from over 1,000 packages to
  under 400.
- Tests run on Jest 30 with `ts-jest` alone, which also compiles the ES-module-only
  cryptographic dependencies.
- Lint is ESLint 10 with `typescript-eslint`. Formatting is checked by Prettier directly:
  `npm run format:check`. `npm run ci` runs both.
- The repository's `.npmrc` files set `ignore-scripts=true` and `min-release-age=7`: installs
  run no lifecycle scripts, and a new resolution will not pick a release less than a week old.
  Dependabot waits the same 7 days. Build before publishing by hand, because `prepublishOnly`
  no longer runs.
- GitHub Actions are pinned to commit hashes, and only the two publishing jobs can request
  the publishing identity.
- TypeScript stays on 6.0.x. TypeScript 7 exists, but `typescript-eslint` and `ts-jest` do
  not accept it yet.
- CI runs the full suite on Node 22, 24, and 26, and pins npm 12.2.3.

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
