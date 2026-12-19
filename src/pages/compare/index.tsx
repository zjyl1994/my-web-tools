import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'react-toastify';

import { Button, ButtonGroup, ButtonToolbar } from '@/components/ui';
import CodeMergeView from '@/components/ui/code-merge-view';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import { useTextareaResize } from '@/hooks/use-basic';
import { useStoredState } from '@/hooks/use-stored-state';
import {
  buildRuleDiff,
  formatRuleDiffText,
  MAX_RULE_DIFF_ROWS,
  normalizeParsedJson,
  normalizeTextForCompare,
  parseJsonInput,
} from './utils';
import './style.css';

type CompareMode = 'text' | 'json';
const STORAGE_KEY_PREFIX = 'textarea_history_';

const narrow = window.matchMedia('(max-width: 700px)');
function subscribeWidth(onChange: () => void) {
  narrow.addEventListener('change', onChange);
  return () => narrow.removeEventListener('change', onChange);
}

const ComparePage: React.FC = () => {
  const stacked = useSyncExternalStore(subscribeWidth, () => narrow.matches);
  const first = stacked ? '上方' : '左侧';
  const second = stacked ? '下方' : '右侧';
  const { rows, textareaRef } = useTextareaResize<HTMLDivElement>('compare.merge', 22);
  const [mode, setMode] = useStoredState<CompareMode>('compare.mode', 'text', (value) => value === 'text' || value === 'json');
  const [ignoreBlankLines, setIgnoreBlankLines] = useStoredState('compare.ignore_blank_lines', false);
  const [compareAfterSort, setCompareAfterSort] = useStoredState('compare.compare_after_sort', false);
  const [ignoreArrayOrder, setIgnoreArrayOrder] = useStoredState('compare.ignore_array_order', false);
  const [leftValue, setLeftValue] = useStoredTextareaState('compare.left');
  const [rightValue, setRightValue] = useStoredTextareaState('compare.right');
  const [differenceCount, setDifferenceCount] = useState(0);
  const [clearTarget, setClearTarget] = useState<'left' | 'right' | null>(null);
  const [copiedDiff, setCopiedDiff] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const deferredLeft = useDeferredValue(leftValue);
  const deferredRight = useDeferredValue(rightValue);
  const rulesActive = mode === 'json' || ignoreBlankLines || compareAfterSort;

  const leftJson = useMemo(
    () => mode === 'json' ? parseJsonInput(deferredLeft) : null,
    [deferredLeft, mode],
  );
  const rightJson = useMemo(
    () => mode === 'json' ? parseJsonInput(deferredRight) : null,
    [deferredRight, mode],
  );

  const normalizedLeft = useMemo(() => {
    if (mode === 'text') {
      return normalizeTextForCompare(deferredLeft, ignoreBlankLines, compareAfterSort);
    }
    return leftJson?.kind === 'valid'
      ? normalizeParsedJson(leftJson.value, deferredLeft, ignoreArrayOrder)
      : deferredLeft;
  }, [compareAfterSort, deferredLeft, ignoreArrayOrder, ignoreBlankLines, leftJson, mode]);

  const normalizedRight = useMemo(() => {
    if (mode === 'text') {
      return normalizeTextForCompare(deferredRight, ignoreBlankLines, compareAfterSort);
    }
    return rightJson?.kind === 'valid'
      ? normalizeParsedJson(rightJson.value, deferredRight, ignoreArrayOrder)
      : deferredRight;
  }, [compareAfterSort, deferredRight, ignoreArrayOrder, ignoreBlankLines, mode, rightJson]);

  const ruleDiff = useMemo(
    () => rulesActive ? buildRuleDiff(normalizedLeft, normalizedRight) : null,
    [normalizedLeft, normalizedRight, rulesActive],
  );
  const rawDocuments = useMemo(
    () => ({ leftValue, rightValue }),
    [leftValue, rightValue],
  );
  const invalidSides = mode !== 'json'
    ? ''
    : [leftJson?.kind === 'invalid' && first, rightJson?.kind === 'invalid' && second].filter(Boolean).join('、');
  const displayDifferenceCount = rulesActive ? ruleDiff?.count ?? 0 : differenceCount;

  useEffect(() => () => {
    if (copyTimer.current !== null) {
      window.clearTimeout(copyTimer.current);
    }
  }, []);

  const swapSides = () => {
    const previousLeft = leftValue;
    setLeftValue(rightValue);
    setRightValue(previousLeft);
  };

  const clearSide = () => {
    if (clearTarget === 'left') setLeftValue('');
    if (clearTarget === 'right') setRightValue('');
    setClearTarget(null);
  };

  const copyDiff = () => {
    const text = formatRuleDiffText(normalizedLeft, normalizedRight);
    if (!text) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedDiff(true);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedDiff(false), 1600);
    }).catch((error: unknown) => {
      console.error(error);
      toast.error('无法写入剪贴板，请检查浏览器的剪贴板权限后重试。', { autoClose: 6000 });
    });
  };

  return (
    <div className="compare-page">
      <CodeMergeView
        documents={rawDocuments}
        onLeftChange={setLeftValue}
        onRightChange={setRightValue}
        onDifferenceCountChange={setDifferenceCount}
        leftTitle={first + (mode === 'json' ? ' JSON（原文）' : '内容')}
        rightTitle={second + (mode === 'json' ? ' JSON（原文）' : '内容')}
        rows={rows}
        resizeRef={textareaRef}
        diffEnabled={!rulesActive}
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

          <ButtonGroup>
            <Button variant="light" className="border" onClick={swapSides} disabled={!leftValue && !rightValue}>{stacked ? '交换上下' : '交换左右'}</Button>
            <Button variant="light" className="border" onClick={() => setClearTarget('left')} disabled={!leftValue}>清空{first}</Button>
            <Button variant="light" className="border" onClick={() => setClearTarget('right')} disabled={!rightValue}>清空{second}</Button>
            <Button variant="light" className="border" onClick={copyDiff} disabled={displayDifferenceCount === 0}>
              {copiedDiff ? '已复制差异' : '复制差异'}
            </Button>
          </ButtonGroup>
        </ButtonToolbar>

        <div className="compare-page__summary" role="status" aria-live="polite">
          {displayDifferenceCount === 0 ? '当前没有差异' : `共有 ${displayDifferenceCount} 行不同`}
          {invalidSides && <span className="text-danger"> · {invalidSides}不是有效 JSON，暂按原始文本对比</span>}
        </div>
      </div>

      {rulesActive && ruleDiff && (
        <section className="compare-rule-diff" aria-label="规则对比结果">
          <div className="compare-rule-diff__header">
            <strong>规则对比结果</strong>
            <span>按当前规则计算差异，编辑区保留原文</span>
          </div>
          {ruleDiff.rows.length > 0 ? (
            <div className="compare-rule-diff__lines" role="region" aria-label="差异行列表" tabIndex={0}>
              {ruleDiff.rows.map((row, index) => (
                <div key={`${row.type}-${index}`} className={`compare-rule-diff__row compare-rule-diff__row--${row.type}`}>
                  <span className="compare-rule-diff__sign" aria-hidden="true">{row.type === 'removed' ? '-' : '+'}</span>
                  <code>{row.text || ' '}</code>
                </div>
              ))}
            </div>
          ) : (
            <p className="ui-helper-text compare-rule-diff__empty">按当前规则没有差异。</p>
          )}
          {ruleDiff.truncated && (
            <p className="ui-helper-text">差异行较多，仅显示前 {MAX_RULE_DIFF_ROWS} 行。</p>
          )}
        </section>
      )}

      <ConfirmDialog
        open={clearTarget !== null}
        title={`清空${clearTarget === 'left' ? first : second}内容`}
        message="清空后内容将从编辑区移除，且无法通过编辑器撤销。"
        confirmLabel="清空"
        onConfirm={clearSide}
        onCancel={() => setClearTarget(null)}
      />
    </div>
  );
};


const useStoredTextareaState = (historyType: string, defaultValue = '') => {
  const storageKey = `${STORAGE_KEY_PREFIX}${historyType}`;
  return useStoredState(storageKey, defaultValue);
};

export default ComparePage;
