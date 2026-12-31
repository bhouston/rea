import { findCounterexample } from '@verifyscript/core';
import { isElfNotePadding } from './src/domain/native/elfNoteLayout.ts';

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
