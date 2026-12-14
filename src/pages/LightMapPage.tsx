import { ArrowUpRight, BarChart3, BookOpen, GitCompare, Map as MapIcon, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import FeaturedRail from '@/components/effects/FeaturedRail';
import SpotlightHero from '@/components/effects/SpotlightHero';
import { useSettings } from '@/contexts/AppSettings';
import { COLLECTION_SUMMARY as summary } from '@/data/collectionSummary';
import { HOME_ALL_CATEGORY_COUNTS } from '@/data/homeHighlights';
import { getCategorySvgIcon } from '@/lib/categorySvgIcons';
import { categoryLabel } from '@/lib/displayLabels';
import { publicAsset } from '@/lib/publicAsset';
import '@/styles/light-map-page.css';

/** 首屏只取经过数据测试的摘要。打开馆藏、地图或提问时才加载品种库。 */
export default function LightMapPage() {
  const { t, language } = useSettings();
  const stats = [
    { label: 'home.statTotalLabel', value: summary.total, to: '/encyclopedia?scope=all' },
    { label: 'home.statVisibleLabel', value: summary.visibleTotal, to: '/encyclopedia' },
    { label: 'home.statProtectedLabel', value: summary.nationalProtectedMatches, to: '/encyclopedia?scope=all&protected=1' },
    { label: 'home.mappedSites', value: summary.visibleClusters, to: '/explore' },
  ];
  const entries = [
    { to: '/explore', icon: MapIcon, key: 'Map' },
    { to: '/encyclopedia?scope=all', icon: BookOpen, key: 'Enc' },
    { to: '/dashboard', icon: BarChart3, key: 'Dash' },
    { to: '/arcade', icon: Sparkles, key: 'Arcade' },
    { to: '/compare', icon: GitCompare, key: 'Compare' },
  ];
  return (
    <div className="foyer">
      <div className="foyer-content">
        <SpotlightHero />
        <section className="foyer-section foyer-stats" aria-labelledby="home-stats-title">
          <div className="foyer-heading">
            <h2 id="home-stats-title">{t('home.statsTitle')}</h2>
            <Link to="/dashboard">{t('enc.viewScope')} <ArrowUpRight size={17} /></Link>
          </div>
          <div className="foyer-numbers">
            {stats.map(({ label, value, to }) => (
              <Link to={to} key={label}><strong>{value.toLocaleString('zh-CN')}</strong>{t(label)}</Link>
            ))}
          </div>
        </section>
        <FeaturedRail />
        <section className="foyer-section" aria-labelledby="home-category-title">
          <div className="foyer-heading">
            <h2 id="home-category-title">{t('home.categoryOverview')}</h2>
            <Link to="/encyclopedia?scope=all">{t('home.viewAll')} <ArrowUpRight size={17} /></Link>
          </div>
          <ul className="foyer-categories">
            {Object.entries(HOME_ALL_CATEGORY_COUNTS).map(([category, count]) => {
              const Icon = getCategorySvgIcon(category);
              return <li key={category}><Link to={`/encyclopedia?scope=all&category=${encodeURIComponent(category)}`}>
                <Icon className="h-7 w-7" />{categoryLabel(category, language)}<span>{count}</span>
              </Link></li>;
            })}
          </ul>
        </section>
        <section className="foyer-section" aria-labelledby="home-entries-title">
          <h2 id="home-entries-title">{t('home.entriesTitle')}</h2>
          <div className="foyer-entries">
            {entries.map(({ to, icon: Icon, key }) => (
              <Link key={key} to={to}>
                <Icon size={23} strokeWidth={1.7} aria-hidden="true" />
                <h3>{t(`home.start${key}`)}</h3><p>{t(`home.start${key}Desc`)}</p>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
        <section className="foyer-section foyer-about" aria-labelledby="home-about-title">
          <h2 id="home-about-title">{t('home.aboutTitle')}</h2>
          <div><p>{t('home.aboutIntroText')}</p><p>{t('home.aboutSourceText')}</p><p>{t('home.aboutContactText')}</p>
            <div className="flex flex-wrap gap-x-6">
              <a href={publicAsset('catalog/')} className="inline-flex min-h-11 items-center gap-2 text-stage-gold underline underline-offset-4">{t('home.catalogIndex')}<ArrowUpRight size={16} aria-hidden="true" /></a>
              <a href={publicAsset('catalog/classroom.html')} className="inline-flex min-h-11 items-center gap-2 text-stage-gold underline underline-offset-4">{t('home.classroom')}<ArrowUpRight size={16} aria-hidden="true" /></a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
