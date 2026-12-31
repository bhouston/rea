import { findCounterexample } from '@verifyscript/core';
import { elfNoteSectionStorage, isElfNotePadding } from './src/domain/native/elfNoteLayout.ts';

const failure = findCounterexample(
  (integer) => ({ bytes: Uint8Array.from({ length: integer(0, 64) }, () => integer(0, 3)) }),
  ({ bytes }) => isElfNotePadding(bytes) === bytes.every((byte) => byte === 0),
  { numRuns: 5000 },
);
if (failure) {
  console.error(failure);
  process.exitCode = 1;
} else {
  console.log('isElfNotePadding: no counterexample in 5000 generated inputs');
}

const sectionFailure = findCounterexample(
  (integer) => ({ section: { type: integer(-2, 10), compressed: integer(0, 1) === 1 } }),
  ({ section }) => {
    const result = elfNoteSectionStorage(section);
    return (result === 'not-note') === (section.type !== 7)
      && (result !== 'compressed' || section.compressed)
      && (result !== 'uncompressed' || !section.compressed);
  },
  { numRuns: 5000 },
);
if (sectionFailure) {
  console.error(sectionFailure);
  process.exitCode = 1;
} else {
  console.log('elfNoteSectionStorage: no counterexample in 5000 generated inputs');
}