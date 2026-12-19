import { Suspense, lazy, useEffect, useState } from 'react';
import ToolIcon from './tool-icon';
import { scheduleIdle } from '@/utils/idle';

const shortcut = /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

const loadSearchDialog = () => import('./tool-search-dialog');
const SearchDialog = lazy(loadSearchDialog);

function prefetchSearchDialog() {
  void loadSearchDialog().catch(() => undefined);
}

export default function ToolSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const isCommandK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      const isSlash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;
      if (!isCommandK && !isSlash) return;
      if (isSlash) {
        if (open) return;
        const target = event.target as HTMLElement | null;
        if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) {
          return;
        }
      }
      event.preventDefault();
      if (isCommandK && open) {
        setOpen(false);
        return;
      }
      prefetchSearchDialog();
      setOpen(true);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  useEffect(() => scheduleIdle(prefetchSearchDialog, 1800), []);

  return <>
    <button
      type="button"
      className="tool-search-trigger"
      aria-label="搜索工具"
      aria-keyshortcuts="Control+K Meta+K /"
      title={`搜索工具（${shortcut} 或 /）`}
      onMouseEnter={prefetchSearchDialog}
      onFocus={prefetchSearchDialog}
      onPointerDown={prefetchSearchDialog}
      onClick={() => { prefetchSearchDialog(); setOpen(true); }}
    >
      <ToolIcon name="search" /><span>搜索工具</span><kbd>{shortcut}</kbd>
    </button>
    {open && (
      <Suspense fallback={<span className="app-visually-hidden" role="status">正在加载搜索…</span>}>
        <SearchDialog onClose={() => setOpen(false)} />
      </Suspense>
    )}
  </>;
}
