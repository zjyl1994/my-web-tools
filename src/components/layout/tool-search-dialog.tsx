import { useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Link, useNavigate } from 'react-router-dom';
import ToolIcon from './tool-icon';
import { prefetchToolPage, searchTools } from './tools';

export default function ToolSearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const resultRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const navigate = useNavigate();
  const matches = searchTools(query);

  function openTool(path: string) {
    navigate(path);
    onClose();
  }

  function focusResult(index: number) {
    const next = Math.min(Math.max(index, 0), matches.length - 1);
    if (!matches.length) return;
    setActiveIndex(next);
    resultRefs.current[next]?.focus();
  }

  return (
    <Dialog.Root open onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <div className="ui-dialog-layer">
          <Dialog.Backdrop className="ui-dialog-backdrop" />
          <Dialog.Popup className="ui-dialog-popup tool-search-popup" initialFocus={input}>
            <div className="ui-dialog__header">
              <Dialog.Title className="ui-dialog__title">搜索工具</Dialog.Title>
              <Dialog.Close className="ui-close-button" aria-label="关闭搜索" onClick={onClose}>×</Dialog.Close>
            </div>
            <div className="tool-search-body">
              <input
                ref={input}
                className="ui-control"
                type="search"
                aria-label="工具名称或用途"
                placeholder="输入工具名称、拼音首字母或用途…"
                aria-describedby="tool-search-count"
                value={query}
                autoComplete="off"
                onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && matches[activeIndex]) {
                    event.preventDefault();
                    openTool(matches[activeIndex].path);
                  }
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    focusResult(0);
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    focusResult(matches.length - 1);
                  }
                }}
              />
              <p className="ui-helper-text" id="tool-search-count" role="status">{matches.length ? `${matches.length} 个匹配工具` : '没有找到匹配的工具，换个关键词试试。'}</p>
              <ul className="tool-search-results">
                {matches.map((tool, index) => (
                  <li key={tool.path}>
                    <Link
                      ref={(node) => { resultRefs.current[index] = node; }}
                      to={tool.path}
                      onClick={onClose}
                      onMouseEnter={() => { setActiveIndex(index); prefetchToolPage(tool.path); }}
                      onFocus={() => { setActiveIndex(index); prefetchToolPage(tool.path); }}
                      onPointerDown={() => prefetchToolPage(tool.path)}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowDown') { event.preventDefault(); focusResult(index + 1); }
                        if (event.key === 'ArrowUp') {
                          event.preventDefault();
                          if (index === 0) input.current?.focus(); else focusResult(index - 1);
                        }
                      }}
                      className={index === activeIndex ? 'is-active' : undefined}
                    >
                      <ToolIcon name={tool.icon} /><span><strong>{tool.title}</strong><small>{tool.group}</small></span><ToolIcon name="arrow" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
