import * as LosslessJSON from 'lossless-json';
import { Chunk } from '@codemirror/merge';
import { Text } from '@codemirror/state';
import { countChunkLines } from '../../components/ui/code-merge-diff.ts';

export const MAX_RULE_DIFF_ROWS = 200;

type JsonParseState =
  | { kind: 'empty' }
  | { kind: 'valid'; value: unknown }
  | { kind: 'invalid' };

type RuleDiffRow = { type: 'removed' | 'added'; text: string };
type RuleDiff = { count: number; rows: RuleDiffRow[]; truncated: boolean };

export function parseJsonInput(value: string): JsonParseState {
  if (!value.trim()) {
    return { kind: 'empty' };
  }
  try {
    return { kind: 'valid', value: LosslessJSON.parse(value) };
  } catch {
    return { kind: 'invalid' };
  }
}

export const normalizeTextForCompare = (value: string, ignoreBlankLines: boolean, compareAfterSort: boolean) => {
  let lines = value.replace(/\r\n?/g, '\n').split('\n');

  if (ignoreBlankLines) {
    lines = lines.filter((line) => line.trim().length > 0);
  }

  if (compareAfterSort) {
    lines = lines.slice().sort((left, right) => left.localeCompare(right));
  }

  return lines.join('\n');
};

export const normalizeParsedJson = (value: unknown, fallback: string, ignoreArrayOrder: boolean) => (
  LosslessJSON.stringify(sortJsonValue(value, ignoreArrayOrder), null, 4) ?? fallback
);

const sortJsonValue = (value: unknown, ignoreArrayOrder: boolean): unknown => {
  if (Array.isArray(value)) {
    const normalizedArray = value.map((entry) => sortJsonValue(entry, ignoreArrayOrder));

    if (!ignoreArrayOrder) {
      return normalizedArray;
    }

    return normalizedArray.slice().sort(compareNormalizedJsonValue);
  }

  if (LosslessJSON.isLosslessNumber(value)) {
    return value;
  }

  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, childValue]) => [key, sortJsonValue(childValue, ignoreArrayOrder)]),
    );
  }

  return value;
};

const compareNormalizedJsonValue = (left: unknown, right: unknown) => {
  const leftText = LosslessJSON.stringify(left) ?? '';
  const rightText = LosslessJSON.stringify(right) ?? '';
  return leftText.localeCompare(rightText);
};

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

export const buildRuleDiff = (leftText: string, rightText: string, maxRows = MAX_RULE_DIFF_ROWS): RuleDiff => {
  const leftDoc = Text.of(leftText.split('\n'));
  const rightDoc = Text.of(rightText.split('\n'));
  const chunks = Chunk.build(leftDoc, rightDoc, { scanLimit: 500 });
  let count = 0;
  let totalRows = 0;
  const rows: RuleDiffRow[] = [];

  for (const chunk of chunks) {
    count += countChunkLines(chunk, leftDoc, rightDoc);
    if (chunk.fromA !== chunk.toA) {
      const startLine = leftDoc.lineAt(chunk.fromA).number;
      const endLine = leftDoc.lineAt(chunk.endA).number;
      for (let line = startLine; line <= endLine; line += 1) {
        totalRows += 1;
        if (rows.length < maxRows) {
          rows.push({ type: 'removed', text: leftDoc.line(line).text });
        }
      }
    }
    if (chunk.fromB !== chunk.toB) {
      const startLine = rightDoc.lineAt(chunk.fromB).number;
      const endLine = rightDoc.lineAt(chunk.endB).number;
      for (let line = startLine; line <= endLine; line += 1) {
        totalRows += 1;
        if (rows.length < maxRows) {
          rows.push({ type: 'added', text: rightDoc.line(line).text });
        }
      }
    }
  }

  return { count, rows, truncated: totalRows > rows.length };
};

export const formatRuleDiffText = (leftText: string, rightText: string) => {
  const diff = buildRuleDiff(leftText, rightText, Number.POSITIVE_INFINITY);
  return diff.rows
    .map((row) => `${row.type === 'removed' ? '-' : '+'} ${row.text}`)
    .join('\n');
};
