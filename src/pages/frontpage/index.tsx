import { Popover } from '@base-ui/react/popover';
import { Link } from 'react-router-dom';
import ToolIcon from '@/components/layout/tool-icon';
import { prefetchToolPage, tools, toolGroups, type Tool } from '@/components/layout/tools';
import { useStoredState } from '@/hooks/use-stored-state';
import './style.css';

type FrontPageProps = {
  favorites: string[];
  onToggleFavorite: (path: string) => void;
};

function ToolLink({ tool, detailed = false }: { tool: Tool; detailed?: boolean }) {
  const prefetch = () => prefetchToolPage(tool.path);
  return (
    <Link className="directory-link" to={tool.path} onMouseEnter={prefetch} onFocus={prefetch} onPointerDown={prefetch}>
      <span className="tool-badge" data-group={tool.group}><ToolIcon name={tool.icon} /></span>
      <span><strong>{tool.title}</strong>{detailed && <small>{tool.description}</small>}</span>
    </Link>
  );
}

function toolListFromPaths(paths: string[]) {
  return paths.map((path) => tools.find((tool) => tool.path === path)).filter((tool): tool is Tool => Boolean(tool));
}

export default function FrontPage({ favorites, onToggleFavorite }: FrontPageProps) {
  const [compact, setCompact] = useStoredState('layout.compact', false);
  const favoriteTools = toolListFromPaths(favorites);

  return (
    <div className="directory">
      <header className="directory-heading">
        <h1>工具总览</h1><span>{tools.length} 个</span>
        {favoriteTools.length > 0 && (
          <section className="favorites" aria-label="我的收藏">
            <div className="favorites-inline">
              <ToolIcon name="star" />
              {favoriteTools.slice(0, 3).map(tool => <ToolLink key={tool.path} tool={tool} />)}
            </div>
            <Popover.Root>
              <Popover.Trigger className={favoriteTools.length > 3 ? 'favorites-trigger has-more' : 'favorites-trigger'} aria-label={`我的收藏，${favoriteTools.length} 个工具`}>
                <ToolIcon name="star" />{favoriteTools.length}
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner className="favorites-position" sideOffset={8} collisionPadding={12}>
                  <Popover.Popup className="favorites-popup">
                    <Popover.Title>我的收藏</Popover.Title>
                    {favoriteTools.map(tool => <ToolLink key={tool.path} tool={tool} />)}
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </section>
        )}
        <div role="group" aria-label="切换视图">
          {[false, true].map(list => (
            <button key={String(list)} type="button" title={list ? '列表视图' : '网格视图'}
              aria-label={list ? '列表视图' : '网格视图'} aria-pressed={compact === list} onClick={() => setCompact(list)}>
              <ToolIcon name={list ? 'list' : 'grid'} />
            </button>
          ))}
        </div>
      </header>
      {toolGroups.map((group) => (
        <section key={group} className="directory-group">
          <h2>{group}</h2>
          <div className={compact ? 'directory-list' : 'directory-grid'}>
            {tools.filter(tool => tool.group === group).map(tool => {
              const saved = favorites.includes(tool.path);
              const label = `${saved ? '取消收藏' : '收藏'}${tool.title}`;
              return (
                <div className="directory-item" key={tool.path}>
                  <ToolLink tool={tool} detailed />
                  <button className={`page-favorite-button${saved ? ' is-active' : ''}`} type="button"
                    aria-label={label} title={label} aria-pressed={saved} onClick={() => onToggleFavorite(tool.path)}>
                    <ToolIcon name="star" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
