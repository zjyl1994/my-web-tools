import { json } from '@codemirror/lang-json';
import { foldGutter, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { tags } from '@lezer/highlight';

const codeEditorHighlightStyle = HighlightStyle.define([
  { tag: tags.propertyName, color: 'var(--ui-syntax-key)' },
  { tag: tags.string, color: 'var(--ui-syntax-string)' },
  { tag: tags.number, color: 'var(--ui-syntax-number)' },
  { tag: [tags.bool, tags.null], color: 'var(--ui-syntax-literal)' },
]);

export function createJsonExtensions(options: { highlight: boolean; folding: boolean }): Extension[] {
  const extensions: Extension[] = [json()];
  if (options.highlight) {
    extensions.push(syntaxHighlighting(codeEditorHighlightStyle));
  }
  if (options.folding) {
    extensions.push(foldGutter());
  }
  return extensions;
}
