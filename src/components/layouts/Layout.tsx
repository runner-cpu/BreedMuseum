import { Globe, Menu, Monitor, Moon, Search, Sun } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useSettings } from '@/contexts/AppSettings';
import { COLLECTION_SUMMARY, COLLECTION_VERSION } from '@/data/collectionSummary';
import { publicAsset } from '@/lib/publicAsset';
import LocalAssistant from '@/components/assistant/LocalAssistant';

interface LayoutProps {
  children: ReactNode;
  searchValue: string;
  onSearchChange: (value: string) => void;
}
export default function Layout({ children, searchValue, onSearchChange }: LayoutProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t, setLanguage, theme, setTheme } = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpener = useRef<HTMLButtonElement | null>(null);
  const mobileSearch = useRef<HTMLInputElement | null>(null);
  const mobileNav = useRef<HTMLElement | null>(null);
  const openMenu = (button: HTMLButtonElement) => {
    menuOpener.current = button;
    setMenuOpen(true);
  };
  // 主导航把首页介绍与地图探索分开；档案与馆史页不再作为独立入口。
  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/explore', label: t('nav.map') },
    { to: '/encyclopedia', label: t('nav.encyclopedia') },
    { to: '/dashboard', label: t('nav.dashboard') },
    { to: '/arcade', label: t('nav.arcade') },
    // 对比是浏览流程的收束动作，放在主导航末尾，避免抢占探索入口。
    { to: '/compare', label: t('nav.compare') },
  ];
  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  useEffect(() => {
    setMenuOpen(false);
    const main = document.getElementById('main-content');
    if (main) main.scrollTop = 0;
  }, [pathname]);
  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setMenuOpen(false);
    // 站内检索统一落到百科：那里有搜索框、省份/濒危筛选与可翻阅的结果列表。
    // 旧实现跳去 /explore?search=，但探索页并不读取 search 参数，等于静默丢词。
    const keyword = searchValue.trim();
    navigate(keyword ? '/encyclopedia?scope=all&search=' + encodeURIComponent(keyword) : '/encyclopedia?scope=all');
  };
  const utilities = <>
    <DropdownMenu><DropdownMenuTrigger asChild><button type="button" aria-label={t('layout.changeTheme')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-white/10"><ThemeIcon className="h-5 w-5" /></button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-popover text-popover-foreground">{(['light', 'dark', 'system'] as const).map(mode => <DropdownMenuItem key={mode} onClick={() => setTheme(mode)} className="min-h-11">{t('theme.' + mode)}{theme === mode ? ' ✓' : ''}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
    <DropdownMenu><DropdownMenuTrigger asChild><button type="button" aria-label={t('layout.changeLang')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-white/10"><Globe className="h-5 w-5" /></button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-popover text-popover-foreground"><DropdownMenuItem className="min-h-11" onClick={() => setLanguage('zh')}>简体中文</DropdownMenuItem><DropdownMenuItem className="min-h-11" onClick={() => setLanguage('en')}>English · 中文品种资料</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
  </>;
  return <div className="flex h-dvh min-h-0 w-full flex-col overflow-hidden">
    <a className="skip-link" href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>{t('layout.skip')}</a>
    <header className="shrink-0 z-40 bg-museum-ink dark:bg-stage-panel text-museum-paper border-b border-white/10">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-1 px-3 sm:gap-2 sm:px-4 2xl:gap-4 2xl:px-6">
        <NavLink to="/" aria-label={t('layout.home')} className="shrink-0 rounded-lg">
          <BrandLogo compact className="xl:hidden h-10 w-10" /><BrandLogo className="hidden xl:block h-12 w-[224px] 2xl:w-[252px]" />
        </NavLink>
        <span className="flex-1 font-serif text-sm lg:hidden">{t('layout.shortName')}</span>
        <nav aria-label={t('layout.mainNav')} className="hidden lg:flex items-center gap-1">
          {navItems.map(item => <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => 'min-h-11 inline-flex items-center whitespace-nowrap rounded-lg px-3 text-sm transition-colors ' + (isActive ? 'bg-white/15 text-white font-semibold' : 'text-museum-paper/80 hover:bg-white/10')}>{item.label}</NavLink>)}
        </nav>
        <form role="search" onSubmit={handleSearch} className="ml-auto hidden lg:block">
          <Input type="search" aria-label={t('layout.searchBreeds')} value={searchValue} onChange={e => onSearchChange(e.target.value)} placeholder={t('layout.searchPlaceholder')} className="min-h-11 w-36 xl:w-44 border-white/25 bg-white/10 text-white placeholder:text-white/65" />
        </form>
        <div className="hidden lg:flex">{utilities}</div>
        <LocalAssistant />
        <button type="button" aria-label={t('layout.openSearch')} data-focus-search aria-haspopup="dialog" onClick={event => openMenu(event.currentTarget)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-white/10 lg:hidden"><Search className="h-5 w-5" /></button>
        <button type="button" aria-label={t('layout.openMenu')} aria-haspopup="dialog" onClick={event => openMenu(event.currentTarget)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-white/10 lg:hidden"><Menu className="h-5 w-5" /></button>
      </div>
    </header>
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetContent
        closeLabel={t('layout.closePanel')}
        className="w-[min(90vw,360px)] overflow-y-auto bg-museum-ink text-museum-paper border-white/20 p-6"
        onOpenAutoFocus={event => {
          const target = menuOpener.current?.hasAttribute('data-focus-search')
            ? mobileSearch.current
            : mobileNav.current?.querySelector<HTMLAnchorElement>('a');
          if (target) {
            event.preventDefault();
            target.focus();
          }
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          menuOpener.current?.focus();
        }}
      >
        <SheetTitle className="text-museum-paper">{t('layout.navTitle')}</SheetTitle>
        <SheetDescription className="text-museum-paper/70">{t('layout.navDesc')}</SheetDescription>
        <form role="search" onSubmit={handleSearch} className="mt-6 flex gap-2"><Input ref={mobileSearch} type="search" aria-label={t('layout.searchBreeds')} value={searchValue} onChange={e => onSearchChange(e.target.value)} className="min-h-11 min-w-0 bg-white/10 border-white/25 text-white" /><button type="submit" aria-label={t('layout.startSearch')} className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-white/15"><Search className="h-5 w-5" /></button></form>
        <nav ref={mobileNav} aria-label={t('layout.mobileNav')} className="my-6 flex flex-col gap-2">{navItems.map(item => <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setMenuOpen(false)} className={({ isActive }) => 'flex min-h-11 items-center rounded-lg px-4 ' + (isActive ? 'bg-white/15 border-l-2 border-museum-gold' : 'hover:bg-white/10')}>{item.label}</NavLink>)}</nav>
        <div className="flex items-center gap-3 border-t border-white/20 pt-4">{utilities}<span className="text-xs text-museum-paper/75">{t('layout.appearanceLang')}</span></div>
      </SheetContent>
    </Sheet>
    <div className="flex flex-1 min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <main id="main-content" tabIndex={-1} className={'flex-1 min-w-0 min-h-0 overflow-y-auto outline-none ' + (pathname === '/' ? 'relative' : '')}><div className="page-fade h-full">{children}</div></main>
      </div>
    </div>
    <footer className="relative z-10 shrink-0 bg-museum-ink dark:bg-stage-panel text-museum-paper/85 px-4 py-2 text-center text-xs leading-relaxed">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span className="hidden sm:inline">{t('layout.footerTagline')} {COLLECTION_SUMMARY.total.toLocaleString('zh-CN')} {t('layout.unitRecords')}<span className="hidden sm:inline"> · {t('layout.updated')} {COLLECTION_VERSION}</span></span>
        <span className="hidden sm:inline" aria-hidden="true">·</span>
        <a className="underline underline-offset-2 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-museum-gold" href={publicAsset('privacy.html')}>{t('layout.privacyLink')}</a>
        <a className="underline underline-offset-2 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-museum-gold" href={publicAsset('privacy.html#images')}>{t('layout.imageSources')}</a>
        <a className="underline underline-offset-2 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-museum-gold" href={publicAsset('audit/')}>{t('layout.qualityReport')}</a>
      </div>
      {t('layout.narrativesZh') && <span className="ml-2 hidden sm:inline">{t('layout.narrativesZh')}</span>}
    </footer>
  </div>;
}
