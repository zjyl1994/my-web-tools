import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Tooltip } from '@base-ui/react/tooltip';
import { Routes, Route, Link, useLocation } from "react-router-dom";

import FrontPage from '@/pages/frontpage';
import ToolIcon from '@/components/layout/tool-icon';
import ToolNavItem from '@/components/layout/tool-nav-item';
import ToolSearch from '@/components/layout/tool-search';
import ActionError from '@/components/ui/action-error';
import { useStoredState } from '@/hooks/use-stored-state';
import { usePrefersDark } from '@/hooks/use-prefers-dark';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { tools, toolGroups } from '@/components/layout/tools';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const TimestampPage = lazy(() => import('./pages/timestamp'));
const DateCalcPage = lazy(() => import('./pages/datecalc'));
const RandomPage = lazy(() => import('./pages/random'));
const UuidPage = lazy(() => import('./pages/uuid'));
const ComparePage = lazy(() => import('./pages/compare'));
const JsonPage = lazy(() => import('./pages/json'));
const EncoderPage = lazy(() => import('./pages/encoder'));
const TextProcPage = lazy(() => import('./pages/textproc'));
const CodeCalcPage = lazy(() => import('./pages/code'));
const SQLFmtPage = lazy(() => import('./pages/sqlfmt'));
const KcalCalcPage = lazy(() => import('./pages/kcal'));
const LotteryPage = lazy(() => import('./pages/lottery'));
const LazyGoPage = lazy(() => import('./pages/lazygo'));
const PriceCalcPage = lazy(() => import('./pages/pricecalc'));
const JwtPage = lazy(() => import('./pages/jwt'));
const AboutPage = lazy(() => import('./pages/about'));
const BarcodePage = lazy(() => import('./pages/barcode'));
const ImageCompressPage = lazy(() => import('./pages/imagecompress'));

const cn = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(' ');

function normalizePath(pathname: string) {
  if (pathname.length <= 1) return pathname;
  return pathname.replace(/\/+$/, '') || '/';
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

class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info);
  }

  render() {
    if (this.state.failed) {
      return <ActionError message="当前页面加载失败。你可以通过导航打开其他工具，或刷新页面重试。" />;
    }
    return this.props.children;
  }
}

function App() {
  const location = useLocation();
  const pathname = normalizePath(location.pathname);
  const pwaInstall = usePwaInstall();
  const [sidebarExpanded, setSidebarExpanded] = useStoredState('layout.sidebarExpanded', window.matchMedia('(min-width: 1181px)').matches);
  const [navOpenPath, setNavOpenPath] = useState<string | null>(null);
  const prefersDark = usePrefersDark();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const navOpen = navOpenPath === pathname;
  const currentTool = tools.find((tool) => tool.path === pathname);
  const isHome = pathname === '/';
  const isAbout = pathname === '/about';
  const isKnownPath = isHome || isAbout || Boolean(currentTool);
  const pageTitle = currentTool?.title ?? (isHome ? '工具总览' : isAbout ? '关于工具包' : '页面未找到');

  useEffect(() => {
    document.title = `${pageTitle} · ${__SITE__.name}`;
  }, [pageTitle]);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) {
      return;
    }
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  const renderNavigation = (disableTooltips: boolean) => (
    <Tooltip.Provider delay={300}><nav className="tool-navigation" aria-label="工具导航">
      <ToolNavItem to="/" label="工具总览" icon="home" expanded={disableTooltips} />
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
          <button type="button" className="app-nav-toggle" aria-label="打开工具导航" aria-controls="app-mobile-drawer" aria-expanded={navOpen} onClick={() => setNavOpenPath(navOpen ? null : pathname)}>
            <span className="app-nav-toggle-icon" aria-hidden="true"><span /><span /><span /></span>
          </button>
        </div>
      </header>
      <Dialog.Root
        open={navOpen}
        onOpenChange={(open) => setNavOpenPath(open ? pathname : null)}
      >
        <Dialog.Portal>
          <div className="app-mobile-drawer-layer">
            <Dialog.Backdrop className="app-mobile-drawer-backdrop" />
            <Dialog.Popup id="app-mobile-drawer" className="app-mobile-drawer">
              <div className="app-mobile-drawer__header">
                <Dialog.Title className="app-mobile-drawer__title">工具导航</Dialog.Title>
                <Dialog.Close className="ui-close-button" aria-label="关闭工具导航">
                  <span aria-hidden="true">×</span>
                </Dialog.Close>
              </div>
              <div className="app-mobile-drawer__body">{renderNavigation(true)}</div>
            </Dialog.Popup>
          </div>
        </Dialog.Portal>
      </Dialog.Root>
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
                <h1>{isKnownPath ? pageTitle : '页面未找到'}</h1>
                {currentTool?.description && <p className="page-heading__description">{currentTool.description}</p>}
              </div>
            )}
            <div className={cn('page-workspace', currentTool && `page-workspace--${currentTool.layout}`, isAbout && 'page-workspace--about')}>
              <PageErrorBoundary key={pathname}>
                <Suspense fallback={<PageSkeleton />}>
                  <Routes>
                    <Route path="/" element={<FrontPage />} />
                    <Route path="/timestamp" element={<TimestampPage />} />
                    <Route path="/datecalc" element={<DateCalcPage />} />
                    <Route path="/random" element={<RandomPage />} />
                    <Route path="/uuid" element={<UuidPage />} />
                    <Route path="/compare" element={<ComparePage />} />
                    <Route path="/json" element={<JsonPage />} />
                    <Route path="/encoder" element={<EncoderPage />} />
                    <Route path="/kcal" element={<KcalCalcPage />} />
                    <Route path="/code" element={<CodeCalcPage />} />
                    <Route path="/sqlfmt" element={<SQLFmtPage />} />
                    <Route path="/textproc" element={<TextProcPage />} />
                    <Route path="/lottery" element={<LotteryPage />} />
                    <Route path="/about" element={<AboutPage {...pwaInstall} />} />
                    <Route path="/lazygo" element={<LazyGoPage />} />
                    <Route path="/pricecalc" element={<PriceCalcPage />} />
                    <Route path="/jwt" element={<JwtPage />} />
                    <Route path="/imagecompress" element={<ImageCompressPage />} />
                    <Route path="/qrcode" element={<BarcodePage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </PageErrorBoundary>
            </div>
          </div>
        </main>
      </div>
      <ToastContainer theme={prefersDark ? 'dark' : 'light'} limit={3} />
    </>
  )
}

export default App;
