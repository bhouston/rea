# VerifyScript study (in progress)

The study uses VerifyScript 0.0.24. Install dependencies with `npm ci --ignore-scripts`, then run `npm run verify`. The current configuration verifies three functions: `elfNoteSectionStorage`, `isElfNotePadding`, and `peOptionalHeaderReadBytes`. Their contracts cover note section classification, zero padding, and PE optional-header read bounds; most of the project has not yet been checked.

Run `node --import tsx verifyscript.test.mjs` for the generated-input checks. These cover additional ELF, PE and Mach-O properties and do not establish proofs.
