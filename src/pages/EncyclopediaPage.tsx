import { ArrowUpRight, BookOpen, GitCompare, MapPin, Search, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BreedImage, hasBreedImage } from '@/components/common/BreedImage';
import { CategorySidebar } from '@/components/common/CategorySidebar';
import { RecordActions } from '@/components/common/RecordActions';
import { RecordDrawer } from '@/components/common/RecordDrawer';
import { useSettings } from '@/contexts/AppSettings';
import { useMuseum } from '@/contexts/MuseumContext';
import { getBreedMetadata } from '@/data/breedMetadata';
import { findBreedById } from '@/data/breedSearch';
import { catalogFilters, filterCatalog } from '@/data/catalogSearch';
import { COLLECTION_SUMMARY } from '@/data/collectionSummary';
import { getVerificationLevel } from '@/data/verification';
import { categoryLabel, fill, levelLabel, provinceLabel } from '@/lib/displayLabels';
import '@/styles/catalog.css';

const PAGE_SIZE = 24;

export default function EncyclopediaPage() {
  const [params, setParams] = useSearchParams();
  const { t, language } = useSettings();
  const { compareIds, toggleCompare, isInCompare } = useMuseum();
  const [count, setCount] = useState(PAGE_SIZE);
  const opener = useRef<HTMLElement | null>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const { all, options, search, category, province, level, protectedOnly } = catalogFilters(params);
  const selected = findBreedById(params.get('breed') ?? '');
  const hasFilters = Boolean(search || category || province || level || protectedOnly);
  const filters = new URLSearchParams(params);
  filters.delete('breed');
  const filterKey = filters.toString();
  const rows = useMemo(() => filterCatalog(new URLSearchParams(filterKey)), [filterKey]);
  const alternativeCount = useMemo(() => {
    if (rows.length || all) return 0;
    const expanded = new URLSearchParams(filterKey);
    expanded.set('scope', 'all');
    return filterCatalog(expanded).length;
  }, [all, rows.length, filterKey]);
  // 关闭详情时，保留已展开的列表以及触发按钮所在的滚动位置。
  useEffect(() => { setCount(PAGE_SIZE); }, [filterKey]);
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'scope') {
      const valid = catalogFilters(next);
      for (const facet of ['province', 'category', 'level'] as const) if (!valid[facet]) next.delete(facet);
    }
    setParams(next, { replace: true });
  };
  const open = (id: string, button: HTMLElement) => {
    opener.current = button;
    update('breed', id);
  };
  const reset = () => setParams(all ? { scope: 'all' } : {}, { replace: true });
  const compareUrl = compareIds.length ? `/compare?ids=${compareIds.join(',')}` : '/compare';
  const compareLink = (
    <Link to={compareUrl} className="catalog-action">
      {t('enc.compareSelected')} {compareIds.length} / 4 <ArrowUpRight size={16} aria-hidden="true" />
    </Link>
  );
  const compareButton = (id: string) => {
    const added = isInCompare(id);
    return (
      <button type="button" className="catalog-compare" aria-pressed={added} onClick={() => toggleCompare(id)} disabled={!added && compareIds.length >= 4}>
        <GitCompare size={15} aria-hidden="true" />{t(added ? 'enc.inCompare' : compareIds.length >= 4 ? 'enc.limit' : 'enc.addCompare')}
      </button>
    );
  };
  const maximum = compareIds.length >= 4 && <p role="status" className="text-sm text-stage-muted">{t('enc.maximum')}</p>;
  const format = (value: number) => value.toLocaleString(language === 'en' ? 'en-US' : 'zh-CN');
  return (
    <div className="min-h-full bg-stage text-stage-fg">
      <div className="museum-encyclopedia-layout">
        <CategorySidebar selected={category || null} options={options.categories} onSelect={value => update('category', value || '')} />
        <div className="museum-encyclopedia-main min-w-0 px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
          <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-serif text-3xl">{t('enc.title')}</h1>
            <div className="catalog-scope" role="group" aria-label={t('enc.scope')}>
              {[false, true].map(full => (
                <button key={String(full)} type="button" aria-pressed={all === full} onClick={() => update('scope', full ? 'all' : '')}>
                  {t(full ? 'enc.full' : 'enc.photos')} <span>{format(full ? COLLECTION_SUMMARY.total : COLLECTION_SUMMARY.visibleTotal)}</span>
                </button>
              ))}
            </div>
          </header>
          <section aria-label={t('enc.searchAria')} className="catalog-filters">
            <label className="relative min-w-0">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-stage-muted" aria-hidden="true" />
              <input ref={searchBox} type="search" aria-label={t('enc.searchAria')} placeholder={t('enc.searchPlaceholder')} value={search} onChange={event => update('search', event.target.value)} />
            </label>
            <select aria-label={t('enc.filterProvinceAria')} value={province} onChange={event => update('province', event.target.value)}>
              <option value="">{t('enc.allProvinces')}</option>
              {options.provinces.map(value => <option key={value} value={value}>{provinceLabel(value, language)}</option>)}
            </select>
            <select aria-label={t('enc.filterEndangeredAria')} value={level} onChange={event => update('level', event.target.value)}>
              <option value="">{t('enc.allLevels')}</option>
              {options.levels.map(value => <option key={value} value={value}>{levelLabel(value, language)}</option>)}
            </select>
            <label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-stage-gold" checked={protectedOnly} onChange={event => update('protected', event.target.checked ? '1' : '')} />{t('detail.protectionNational')}</label>
          </section>
          {(protectedOnly || category === '蜂') && <p className="mt-2 text-sm leading-6 text-stage-muted">{t('enc.protectionScope')}</p>}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 border-b border-stage-border py-2 text-sm">
            <div className="flex flex-wrap items-center gap-x-3">
              <span role="status">{t('enc.showing')} <strong className="tabular-nums">{format(rows.length)}</strong> {t('enc.unitRecords')}</span>
              {hasFilters && <button type="button" onClick={reset} className="catalog-action">{t('enc.clearFilters')}</button>}
              {!!rows.length && <button type="button" className="catalog-action" onClick={event => open(rows[crypto.getRandomValues(new Uint32Array(1))[0] % rows.length].id, event.currentTarget)}><Shuffle size={15} aria-hidden="true" />{t('enc.random')}</button>}
            </div>
            <RecordActions rows={rows} />
            {compareLink}
            {maximum}
          </div>
          {rows.length ? (
            <>
              <section aria-label={t('enc.resultsAria')} className="catalog-grid">
                {rows.slice(0, count).map(breed => {
                  const name = language === 'en' && breed.englishName ? breed.englishName : breed.name;
                  const photo = hasBreedImage(breed.image);
                  const national = getBreedMetadata(breed).protectionStatus === 'national-list';
                  return (
                    <article key={breed.id} className="catalog-card">
                      <button type="button" className="flex w-full flex-1 flex-col text-left" onClick={event => open(breed.id, event.currentTarget)} aria-label={fill(t('enc.viewBreed'), { name })}>
                        {photo ? (
                          <BreedImage src={breed.image} alt={fill(t('enc.imageAlt'), { name })} category={breed.category} breedName={breed.name} className="aspect-[1.55] w-full" />
                        ) : (
                          <span className="catalog-text-record"><BookOpen size={36} strokeWidth={1.25} aria-hidden="true" />{t('enc.noPhoto')}</span>
                        )}
                        <span className="block w-full px-4 pb-3 pt-4">
                          <span className="flex items-center justify-between gap-2 font-serif text-xl">{name}<ArrowUpRight className="shrink-0 text-stage-gold" size={17} aria-hidden="true" /></span>
                          <span className="mt-1 block text-xs text-stage-muted">{language === 'en' ? breed.name : breed.englishName}</span>
                          <span className="mt-3 flex flex-wrap items-center gap-1 text-xs text-stage-muted">
                            <MapPin size={13} aria-hidden="true" />{provinceLabel(breed.province, language)} · {categoryLabel(breed.category, language)} · {levelLabel(breed.endangered, language)}
                          </span>
                        </span>
                      </button>
                      <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-stage-border px-4 py-2 text-xs">
                        <span className="py-1 text-stage-muted">{t(national ? 'detail.protectionNational' : `verify.${getVerificationLevel(breed)}`)}</span>
                        {compareButton(breed.id)}
                      </div>
                    </article>
                  );
                })}
              </section>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                {compareIds.length > 0 && compareLink}
                {count < rows.length ? (
                  <button type="button" onClick={() => setCount(n => n + PAGE_SIZE)} className="catalog-compare">{fill(t('enc.loadMore'), { n: format(rows.length - count) })}</button>
                ) : <p className="text-xs text-stage-muted">{t('enc.allShown')}</p>}
              </div>
            </>
          ) : (
            <div className="py-16 text-center">
              <h2 className="font-serif text-xl">{t('enc.noResult')}</h2>
              <p className="mb-4 mt-2 text-sm text-stage-muted">{t('enc.noResultHint')}</p>
              {alternativeCount > 0 && <button type="button" className="catalog-compare" onClick={() => update('scope', 'all')}>{fill(t('enc.expand'), { n: format(alternativeCount) })}</button>}
              <button type="button" onClick={reset} className="catalog-action mx-4">{t('enc.clearFilters')}</button>
            </div>
          )}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-stage-border pt-4 text-xs text-stage-muted">
            <span>{t('enc.footerNote')}</span><Link to="/dashboard" className="catalog-action">{t('enc.viewScope')}</Link>
          </footer>
        </div>
      </div>
      {selected && (
        <RecordDrawer key={selected.id} breed={selected} close={() => update('breed', '')} restoreFocus={() => (opener.current ?? searchBox.current)?.focus({ preventScroll: true })}>
          <div className="flex flex-wrap items-center justify-between gap-2">{compareButton(selected.id)}{compareLink}{maximum}</div>
        </RecordDrawer>
      )}
    </div>
  );
}
