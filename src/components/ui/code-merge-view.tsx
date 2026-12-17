import * as React from 'react';

import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { MergeView } from '@codemirror/merge';
import { Annotation, EditorState, Transaction, type Extension } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { countChunkLines } from './code-merge-diff';

const cn = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(' ');

const externalChangeAnnotation = Annotation.define<boolean>();

const createEditorExtensions = (
  label: string,
  onChange: ((value: string) => void) | undefined,
  onEdit: () => void,
) => {
  const extensions: Extension[] = [
    lineNumbers(),
    history(),
    keymap.of([...defaultKeymap, ...historyKeymap]),
    EditorState.tabSize.of(2),
    EditorView.contentAttributes.of({ 'aria-label': label }),
    EditorView.lineWrapping,
    EditorView.updateListener.of((update) => {
      if (update.docChanged && !update.transactions.some((transaction) => transaction.annotation(externalChangeAnnotation))) {
        onEdit();
        onChange?.(update.state.doc.toString());
      }
    }),
  ];

  return extensions;
};

type CodeMergeViewProps = {
  documents: { leftValue: string; rightValue: string };
  onLeftChange?: (value: string) => void;
  onRightChange?: (value: string) => void;
  onDifferenceCountChange?: (count: number) => void;
  leftTitle?: string;
  rightTitle?: string;
  rows: number;
  resizeRef?: React.MutableRefObject<HTMLElement | null>;
  className?: string;
  diffEnabled?: boolean;
};

export const CodeMergeView = ({
  documents,
  onLeftChange,
  onRightChange,
  onDifferenceCountChange,
  leftTitle = '左侧内容',
  rightTitle = '右侧内容',
  rows,
  resizeRef,
  className,
  diffEnabled = true,
}: CodeMergeViewProps) => {
  const shellRef = React.useRef<HTMLDivElement | null>(null);
  const mergeHostRef = React.useRef<HTMLDivElement | null>(null);
  const mergeViewRef = React.useRef<MergeView | null>(null);
  const latestDocuments = React.useRef(documents);

  const setShellNode = React.useCallback((node: HTMLDivElement | null) => {
    shellRef.current = node;
    if (resizeRef) {
      resizeRef.current = node;
    }
  }, [resizeRef]);

  const reportDifferenceCount = React.useCallback((mergeView: MergeView) => {
    if (!onDifferenceCountChange) return;
    const left = mergeView.a.state.doc;
    const right = mergeView.b.state.doc;
    const count = mergeView.chunks.reduce((total, chunk) => total + countChunkLines(chunk, left, right), 0);
    onDifferenceCountChange(count);
  }, [onDifferenceCountChange]);

  React.useEffect(() => {
    if (!mergeHostRef.current) {
      return;
    }

    mergeHostRef.current.replaceChildren();

    const reportEdit = () => {
      if (mergeViewRef.current) reportDifferenceCount(mergeViewRef.current);
    };
    const mergeView = new MergeView({
      parent: mergeHostRef.current,
      a: {
        doc: latestDocuments.current.leftValue,
        extensions: createEditorExtensions(leftTitle, onLeftChange, reportEdit),
      },
      b: {
        doc: latestDocuments.current.rightValue,
        extensions: createEditorExtensions(rightTitle, onRightChange, reportEdit),
      },
      gutter: diffEnabled,
      highlightChanges: diffEnabled,
      diffConfig: diffEnabled ? undefined : { override: () => [] },
    });

    mergeViewRef.current = mergeView;

    return () => {
      mergeView.destroy();
      mergeViewRef.current = null;
    };
  }, [diffEnabled, leftTitle, onLeftChange, onRightChange, reportDifferenceCount, rightTitle]);

  React.useEffect(() => {
    latestDocuments.current = documents;
    const mergeView = mergeViewRef.current;
    if (!mergeView) {
      return;
    }

    updateViewDoc(mergeView.a, documents.leftValue);
    updateViewDoc(mergeView.b, documents.rightValue);
    reportDifferenceCount(mergeView);
  }, [diffEnabled, documents, leftTitle, onLeftChange, onRightChange, reportDifferenceCount, rightTitle]);

  return (
    <div
      ref={setShellNode}
      className={cn('ui-code-merge-shell', className)}
      style={{ height: `${rows * 1.5}rem` }}
    >
      <div className="ui-code-merge-frame">
        <div className="ui-code-merge-header" aria-hidden="true">
          <div className="ui-code-merge-header__item">{leftTitle}</div>
          <div className="ui-code-merge-header__item">{rightTitle}</div>
        </div>
        <div className="ui-code-merge-body">
          <div ref={mergeHostRef} className="ui-code-merge-view" />
        </div>
      </div>
    </div>
  );
};


const updateViewDoc = (view: EditorView, nextValue: string) => {
  const currentValue = view.state.doc.toString();
  if (currentValue === nextValue) {
    return;
  }

  view.dispatch({
    changes: { from: 0, to: currentValue.length, insert: nextValue },
    annotations: [externalChangeAnnotation.of(true), Transaction.addToHistory.of(false)],
  });
};

export default CodeMergeView;
