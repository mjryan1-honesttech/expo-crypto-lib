# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

History before 3.0.0 lives in the migration guides rather than here, because the detail
matters more than a list: [v1 to v2](docs/v1-to-v2.md) and [v2 to v3](docs/v2-to-v3.md).

## [4.0.0] - 2026-12-14

No change to cryptographic output or to the API. Data written by 2.0.0 and 3.0.0 is fully
readable, and existing recovery phrases derive the same keys. See [v3 to v4](docs/v3-to-v4.md).

### Changed

- **Breaking:** `@noble/ciphers`, `@noble/curves`, `@noble/hashes`, `@scure/base`, and
  `@scure/bip39` moved from 1.x to 2.x, which are published as ES modules only. Jest suites
  that import this package must allow `@noble` and `@scure` through `transformIgnorePatterns`.
- **Breaking:** `engines.node` raised from `>=22.0.0` to `>=22.12.0`, the first release that
  can `require()` an ES module. Older Node versions fail to load the package with
  `ERR_REQUIRE_ESM`.
- The five cryptographic dependencies are declared as exact versions instead of `^` ranges,
  the same way those packages pin each other. Updates to them reach consumers through
  releases of this package.
- The `peerDependencies` floor stays at `>=56.0.0`, and from this release it moves only when
  the code needs a newer Expo SDK. A new SDK no longer forces a new major. The N and N-1
  window still governs the bundled apps and the npm version used for development.
- The bundled `example/` and `demo/` apps moved from Expo SDK 57 to 58.
- Development tooling no longer goes through `expo-module-scripts`, `jest-expo`, or
  `eslint-config-universe`. Tests run on Jest 30 with `ts-jest`, lint on ESLint 10 with
  `typescript-eslint`, and formatting is checked by Prettier directly. The development
  dependency tree went from over 1,000 packages to under 400.
- CI runs the full suite on Node 22, 24, and 26, loads the built package in plain Node on
  each, and again on Node 22.12.0, the `engines` floor. It also runs for pull requests into
  `release/**` branches.
- The published tarball no longer includes `docs/publishing.md`, which is maintainer-only.

### Added

- A known-answer test that pins the derived identity and local keys to the values produced
  by 3.0.0.
- Registry signature and attestation verification in CI, and tiered dependency auditing
  that holds production dependencies to a stricter threshold than build tooling.

### Security

- `createExpoRandomValues()` no longer falls back to returning the buffer unfilled when
  `expo-crypto` exposes no `getRandomValues`. No supported SDK lacks it, so the path could not
  be reached, but it would have produced all-zero keys and nonces with no error. It now
  throws.
- Installs in this repository run no lifecycle scripts, and a new resolution will not pick a
  release less than 7 days old. Dependabot waits the same 7 days.
- GitHub Actions are pinned to commit hashes, and only the two publishing jobs can request
  the publishing identity.

### Fixed

- Cleared the 3 critical and 6 high advisories that had accumulated in the development
  dependency tree since 3.0.0. The `minimatch` override, which had come to pin a vulnerable
  10.x release, now targets the fixed 11.x line.

## [3.0.0] - 2026-08-01

No cryptographic or API changes. Data written by 2.0.0 is fully readable — `src/` is
byte-identical to the `v2.0.0` tag. The major reflects a narrowed support window only. See
[v2 to v3](docs/v2-to-v3.md).

### Changed

- **Breaking:** `peerDependencies` on `expo`, `expo-crypto`, and `expo-secure-store` moved
  from `*` to `>=56.0.0`. Installing on Expo SDK 55 or older now fails with `ERESOLVE`. Use
  `expo-crypto-lib@2` on older SDKs.
- **Breaking:** `engines.node` raised from `>=20.19.4` to `>=22.0.0`, following Node 20's
  end-of-life on 2026-04-30. This surfaces as an `EBADENGINE` warning rather than a failure
  unless `engine-strict=true` is set.
- Adopted a supported-version policy of the latest major of Expo and npm, or the one before
  it (N and N-1), enforced on every CI build and weekly by `npm run check:versions`.
- The bundled `example/` and `demo/` apps moved from Expo SDK 54 to 57.

### Fixed

- Cleared all 12 outstanding moderate advisories in the development dependency tree by
  updating the Expo build toolchain.

### Removed

- The `postcss` dependency override, which no longer had anything to override.

[4.0.0]: https://github.com/mjryan1-honesttech/expo-crypto-lib/releases/tag/v4.0.0
[3.0.0]: https://github.com/mjryan1-honesttech/expo-crypto-lib/releases/tag/v3.0.0
