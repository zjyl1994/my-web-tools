import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { Tooltip } from '@base-ui/react/tooltip';
import { Routes, Route, Link, useLocation } from "react-router-dom";

import FrontPage from '@/pages/frontpage';
import ToolIcon from '@/components/layout/tool-icon';
import ToolNavItem from '@/components/layout/tool-nav-item';
import ToolSearch from '@/components/layout/tool-search';
import ActionError from '@/components/ui/action-error';
import { useStoredList, useStoredState } from '@/hooks/use-stored-state';
import { useTheme, type ThemePreference } from '@/hooks/use-theme';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { getToolByPath, tools, toolGroups, type Tool } from '@/components/layout/tools';
import { scheduleIdle } from '@/utils/idle';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const loadMobileDrawer = () => import('@/components/layout/mobile-drawer');
const MobileDrawer = lazy(loadMobileDrawer);
const AboutPage = lazy(() => import('./pages/about'));

const toolPages = new Map(tools.map((tool) => [tool.path, lazy(tool.page)]));
const themeOrder: ThemePreference[] = ['system', 'light', 'dark'];
const CHUNK_RELOAD_KEY = 'chunk-reload-at';

const cn = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(' ');

function prefetchMobileDrawer() {
  void loadMobileDrawer().catch(() => undefined);
}

const decodeToolPath = (item: unknown) => (
  typeof item === 'string' && tools.some((tool) => tool.path === item) ? item : undefined
);

function normalizePath(pathname: string) {
  if (pathname.length <= 1) return pathname;
  return pathname.replace(/\/+$/, '') || '/';
}

function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk/i.test(message);
}

function PageSkeleton() {
  return (
    <div className="page-skeleton" role="status">
      <span className="app-visually-hidden">正在加载工具…</span>
      <span className="page-skeleton__bar page-skeleton__bar--block" />
      <span className="page-skeleton__bar page-skeleton__bar--line-wide" />
      <span className="page-skeleton__bar page-skeleton__bar--line" />
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="notfound-page">
      <h2>页面未找到</h2>
      <p className="ui-helper-text">链接可能已失效，或地址输入有误。</p>
      <Link className="ui-button ui-button--primary" to="/">返回工具总览</Link>
    </section>
  );
}

class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean; chunkError: boolean }> {
  state = { failed: false, chunkError: false };

  static getDerivedStateFromError() {
    return { failed: true, chunkError: false };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info);
    if (!isChunkLoadError(error)) {
      return;
    }
    try {
      const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0);
      if (!Number.isFinite(lastReload) || Date.now() - lastReload > 15000) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        window.location.reload();
        return;
      }
    } catch {
      // Storage may be blocked; fall through to the manual retry view.
    }
    this.setState({ chunkError: true });
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    const message = this.state.chunkError
      ? '应用资源加载失败，可能是版本已更新。请刷新页面重新加载。'
      : '当前页面加载失败。你可以通过导航打开其他工具，或刷新页面重试。';
    return (
      <div className="page-error">
        <ActionError message={message} />
        <button type="button" className="ui-button" onClick={() => window.location.reload()}>刷新页面</button>
      </div>
    );
  }
}

function App() {
  const location = useLocation();
  const pathname = normalizePath(location.pathname);
  const pwaInstall = usePwaInstall();
  const theme = useTheme();
  const [sidebarExpanded, setSidebarExpanded] = useStoredState('layout.sidebarExpanded', window.matchMedia('(min-width: 1181px)').matches);
  const [favoritePaths, setFavoritePaths] = useStoredList<string>('tools.favorites', decodeToolPath, true);
  const [recentPaths, setRecentPaths] = useStoredList<string>('tools.recent', decodeToolPath, true);
  const [navOpenPath, setNavOpenPath] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const navOpen = navOpenPath === pathname;
  const currentTool = getToolByPath(pathname);
  const isHome = pathname === '/';
  const isAbout = pathname === '/about';
  const isKnownPath = isHome || isAbout || Boolean(currentTool);
  const pageTitle = currentTool?.title ?? (isHome ? '工具总览' : isAbout ? '关于工具包' : '页面未找到');
  const favoriteTools = favoritePaths
    .map((path) => tools.find((tool) => tool.path === path))
    .filter((tool): tool is Tool => Boolean(tool));
  const recentTools = recentPaths
    .map((path) => tools.find((tool) => tool.path === path))
    .filter((tool): tool is Tool => Boolean(tool));
  const sidebarRecentTools = recentTools.filter((tool) => !favoritePaths.includes(tool.path)).slice(0, 4);
  const isFavorite = currentTool ? favoritePaths.includes(currentTool.path) : false;
  const nextTheme = themeOrder[(themeOrder.indexOf(theme.preference) + 1) % themeOrder.length];
  const themeLabel = theme.preference === 'system' ? '跟随系统' : theme.preference === 'light' ? '浅色' : '深色';
  const themeIcon = theme.preference === 'system' ? 'auto' : theme.preference === 'light' ? 'sun' : 'moon';

  useEffect(() => {
    document.title = `${pageTitle} · ${__SITE__.name}`;
  }, [pageTitle]);

  useEffect(() => {
    if (!currentTool) return;
    setRecentPaths((previous) => (
      previous[0] === currentTool.path
        ? previous
        : [currentTool.path, ...previous.filter((path) => path !== currentTool.path)].slice(0, 6)
    ));
  }, [currentTool, setRecentPaths]);

  useEffect(() => scheduleIdle(prefetchMobileDrawer, 2000), []);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) {
      return;
    }
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  const toggleFavorite = () => {
    if (!currentTool) return;
    setFavoritePaths((previous) => (
      previous.includes(currentTool.path)
        ? previous.filter((path) => path !== currentTool.path)
        : [...previous, currentTool.path]
    ));
  };

  const renderNavItems = (items: Tool[], disableTooltips: boolean) => items.map((tool) => (
    <ToolNavItem key={tool.path} to={tool.path} label={tool.title} icon={tool.icon} expanded={disableTooltips} />
  ));

  const renderNavigation = (disableTooltips: boolean) => (
    <Tooltip.Provider delay={300}><nav className="tool-navigation" aria-label="工具导航">
      <ToolNavItem to="/" label="工具总览" icon="home" expanded={disableTooltips} />
      {favoriteTools.length > 0 && (
        <div className="tool-nav-group" role="group" aria-label="收藏">
          <div className="tool-nav-group-label" aria-hidden="true">收藏</div>
          {renderNavItems(favoriteTools, disableTooltips)}
        </div>
      )}
      {sidebarRecentTools.length > 0 && (
        <div className="tool-nav-group" role="group" aria-label="最近使用">
          <div className="tool-nav-group-label" aria-hidden="true">最近使用</div>
          {renderNavItems(sidebarRecentTools, disableTooltips)}
        </div>
      )}
      {toolGroups.map((group) => (
        <div className="tool-nav-group" role="group" aria-label={group} key={group}>
          <div className="tool-nav-group-label" aria-hidden="true">{group}</div>
          {tools.filter((tool) => tool.group === group).map((tool) => (
            <ToolNavItem key={tool.path} to={tool.path} label={tool.title} icon={tool.icon} expanded={disableTooltips} />
          ))}
        </div>
      ))}
      <div className="tool-nav-group">
        <ToolNavItem to="/about" label="关于工具包" icon="info" expanded={disableTooltips} />
      </div>
    </nav></Tooltip.Provider>
  );

  return (
    <>
      <a className="app-skip-link" href="#main-content">跳转到内容</a>
      <header className="app-shell-header">
        <div className="app-shell-header-row">
          <Link className="app-brand" to="/">
            <img src={__SITE__.icon} width="28" height="28" alt="" />
            <span title={__SITE__.name}>{__SITE__.name}</span>
          </Link>
          <ToolSearch />
          <button
            type="button"
            className="app-theme-toggle"
            aria-label={`切换主题，当前：${themeLabel}`}
            title={`主题：${themeLabel}（点击切换）`}
            onClick={() => theme.setPreference(nextTheme)}
          >
            <ToolIcon name={themeIcon} />
          </button>
          <button
            type="button"
            className="app-nav-toggle"
            aria-label="打开工具导航"
            aria-controls="app-mobile-drawer"
            aria-expanded={navOpen}
            onPointerDown={prefetchMobileDrawer}
            onFocus={prefetchMobileDrawer}
            onClick={() => {
              prefetchMobileDrawer();
              setNavOpenPath(navOpen ? null : pathname);
            }}
          >
            <span className="app-nav-toggle-icon" aria-hidden="true"><span /><span /><span /></span>
          </button>
        </div>
      </header>
      {navOpen && (
        <Suspense fallback={null}>
          <MobileDrawer onClose={() => setNavOpenPath(null)}>
            {renderNavigation(true)}
          </MobileDrawer>
        </Suspense>
      )}
      <div className={cn('app-layout', sidebarExpanded && 'is-sidebar-expanded')}>
        <aside id="app-desktop-sidebar" className="app-sidebar">
          <button
            type="button"
            className="app-sidebar-toggle"
            aria-label={sidebarExpanded ? '收起导航' : '展开导航'}
            title={sidebarExpanded ? '收起导航' : '展开导航'}
            aria-expanded={sidebarExpanded}
            onClick={() => setSidebarExpanded((expanded) => !expanded)}
          >
            <ToolIcon name="sidebar" /><span>{sidebarExpanded ? '收起导航' : '展开导航'}</span>
          </button>
          {renderNavigation(sidebarExpanded)}
        </aside>
        <main id="main-content" ref={mainRef} className="app-shell-content" tabIndex={-1}>
          <div className={cn(
            'page-shell',
            isHome && 'page-shell--home',
            currentTool && `page-shell--${currentTool.layout}`,
            isAbout && 'page-shell--about',
          )}>
            {!isHome && (
              <div className="page-heading">
                <div className="page-heading__title-row">
                  <h1>{isKnownPath ? pageTitle : '页面未找到'}</h1>
                  {currentTool && (
                    <button
                      type="button"
                      className={cn('page-favorite-button', isFavorite && 'is-active')}
                      aria-pressed={isFavorite}
                      aria-label={isFavorite ? `取消收藏${currentTool.title}` : `收藏${currentTool.title}`}
                      title={isFavorite ? '取消收藏' : '收藏工具'}
                      onClick={toggleFavorite}
                    >
                      <ToolIcon name="star" />
                    </button>
                  )}
                </div>
                {currentTool?.description && <p className="page-heading__description">{currentTool.description}</p>}
              </div>
            )}
            <div className={cn('page-workspace', currentTool && `page-workspace--${currentTool.layout}`, isAbout && 'page-workspace--about')}>
              <PageErrorBoundary key={pathname}>
                <Suspense fallback={<PageSkeleton />}>
                  <Routes>
                    <Route path="/" element={(
                      <FrontPage
                        favorites={favoritePaths}
                        recent={recentPaths}
                        onClearRecent={() => setRecentPaths([])}
                        onRemoveFavorite={(path) => setFavoritePaths((previous) => previous.filter((item) => item !== path))}
                      />
                    )} />
                    {tools.map((tool) => {
                      const Page = toolPages.get(tool.path)!;
                      return <Route key={tool.path} path={tool.path} element={<Page />} />;
                    })}
                    <Route path="/about" element={<AboutPage {...pwaInstall} />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </PageErrorBoundary>
            </div>
          </div>
        </main>
      </div>
      <ToastContainer theme={theme.isDark ? 'dark' : 'light'} limit={3} />
    </>
  )
}

export default App;
