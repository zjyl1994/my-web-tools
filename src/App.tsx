import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { Tooltip } from '@base-ui/react/tooltip';
import { Routes, Route, Link, useLocation } from "react-router-dom";

import { RedstoneBackground, RedstoneLogo } from '@/components/layout/redstone';
import FrontPage from '@/pages/frontpage';
import ToolIcon from '@/components/layout/tool-icon';
import ToolNavItem from '@/components/layout/tool-nav-item';
import ToolSearch from '@/components/layout/tool-search';
import ActionError from '@/components/ui/action-error';
import { useStoredList, useStoredState } from '@/hooks/use-stored-state';
import { useTheme } from '@/hooks/use-theme';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { getToolByPath, tools, toolGroups } from '@/components/layout/tools';
import { scheduleIdle } from '@/utils/idle';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const loadMobileDrawer = () => import('@/components/layout/mobile-drawer');
const MobileDrawer = lazy(loadMobileDrawer);
const AboutPage = lazy(() => import('./pages/about'));

const toolPages = new Map(tools.map((tool) => [tool.path, lazy(tool.page)]));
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
      <span className="redstone-loader" aria-hidden="true" />
      <span className="page-skeleton__bar page-skeleton__bar--line-wide" />
      <span className="page-skeleton__bar page-skeleton__bar--line" />
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="notfound-page">
      <img src={__SITE__.icon} width="64" height="64" alt="" />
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
  const [navOpenPath, setNavOpenPath] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const sidebarRef = useRef<HTMLElement>(null);
  const navOpen = navOpenPath === pathname;
  const currentTool = getToolByPath(pathname);
  const [focusPath, setFocusPath] = useState<string | null>(null);
  const focused = focusPath === pathname;
  const isHome = pathname === '/';
  const isAbout = pathname === '/about';
  const pageTitle = currentTool?.title ?? (isHome ? '工具总览' : isAbout ? '关于工具箱' : '页面未找到');
  const isFavorite = currentTool ? favoritePaths.includes(currentTool.path) : false;
  const themeAction = theme.isDark ? '切换到浅色主题' : '切换到深色主题';

  useEffect(() => {
    if (!focused) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) setFocusPath(null);
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [focused]);

  useEffect(() => {
    document.title = isHome ? __SITE__.name : `${pageTitle} · ${__SITE__.name}`;
  }, [isHome, pageTitle]);

  useEffect(() => scheduleIdle(prefetchMobileDrawer, 2000), []);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) {
      return;
    }
    previousPath.current = pathname;
    setFocusPath(null);
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  useLayoutEffect(() => {
    const nav = sidebarRef.current?.querySelector('nav');
    if (!nav || focused) return;
    const updateFade = () => {
      nav.classList.toggle('can-scroll', nav.scrollTop + nav.clientHeight < nav.scrollHeight - 1);
    };
    const reveal = () => {
      const link = nav.querySelector('.is-active');
      if (link && nav.clientHeight) {
        const item = link.getBoundingClientRect();
        const frame = nav.getBoundingClientRect();
        if (item.bottom > frame.bottom - 16) nav.scrollTop += item.bottom - frame.bottom + 16;
        else if (item.top < frame.top) nav.scrollTop += item.top - frame.top - 8;
      }
      updateFade();
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    nav.addEventListener('scroll', updateFade);
    return () => {
      observer.disconnect();
      nav.removeEventListener('scroll', updateFade);
    };
  }, [pathname, sidebarExpanded, focused]);

  const toggleFavorite = (path: string) => {
    setFavoritePaths((previous) => (
      previous.includes(path)
        ? previous.filter((item) => item !== path)
        : [...previous, path]
    ));
  };

  const renderNavigation = (expanded: boolean) => (
    <Tooltip.Provider delay={300}><nav className="tool-navigation" aria-label="工具导航">
      <ToolNavItem to="/" label="工具总览" icon="home" expanded={expanded} />
      {toolGroups.map((group) => (
        <div className="tool-nav-group" role="group" aria-label={group} key={group}>
          <div className="tool-nav-group-label" aria-hidden="true">{group}</div>
          {tools.filter((tool) => tool.group === group).map((tool) => (
            <ToolNavItem key={tool.path} to={tool.path} label={tool.title} icon={tool.icon} expanded={expanded} />
          ))}
        </div>
      ))}
      <div className="tool-nav-group">
        <ToolNavItem to="/about" label="关于工具箱" icon="info" expanded={expanded} />
      </div>
    </nav></Tooltip.Provider>
  );

  return (
    <>
      {!focused && <RedstoneBackground />}
      <a className="app-skip-link" href="#main-content">跳转到内容</a>
      <header className="app-shell-header">
        <div className="app-shell-header-row">
          <RedstoneLogo />
          <ToolSearch />
          <button
            type="button"
            className="app-theme-toggle"
            aria-label={themeAction}
            title={themeAction}
            onClick={theme.toggle}
          >
            <ToolIcon name={theme.isDark ? 'moon' : 'sun'} />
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
      <div className={cn('app-layout', focused && 'is-focused', sidebarExpanded && 'is-sidebar-expanded')}>
        <aside ref={sidebarRef} id="app-desktop-sidebar" className="app-sidebar">
          {renderNavigation(sidebarExpanded)}
          <button
            type="button"
            className="app-sidebar-toggle"
            aria-label={sidebarExpanded ? '收起导航' : '展开导航'}
            title={sidebarExpanded ? '收起导航' : '展开导航'}
            aria-expanded={sidebarExpanded}
            onClick={() => setSidebarExpanded((expanded) => !expanded)}
          >
            <ToolIcon name="sidebar" />
          </button>
        </aside>
        <main id="main-content" ref={mainRef} className="app-shell-content" tabIndex={-1}>
          <div className={cn(
            'page-shell',
            isHome && 'page-shell--home',
            currentTool && `page-shell--${currentTool.layout}`,
            isAbout && 'page-shell--about',
            ['/kcal', '/pricecalc'].includes(pathname) && 'page-shell--compact',
            pathname === '/lottery' && 'page-shell--narrow',
          )}>
            {!isHome && (
              <div className="page-heading">
                <div className="page-heading__title-row">
                  {currentTool && <span className="tool-badge" data-group={currentTool.group}><ToolIcon name={currentTool.icon} /></span>}
                  <h1>{pageTitle}</h1>
                  {currentTool && (
                    <button
                      type="button"
                      className={cn('page-favorite-button', isFavorite && 'is-active')}
                      aria-pressed={isFavorite}
                      aria-label={isFavorite ? `取消收藏${currentTool.title}` : `收藏${currentTool.title}`}
                      title={isFavorite ? '取消收藏' : '收藏工具'}
                      onClick={() => toggleFavorite(currentTool.path)}
                    >
                      <ToolIcon name="star" />
                    </button>
                  )}
                  {currentTool?.layout === 'editor' && (
                    <button type="button" className="page-favorite-button focus-toggle" aria-pressed={focused}
                      title={focused ? '退出专注模式 (Esc)' : '专注模式'} aria-label={focused ? '退出专注模式' : '专注模式'}
                      onClick={() => setFocusPath(focused ? null : pathname)}>
                      <ToolIcon name={focused ? 'collapse' : 'expand'} />
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className={cn('page-workspace', currentTool && `page-workspace--${currentTool.layout}`, isAbout && 'page-workspace--about')}>
              <PageErrorBoundary key={pathname}>
                <Suspense fallback={<PageSkeleton />}>
                  <Routes>
                    <Route path="/" element={(
                      <FrontPage
                        favorites={favoritePaths}
                        onToggleFavorite={toggleFavorite}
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
