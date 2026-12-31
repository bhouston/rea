# VerifyScript study (in progress)

The study uses VerifyScript 0.0.24. Install dependencies with `npm ci --ignore-scripts`, then run `npm run verify`. The current configuration verifies four functions: `elfNoteSectionStorage`, `isElfNotePadding`, and `peOptionalHeaderReadBytes`, and `hasDosMzMagic`. Their contracts cover note section classification, zero padding, PE optional-header read bounds, and DOS signature recognition; most of the project has not yet been checked.

Run `node --import tsx verifyscript.test.mjs` for the generated-input checks. These cover additional ELF, PE and Mach-O properties and do not establish proofs.
