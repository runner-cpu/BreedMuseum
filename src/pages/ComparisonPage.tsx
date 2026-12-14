import { ArrowLeft, Check, GitCompare, Trash2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BreedImage } from '@/components/common/BreedImage';
import { useMuseum } from '@/contexts/MuseumContext';
import { useSettings } from '@/contexts/AppSettings';
import { RecordActions } from '@/components/common/RecordActions';
import { getBreedMetadata, getBreedSource, hasProfileText } from '@/data/breedMetadata';
import { findBreedById } from '@/data/breedSearch';
import { parseComparison } from '@/data/catalogSearch';
import '@/styles/catalog.css';
import { categoryLabel, fill, levelLabel, provinceLabel } from '@/lib/displayLabels';

/**
 * 品种对比：最多四条记录并排。
 *
 * 旧实现的表头是「每个品种一个 `<th>`」，但表体每行又多出一个行标签列，
 * 于是表头和表体列数永远差一列：第一张卡片被拉成通行宽、后面的卡片缩成
 * 窄条，图片高度相同而宽度各不相同（见问题截图）。这里把行标签列抽到表头，
 * 并给每个品种一个固定宽度的列，卡片尺寸因此一致。
 */
export default function ComparisonPage() {
  const { compareIds, setCompareIds } = useMuseum();
  const { t, language } = useSettings();
  const [params, setParams] = useSearchParams();
  // 无参数时从站内选择接续。带 ids 的外链（包括空列表）总是优先。
  const raw = params.get('ids');
  const source = raw ?? compareIds.join(',');
  const ids = useMemo(() => parseComparison(source), [source]);
  const key = ids.join(',');
  // 先按地址同步站内选择，再整理地址。清空时显式写入 ids=，
  // 等站内状态变空才去掉参数，避免路由过渡期间读回上一次选择。
  useEffect(() => {
    if (key !== compareIds.join(',')) {
      setCompareIds(ids);
      return;
    }
    if (raw !== (key || null)) setParams(key ? { ids: key } : {}, { replace: true });
  }, [raw, key, ids, compareIds, setCompareIds, setParams]);
  const change = (next: string[]) => setParams({ ids: next.join(',') }, { replace: true });
  const selected = ids.map(id => findBreedById(id)!);
  const rows: Array<{ label: string; value: (breed: (typeof selected)[number]) => string }> = [
    { label: t('compare.dim.province'), value: b => provinceLabel(b.province, language) },
    { label: t('detail.protectionStatus'), value: b => t(`enc.status.${getBreedMetadata(b).protectionStatus}`) },
    { label: t('compare.dim.endangered'), value: b => levelLabel(b.endangered, language) },
    ...(['appearance', 'performance', 'story'] as const).map(field => ({
      label: t(`compare.dim.${field}`),
      value: (b: (typeof selected)[number]) => hasProfileText(b) && b[field] || t('compare.pending'),
    })),
    { label: t('detail.sourceListLabel'), value: b => getBreedMetadata(b).sourceIds.map(id => getBreedSource(id)?.title ?? id).join(' · ') },
    { label: t('detail.verifiedAt'), value: b => getBreedMetadata(b).verifiedAt },
  ];

  return (
    <div className="min-h-full bg-stage text-stage-fg">
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-7 lg:px-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-stage-border pb-5">
          <div>
            <Link to="/encyclopedia?scope=all" className="mb-3 inline-flex items-center gap-1 text-xs text-stage-gold hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('compare.backToEnc')}
            </Link>
            <h1 className="font-serif text-3xl sm:text-4xl">{t('compare.headline')}</h1>
            <p className="mt-2 text-sm text-stage-muted">{t('compare.intro')}</p>
          </div>
          {selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4">
              <RecordActions rows={selected} comparison />
              <button
                type="button"
                onClick={() => change([])}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stage-border px-3 text-sm text-stage-muted hover:border-stage-gold hover:text-stage-fg"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t('compare.clearAll')}
              </button>
            </div>
          )}
        </header>

        {selected.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-stage-border bg-stage-panel px-6 py-20 text-center">
            <GitCompare className="mx-auto h-8 w-8 text-stage-muted" aria-hidden="true" />
            <p className="mt-3 font-serif text-2xl">{t('compare.emptyTitle')}</p>
            <p className="mt-2 text-sm text-stage-muted">{t('compare.empty')}</p>
            <Link to="/encyclopedia?scope=all" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-stage-gold px-4 text-sm font-semibold text-stage">
              {t('compare.browseEnc')}
            </Link>
          </div>
        ) : (
          <>
          {selected.length > 1 && <p className="mt-4 text-xs text-stage-muted lg:hidden">{t('compare.swipe')}</p>}
          <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label={t('compare.tableCaption')}>
            <table className="comparison-table" style={{ minWidth: `${6 + 13 * selected.length}rem` }}>
              <caption className="sr-only">{t('compare.tableCaption')}</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-28 border-b border-stage-border bg-stage-panel p-3 align-bottom text-left text-xs font-medium text-stage-muted">
                    {t('compare.dim.name')}
                  </th>
                  {selected.map((breed) => (
                    <th key={breed.id} scope="col" className="border-b border-stage-border bg-stage-panel p-3 align-bottom">
                      {/* 列宽相等之后，两列时图片会被撑到 450px 以上；给卡片一个上限，
                          让它保持“品种卡”的比例，而不是变成横幅。 */}
                      <div className="mx-auto w-full max-w-[15rem]">
                        <div className="relative overflow-hidden rounded-xl bg-stage-soft">
                          <BreedImage
                            src={breed.image}
                            alt={fill(t('enc.imageAlt'), { name: breed.name })}
                            category={breed.category}
                            breedName={breed.name}
                            fallbackMode="empty"
                            className="aspect-[4/3] w-full"
                            sizes="(min-width: 1024px) 240px, 45vw"
                          />
                          <button
                            type="button"
                            onClick={() => change(ids.filter(id => id !== breed.id))}
                            aria-label={fill(t('compare.removeBreed'), { name: breed.name })}
                            className="absolute right-2 top-2 rounded-full bg-black/55 p-3 text-white hover:bg-black/75"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <Link to={`/encyclopedia?scope=all&breed=${encodeURIComponent(breed.id)}`} className="mt-3 block font-serif text-lg text-stage-gold underline underline-offset-4">{language === 'en' && breed.englishName || breed.name}</Link>
                        <p className="mt-0.5 text-xs font-normal text-stage-muted">
                          {categoryLabel(breed.category, language)} · {provinceLabel(breed.province, language)}
                        </p>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="align-top">
                    <th scope="row" className="border-b border-stage-border/70 p-3 text-left text-xs font-medium text-stage-muted">
                      {row.label}
                    </th>
                    {selected.map((breed) => (
                      <td key={breed.id} className="border-b border-stage-border/70 p-3 text-sm leading-6 text-stage-fg/85">
                        {row.value(breed)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        <p className="mt-5 flex items-start gap-2 text-xs text-stage-muted">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stage-gold" aria-hidden="true" />
          <span>{t('compare.disclaimer')}</span>
        </p>
      </div>
    </div>
  );
}
