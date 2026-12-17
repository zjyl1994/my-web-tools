import { useDeferredValue, useMemo, useState } from 'react';
import * as LosslessJSON from 'lossless-json';

import { Button, ButtonGroup, ButtonToolbar } from '@/components/ui';
import CodeMergeView from '@/components/ui/code-merge-view';
import { useTextareaResize } from '@/hooks/use-basic';
import { useStoredState } from '@/hooks/use-stored-state';
import './style.css';

type CompareMode = 'text' | 'json';
const STORAGE_KEY_PREFIX = 'textarea_history_';

type JsonParseState =
  | { kind: 'empty' }
  | { kind: 'valid'; value: unknown }
  | { kind: 'invalid' };

function parseJsonInput(value: string): JsonParseState {
  if (!value.trim()) {
    return { kind: 'empty' };
  }
  try {
    return { kind: 'valid', value: LosslessJSON.parse(value) };
  } catch {
    return { kind: 'invalid' };
  }
}

const ComparePage: React.FC = () => {
  const { rows, textareaRef } = useTextareaResize<HTMLDivElement>('compare.merge', 22);
  const [mode, setMode] = useStoredState<CompareMode>('compare.mode', 'text', (value) => value === 'text' || value === 'json');
  const [ignoreBlankLines, setIgnoreBlankLines] = useStoredState('compare.ignore_blank_lines', false);
  const [compareAfterSort, setCompareAfterSort] = useStoredState('compare.compare_after_sort', false);
  const [ignoreArrayOrder, setIgnoreArrayOrder] = useStoredState('compare.ignore_array_order', false);
  const [leftValue, setLeftValue] = useStoredTextareaState('compare.left');
  const [rightValue, setRightValue] = useStoredTextareaState('compare.right');
  const [differenceCount, setDifferenceCount] = useState(0);
  const deferredLeft = useDeferredValue(leftValue);
  const deferredRight = useDeferredValue(rightValue);

  const leftJson = useMemo(
    () => mode === 'json' ? parseJsonInput(deferredLeft) : null,
    [deferredLeft, mode],
  );
  const rightJson = useMemo(
    () => mode === 'json' ? parseJsonInput(deferredRight) : null,
    [deferredRight, mode],
  );

  const leftOutput = useMemo(() => {
    if (mode === 'text') {
      return normalizeTextForCompare(deferredLeft, ignoreBlankLines, compareAfterSort);
    }
    return leftJson?.kind === 'valid'
      ? normalizeParsedJson(leftJson.value, deferredLeft, ignoreArrayOrder)
      : deferredLeft;
  }, [compareAfterSort, deferredLeft, ignoreArrayOrder, ignoreBlankLines, leftJson, mode]);

  const rightOutput = useMemo(() => {
    if (mode === 'text') {
      return normalizeTextForCompare(deferredRight, ignoreBlankLines, compareAfterSort);
    }
    return rightJson?.kind === 'valid'
      ? normalizeParsedJson(rightJson.value, deferredRight, ignoreArrayOrder)
      : deferredRight;
  }, [compareAfterSort, deferredRight, ignoreArrayOrder, ignoreBlankLines, mode, rightJson]);

  const compareState = useMemo(
    () => ({ leftValue: leftOutput, rightValue: rightOutput }),
    [leftOutput, rightOutput],
  );
  const invalidSides = mode !== 'json'
    ? ''
    : [leftJson?.kind === 'invalid' && '左侧', rightJson?.kind === 'invalid' && '右侧'].filter(Boolean).join('、');

  return (
    <div className="compare-page">
      <CodeMergeView
        documents={compareState}
        onLeftChange={setLeftValue}
        onRightChange={setRightValue}
        onDifferenceCountChange={setDifferenceCount}
        leftTitle={mode === 'json' ? '左侧 JSON' : '左侧内容'}
        rightTitle={mode === 'json' ? '右侧 JSON' : '右侧内容'}
        rows={rows}
        resizeRef={textareaRef}
      />

      <div className="compare-page__toolbar">
        <ButtonToolbar>
          <ButtonGroup>
            <Button
              variant={mode === 'text' ? 'primary' : 'light'}
              aria-pressed={mode === 'text'}
              className="border"
              onClick={() => setMode('text')}
            >
              文本模式
            </Button>
            <Button
              variant={mode === 'json' ? 'primary' : 'light'}
              aria-pressed={mode === 'json'}
              className="border"
              onClick={() => setMode('json')}
            >
              JSON 模式
            </Button>
          </ButtonGroup>

          {mode === 'text' ? (
            <ButtonGroup>
              <Button
                variant="light"
                aria-pressed={ignoreBlankLines}
                className={`border${ignoreBlankLines ? ' is-active' : ''}`}
                onClick={() => setIgnoreBlankLines((current) => !current)}
              >
                忽略空白行
              </Button>
              <Button
                variant="light"
                aria-pressed={compareAfterSort}
                className={`border${compareAfterSort ? ' is-active' : ''}`}
                onClick={() => setCompareAfterSort((current) => !current)}
              >
                排序后对比
              </Button>
            </ButtonGroup>
          ) : (
            <ButtonGroup>
              <Button
                variant="light"
                aria-pressed={ignoreArrayOrder}
                className={`border${ignoreArrayOrder ? ' is-active' : ''}`}
                onClick={() => setIgnoreArrayOrder((current) => !current)}
              >
                忽略数组顺序
              </Button>
            </ButtonGroup>
          )}
        </ButtonToolbar>

        <div className="compare-page__summary" role="status" aria-live="polite">
          {differenceCount === 0 ? '当前没有差异' : `共有 ${differenceCount} 行不同`}
          {invalidSides && <span className="text-danger"> · {invalidSides}不是有效 JSON，暂按原始文本对比</span>}
        </div>
      </div>
    </div>
  );
};

const normalizeLines = (value: string) => value.replace(/\r\n?/g, '\n').split('\n');

const normalizeTextForCompare = (value: string, ignoreBlankLines: boolean, compareAfterSort: boolean) => {
  let lines = normalizeLines(value);

  if (ignoreBlankLines) {
    lines = lines.filter((line) => line.trim().length > 0);
  }

  if (compareAfterSort) {
    lines = lines.slice().sort((left, right) => left.localeCompare(right));
  }

  return lines.join('\n');
};

const normalizeParsedJson = (value: unknown, fallback: string, ignoreArrayOrder: boolean) => (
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

const useStoredTextareaState = (historyType: string, defaultValue = '') => {
  const storageKey = `${STORAGE_KEY_PREFIX}${historyType}`;
  return useStoredState(storageKey, defaultValue);
};

export default ComparePage;
