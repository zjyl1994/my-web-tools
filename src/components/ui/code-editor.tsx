import * as React from 'react';
import { Annotation, Compartment, EditorState, StateEffect } from '@codemirror/state';
import { EditorView, lineNumbers, placeholder as editorPlaceholder } from '@codemirror/view';

const externalChangeAnnotation = Annotation.define<boolean>();

const cn = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(' ');

type CodeEditorProps = {
  ariaLabel?: string;
  value: string;
  onChange: (value: string, options?: { coalesce?: boolean }) => void;
  rows: number;
  resizeRef?: React.MutableRefObject<HTMLElement | null>;
  spellCheck?: boolean;
  className?: string;
  lineWrapping?: boolean;
  language?: 'plain' | 'json';
  enableLanguageHighlight?: boolean;
  enableLanguageFolding?: boolean;
  readOnly?: boolean;
};

export const CodeEditor = ({
  ariaLabel = '编辑内容',
  value,
  onChange,
  rows,
  resizeRef,
  spellCheck = false,
  className,
  lineWrapping = false,
  language = 'plain',
  enableLanguageHighlight = false,
  enableLanguageFolding = false,
  readOnly = false,
}: CodeEditorProps) => {
  const shellRef = React.useRef<HTMLDivElement | null>(null);
  const editorHostRef = React.useRef<HTMLDivElement | null>(null);
  const editorViewRef = React.useRef<EditorView | null>(null);

  const [languageCompartment] = React.useState(() => new Compartment());

  const setShellNode = React.useCallback((node: HTMLDivElement | null) => {
    shellRef.current = node;
    if (resizeRef) {
      resizeRef.current = node;
    }
  }, [resizeRef]);

  const extensions = React.useMemo(() => {
    const next = [
      lineNumbers(),
      editorPlaceholder('输入或粘贴需要处理的内容…'),
      EditorState.readOnly.of(readOnly),
      EditorView.editable.of(!readOnly),
      EditorView.contentAttributes.of({ spellcheck: spellCheck ? 'true' : 'false', 'aria-label': ariaLabel }),
      languageCompartment.of([]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !update.transactions.some((transaction) => transaction.annotation(externalChangeAnnotation))) {
          onChange(update.state.doc.toString(), { coalesce: true });
        }
      }),
    ];

    if (lineWrapping) {
      next.push(EditorView.lineWrapping);
    }

    return next;
  }, [ariaLabel, languageCompartment, lineWrapping, onChange, readOnly, spellCheck]);

  const initialEditor = React.useRef({ value, extensions });
  const skippedInitialReconfigure = React.useRef(false);

  React.useEffect(() => {
    if (!editorHostRef.current || editorViewRef.current) {
      return;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: initialEditor.current.value,
        extensions: initialEditor.current.extensions,
      }),
      parent: editorHostRef.current,
    });

    editorViewRef.current = view;

    return () => {
      view.destroy();
      editorViewRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const view = editorViewRef.current;
    if (!view) {
      return;
    }
    if (language !== 'json') {
      view.dispatch({ effects: languageCompartment.reconfigure([]) });
      return;
    }
    let cancelled = false;
    void import('./code-editor-json').then(({ createJsonExtensions }) => {
      if (cancelled || !editorViewRef.current) {
        return;
      }
      editorViewRef.current.dispatch({
        effects: languageCompartment.reconfigure(createJsonExtensions({
          highlight: enableLanguageHighlight,
          folding: enableLanguageFolding,
        })),
      });
    }).catch((error) => console.error(error));
    return () => { cancelled = true; };
  }, [enableLanguageFolding, enableLanguageHighlight, language, languageCompartment]);

  React.useEffect(() => {
    if (!editorViewRef.current) {
      return;
    }
    if (!skippedInitialReconfigure.current) {
      skippedInitialReconfigure.current = true;
      return;
    }

    editorViewRef.current.dispatch({
      effects: StateEffect.reconfigure.of(extensions),
    });
  }, [extensions]);

  React.useEffect(() => {
    const view = editorViewRef.current;
    if (!view) {
      return;
    }

    const currentLength = view.state.doc.length;
    if (value.length === currentLength) {
      if (value === view.state.doc.toString()) {
        return;
      }
    }

    view.dispatch({
      changes: { from: 0, to: currentLength, insert: value },
      annotations: externalChangeAnnotation.of(true),
    });
  }, [value]);

  return (
    <div
      ref={setShellNode}
      className={cn('ui-code-editor-shell', 'textarea-font', readOnly && 'is-readonly', className)}
      style={{ height: `${rows * 1.5}rem` }}
    >
      <div ref={editorHostRef} className="ui-code-editor" />
    </div>
  );
};

export default CodeEditor;
