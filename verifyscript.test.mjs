import { hasDosMzMagic } from './src/domain/dosMz.ts';
import { fitsPeRvaSpan } from './src/native/pe/PeRvaSpans.ts';
import { peOptionalHeaderReadBytes, requirePeOptionalHeaderExtent } from './src/domain/peOptionalHeader.ts';
import { admitElfLoadSegment } from './src/domain/elfProgramHeader.ts';
import { findCounterexample } from '@verifyscript/core';
import { hasMachoMagic, inspectFatSliceBounds, readFatHeaderPrefix } from './src/domain/apple/machoContainer.ts';
import { computePeOverlay } from './src/domain/native/peOverlay.ts';
import { elfNoteSectionStorage, isElfNotePadding, readElfNoteHeader, readElfNoteFrame } from './src/domain/native/elfNoteLayout.ts';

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
const frameFailure = findCounterexample(
  (integer) => ({
    bytes: Uint8Array.from({ length: integer(0, 64) }, () => integer(0, 255)),
    littleEndian: integer(0, 1) === 1,
    alignment: integer(0, 1) === 1 ? 4 : 8,
    remaining: integer(0, 64),
  }),
  ({ bytes, littleEndian, alignment, remaining }) => {
    const header = readElfNoteHeader(bytes, littleEndian, 0, remaining);
    const frame = readElfNoteFrame(bytes, littleEndian, alignment, remaining);
    return (!header.ok || (header.value.namesz >= 0 && header.value.descsz >= 0 && header.value.type >= 0))
      && (!frame.ok || (frame.value.descriptor % alignment === 0
        && frame.value.next % alignment === 0
        && (frame.value.framing !== 'complete' || frame.value.next <= remaining)));
  },
  { numRuns: 5000 },
);
if (frameFailure) {
  console.error(frameFailure);
  process.exitCode = 1;
} else {
  console.log('ELF note header and frame: no counterexample in 5000 generated inputs');
}
const overlayFailure = findCounterexample(
  (integer) => {
    const fileSize = integer(1, 4096);
    const sizeOfHeaders = integer(0, fileSize);
    const pointer = integer(0, fileSize);
    const size = integer(0, fileSize - pointer);
    const alignment = integer(1, 1024);
    return { fileSize, headers: { sizeOfHeaders, sectionAlignment: alignment, fileAlignment: alignment,
      sections: [{ index: 0, name: 'section', pointerToRawData: pointer, sizeOfRawData: size, characteristics: 0 }] } };
  },
  ({ headers, fileSize }) => {
    const result = computePeOverlay(headers, fileSize, undefined);
    return result.file_size === fileSize && result.present === (result.image_end < fileSize);
  },
  { numRuns: 5000 },
);
if (overlayFailure) {
  console.error(overlayFailure);
  process.exitCode = 1;
} else {
  console.log('PE overlay: no counterexample in 5000 generated inputs');
}
const machoFailure = findCounterexample(
  (integer) => ({ bytes: Uint8Array.from({ length: integer(0, 8) }, () => integer(0, 255)) }),
  ({ bytes }) => bytes.length >= 4 || !hasMachoMagic(bytes),
  { numRuns: 5000 },
);
if (machoFailure) {
  console.error(machoFailure);
  process.exitCode = 1;
} else {
  console.log('Mach-O magic length: no counterexample in 5000 generated inputs');
}
const fatBoundsFailure = findCounterexample(
  (integer) => ({ declaration: { index: integer(0, 16), offset: integer(-20, 1000), size: integer(-20, 1000) },
    containerSize: integer(0, 1000), tableEnd: integer(0, 1000) }),
  ({ declaration, containerSize, tableEnd }) => {
    const result = inspectFatSliceBounds(declaration, containerSize, tableEnd);
    return result !== null || (declaration.offset >= tableEnd && declaration.size > 0
      && declaration.size <= containerSize - declaration.offset);
  },
  { numRuns: 5000 },
);
if (fatBoundsFailure) {
  console.error(fatBoundsFailure);
  process.exitCode = 1;
} else {
  console.log('Mach-O FAT slice bounds: no counterexample in 5000 generated inputs');
}
const fatPrefixFailure = findCounterexample(
  (integer) => ({ bytes: Uint8Array.from({ length: integer(0, 16) }, () => integer(0, 255)) }),
  ({ bytes }) => (readFatHeaderPrefix(bytes).state === 'unknown') === (bytes.length < 4),
  { numRuns: 5000 },
);
if (fatPrefixFailure) {
  console.error(fatPrefixFailure);
  process.exitCode = 1;
} else {
  console.log('Mach-O FAT prefix: no counterexample in 5000 generated inputs');
}
const segmentFailure = findCounterexample(
  (integer) => ({ segment: { virtualAddress: BigInt(integer(0, 100000)),
    memorySize: BigInt(integer(0, 100000)), fileSize: BigInt(integer(0, 100000)) },
    bits: integer(0, 1) === 1 ? 32 : 64 }),
  ({ segment, bits }) => !admitElfLoadSegment(segment, bits).ok || segment.fileSize <= segment.memorySize,
  { numRuns: 5000 },
);
if (segmentFailure) {
  console.error(segmentFailure);
  process.exitCode = 1;
} else {
  console.log('ELF load segment: no counterexample in 5000 generated inputs');
}
const optionalHeaderFailure = findCounterexample(
  (integer) => {
    const numbers = [NaN, Infinity, -Infinity, -0, integer(-10, 500)];
    return { sizeOfOptionalHeader: numbers[integer(0, 4)], available: numbers[integer(0, 4)] };
  },
  ({ sizeOfOptionalHeader, available }) => {
    const result = peOptionalHeaderReadBytes(sizeOfOptionalHeader, available);
    const finite = Number.isFinite(sizeOfOptionalHeader) && Number.isFinite(available);
    return (!finite || available < 0 || (result >= 0 && result <= available))
      && (!finite || sizeOfOptionalHeader < 0 || sizeOfOptionalHeader > available || result >= sizeOfOptionalHeader)
      && (!finite || available < 0 || result >= Math.min(available, 240))
      && (!finite || available >= 0 || result === 0);
  },
  { numRuns: 5000 },
);
if (optionalHeaderFailure) {
  console.error(optionalHeaderFailure);
  process.exitCode = 1;
} else {
  console.log('PE optional header read bounds: no counterexample in 5000 generated inputs');
}
const rvaFailure = findCounterexample(
  (integer) => {
    const values = [NaN, Infinity, -Infinity, -0, 4294967295, 4294967296,
      integer(-10, 10), 4294967296 + integer(-10, 10)];
    return { rva: values[integer(0, 7)], size: values[integer(0, 7)] };
  },
  ({ rva, size }) => {
    const result = fitsPeRvaSpan(rva, size);
    return (!result || (rva >= 0 && size > 0 && rva + size <= 4294967296))
      && (!(rva === 0 && size === 1) || result)
      && (!(rva === 4294967295 && size === 1) || result);
  },
  { numRuns: 5000 },
);
if (rvaFailure) {
  console.error(rvaFailure);
  process.exitCode = 1;
} else {
  console.log('PE RVA spans: no counterexample in 5000 generated inputs');
}
const optionalExtentFailure = findCounterexample(
  (integer) => ({ fileSize: integer(-100, 1000), offset: integer(-100, 1000), requiredBytes: integer(-100, 1000) }),
  ({ fileSize, offset, requiredBytes }) => {
    try {
      const result = requirePeOptionalHeaderExtent(fileSize, offset, requiredBytes);
      return result >= 0 && result >= requiredBytes;
    } catch {
      return true;
    }
  },
  { numRuns: 5000 },
);
if (optionalExtentFailure) {
  console.error(optionalExtentFailure);
  process.exitCode = 1;
} else {
  console.log('PE optional header extent: no counterexample in 5000 generated inputs');
}
const mzFailure = findCounterexample(
  (integer) => {
    const values = [0x4d, 0x5a, integer(0, 255)];
    return { bytes: Uint8Array.from({ length: integer(0, 8) }, () => values[integer(0, 2)]) };
  },
  ({ bytes }) => {
    const result = hasDosMzMagic(bytes);
    return (!result || (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a))
      && (!(bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) || result);
  },
  { numRuns: 5000 },
);
if (mzFailure) {
  console.error(mzFailure);
  process.exitCode = 1;
} else {
  console.log('DOS MZ signature: no counterexample in 5000 generated inputs');
}