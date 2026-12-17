import { Link } from 'react-router-dom';
import ToolIcon from '@/components/layout/tool-icon';
import { prefetchToolPage, tools, toolGroups, type Tool } from '@/components/layout/tools';

type FrontPageProps = {
  favorites: string[];
  recent: string[];
};

function DirectoryItem({ tool }: { tool: Tool }) {
  const prefetch = () => prefetchToolPage(tool.path);
  return (
    <Link
      className="tool-directory-item"
      to={tool.path}
      onMouseEnter={prefetch}
      onFocus={prefetch}
      onPointerDown={prefetch}
    >
      <span className="tool-directory-icon"><ToolIcon name={tool.icon} /></span>
      <span className="tool-directory-copy"><strong>{tool.title}</strong><span>{tool.description}</span></span>
      <ToolIcon name="arrow" className="tool-directory-arrow" />
    </Link>
  );
}

function ToolGrid({ items }: { items: Tool[] }) {
  return <div className="tool-directory-grid">{items.map((tool) => <DirectoryItem key={tool.path} tool={tool} />)}</div>;
}

function toolListFromPaths(paths: string[]) {
  return paths.map((path) => tools.find((tool) => tool.path === path)).filter((tool): tool is Tool => Boolean(tool));
}

export default function FrontPage({ favorites, recent }: FrontPageProps) {
  const favoriteTools = toolListFromPaths(favorites);
  const recentTools = toolListFromPaths(recent).filter((tool) => !favorites.includes(tool.path));
  return (
    <div>
      <section className="tool-directory" aria-labelledby="tool-directory-title">
        <div className="section-heading"><h1 id="tool-directory-title">全部工具</h1><span>{tools.length} 个工具</span></div>
        {recentTools.length > 0 && (
          <div className="directory-group">
            <h2>最近使用</h2>
            <ToolGrid items={recentTools} />
          </div>
        )}
        {favoriteTools.length > 0 && (
          <div className="directory-group">
            <h2>收藏工具</h2>
            <ToolGrid items={favoriteTools} />
          </div>
        )}
        {toolGroups.map((group) => (
          <div className="directory-group" key={group}>
            <h2>{group}</h2>
            <ToolGrid items={tools.filter((tool) => tool.group === group)} />
          </div>
        ))}
      </section>
    </div>
  );
}
