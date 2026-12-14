import { ArrowRight, ArrowUpRight, Map as MapIcon, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSettings } from '@/contexts/AppSettings';
import { mapViewBox, provincePaths, simpleProvinceName } from '@/data/chinaMap';
import { COLLECTION_SUMMARY } from '@/data/collectionSummary';
import { HOME_PROVINCE_COUNTS } from '@/data/homeHighlights';
import { fill, provinceLabel } from '@/lib/displayLabels';

// 沿用序厅的十色版图。按省名分配颜色，避免数据顺序变化时相邻省份撞色。
const [gold, orange, clay, rose, violet, blue, teal, green, olive, ochre] = [
  '#D4A853', '#E08A4A', '#C97B63', '#A85C7A', '#6B5B95',
  '#4A7A9A', '#3A8A7A', '#5A9A5A', '#8AA050', '#B09040',
];
const regionColors: Record<string, string> = {
  北京: gold, 天津: orange, 河北: clay, 山西: rose, 内蒙古: violet, 辽宁: blue, 吉林: teal, 黑龙江: green,
  上海: olive, 江苏: ochre, 浙江: gold, 安徽: orange, 福建: clay, 江西: rose, 山东: violet, 河南: blue,
  湖北: teal, 湖南: green, 广东: olive, 广西: ochre, 海南: gold, 重庆: orange, 四川: clay, 贵州: rose,
  云南: violet, 西藏: blue, 陕西: olive, 甘肃: green, 青海: teal, 宁夏: ochre, 新疆: gold,
};
const regions = Object.entries(provincePaths).map(([full, path]) => {
  const name = simpleProvinceName(full);
  return { name, path, count: HOME_PROVINCE_COUNTS[name] || 0 };
});
const provinceLink = (name: string) => `/encyclopedia?province=${encodeURIComponent(name)}`;

/** 键盘和触屏访客也能从下拉框找到面积较小的省份。 */
function ProvinceIndex() {
  const { language, t } = useSettings();
  const [selected, setSelected] = useState('云南');
  const [hover, setHover] = useState('');
  const active = hover || selected;
  const spotlight = useRef<SVGCircleElement>(null);
  const navigate = useNavigate();
  const label = (name: string) => `${provinceLabel(name, language)} · ${HOME_PROVINCE_COUNTS[name]} ${t('home.categoryUnit')}`;
  return (
    <figure className="foyer-atlas">
      <figcaption>
        <span>{t('home.distribution')}</span>
        <span className="foyer-region-count">
          <i style={{ background: regionColors[active] }} />{label(active)}
        </span>
      </figcaption>
      <svg viewBox={`-10 -10 ${mapViewBox.width + 20} ${mapViewBox.height + 20}`} role="group" aria-label={t('home.distribution')}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse' || !spotlight.current) return;
          const matrix = event.currentTarget.getScreenCTM();
          if (!matrix) return;
          const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
          spotlight.current.setAttribute('transform', `translate(${point.x} ${point.y})`);
        }}>
        <defs>
          <radialGradient id="foyer-light">
            <stop offset="0" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="foyer-spotlight" maskUnits="userSpaceOnUse" x="0" y="0" width={mapViewBox.width} height={mapViewBox.height}>
            <circle ref={spotlight} r="235" fill="url(#foyer-light)" />
          </mask>
        </defs>
        <g id="foyer-provinces" onPointerLeave={() => setHover('')}>
          {regions.map(({ name, path, count }) => count ? (
            <path key={name} d={path} fill={regionColors[name]} className={active === name ? 'is-current' : ''}
              aria-label={label(name)} role="link" tabIndex={-1}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(name); }}
              onClick={() => navigate(provinceLink(name))}
              onKeyDown={event => { if (event.key === 'Enter') navigate(provinceLink(name)); }} />
          ) : <path key={name} d={path} className="is-empty" fill="var(--stage-soft)" aria-hidden="true" onPointerEnter={() => setHover('')} />)}
        </g>
        <use href="#foyer-provinces" aria-hidden="true" pointerEvents="none" className="foyer-light" mask="url(#foyer-spotlight)" />
      </svg>
      <div className="foyer-province">
        <select aria-label={t('home.chooseRegion')} value={active} onFocus={() => setHover('')} onChange={event => { setHover(''); setSelected(event.target.value); }}>
          {regions.filter(region => region.count).map(({ name }) => <option key={name} value={name}>{label(name)}</option>)}
        </select>
        <Link to={provinceLink(active)}>{t('home.browseRegion')} <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
    </figure>
  );
}

export default function SpotlightHero() {
  const { t, language } = useSettings();
  const navigate = useNavigate();
  return (
    <section className="foyer-hero" aria-labelledby="foyer-title">
      <div className="foyer-intro">
        <p className="foyer-kicker">{t('home.heroBadge')}</p>
        <h1 id="foyer-title" lang={language} className="font-serif"><span>{t('home.heroTitleTop')}</span><span>{t('home.heroTitleBottom')}</span></h1>
        <p className="foyer-description">{fill(t('home.statsSummary'), {
          total: COLLECTION_SUMMARY.total.toLocaleString('zh-CN'), visible: String(COLLECTION_SUMMARY.visibleTotal),
        })}</p>
        <form role="search" aria-label={t('hero.searchAria')} onSubmit={event => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get('q') || '').trim();
          navigate(`/encyclopedia?scope=all${value ? `&search=${encodeURIComponent(value)}` : ''}`);
        }}>
          <Search size={19} aria-hidden="true" />
          <input type="search" name="q" aria-label={t('hero.searchAria')} placeholder={t('home.heroSearchPh')} />
          <button type="submit">{t('home.searchCta')}</button>
        </form>
        <div className="foyer-shortcuts">
          <button type="button" onClick={() => navigate('/explore')}><MapIcon size={18} aria-hidden="true" />{t('home.startExplore')}<ArrowRight size={16} aria-hidden="true" /></button>
          <Link to="/encyclopedia?scope=all&protected=1">{t('detail.protectionNational')}<ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
      <ProvinceIndex />
    </section>
  );
}
