import type { Chunk } from '@codemirror/merge';
import type { Text } from '@codemirror/state';

const changedLines = (doc: Text, from: number, to: number, end: number) =>
  from === to ? 0 : doc.lineAt(end).number - doc.lineAt(from).number + 1;

export const countChunkLines = (chunk: Chunk, left: Text, right: Text) => {
  const leftLines = changedLines(left, chunk.fromA, chunk.toA, chunk.endA);
  const rightLines = changedLines(right, chunk.fromB, chunk.toB, chunk.endB);
  const [change] = chunk.changes;
  if (leftLines && rightLines && chunk.changes.length === 1) {
    const leftStart = chunk.fromA + change.fromA;
    const rightStart = chunk.fromB + change.fromB;
    // A line appended at EOF can include the preceding unchanged line in the chunk.
    const appended = change.fromA === change.toA && leftStart === left.length
      && right.sliceString(rightStart, rightStart + 1) === '\n';
    const removed = change.fromB === change.toB && rightStart === right.length
      && left.sliceString(leftStart, leftStart + 1) === '\n';
    if (appended || removed) return Math.max(1, Math.max(leftLines, rightLines) - 1);
  }
  return Math.max(leftLines, rightLines);
};
