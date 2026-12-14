import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, ExternalLink, MapPin, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BreedImage, hasBreedImage } from '@/components/common/BreedImage';
import { CopyLink } from '@/components/common/RecordActions';
import { useSettings } from '@/contexts/AppSettings';
import { getBreedMetadata, getBreedSource, hasProfileText } from '@/data/breedMetadata';
import type { Breed } from '@/data/breeds';
import { hasVerifiedCoordinates } from '@/data/catalog';
import { getVerificationLevel } from '@/data/verification';
import { categoryLabel, fill, levelLabel, provinceLabel } from '@/lib/displayLabels';

export function RecordDrawer({
  breed,
  close,
  restoreFocus,
  children,
}: {
  breed: Breed;
  close: () => void;
  restoreFocus: () => void;
  children: ReactNode;
}) {
  const { t, language } = useSettings();
  const meta = getBreedMetadata(breed);
  const name = language === 'en' && breed.englishName ? breed.englishName : breed.name;
  const hasPhoto = hasBreedImage(breed.image);
  const issue = new URLSearchParams({
    title: `[馆藏纠错] ${breed.name}`,
    body: `记录 ID：${breed.id}\n原来源：${meta.sourceIds.join('、')}\n需要纠正的字段：\n建议内容：\n公开证据（原文链接与页码，图片请附许可）：\n`,
  });
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/60" />
        <Dialog.Content
          className="museum-breed-drawer fixed bottom-0 right-0 z-[91] h-full w-full max-w-xl overflow-y-auto border-l border-stage-border bg-stage-panel text-stage-fg shadow-2xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-2 border-b border-stage-border bg-stage-panel px-5 py-2">
            <Dialog.Title asChild>
              <span className="sr-only">{fill(t('enc.detailAria'), { name })}</span>
            </Dialog.Title>
            <span className="mr-auto min-w-0 truncate text-sm text-stage-muted">{t('enc.title')}</span>
            <CopyLink />
            <Dialog.Close aria-label={t('enc.closeDetail')} className="rounded-full p-3 hover:bg-stage-soft">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </header>
          <div className="space-y-5 p-5 sm:p-7">
            <div>
              <h2 className="font-serif text-3xl">{name}</h2>
              <Dialog.Description className="mt-1 text-sm text-stage-muted">
                {language === 'en' ? breed.name : breed.englishName} · {categoryLabel(breed.category, language)}
              </Dialog.Description>
            </div>
            {hasPhoto ? (
              <figure>
                <BreedImage
                  src={breed.image}
                  alt={fill(t('enc.imageAlt'), { name })}
                  category={breed.category}
                  breedName={breed.name}
                  fallbackMode="empty"
                  className="aspect-[1.65] w-full rounded-xl"
                  eager
                />
                <figcaption className="mt-2 text-xs text-stage-muted">
                  {meta.imageSource || t('detail.imageUnverified')}
                </figcaption>
              </figure>
            ) : (
              <p className="text-sm text-stage-muted">{t('enc.noPhoto')}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="inline-flex items-center gap-1">
                <MapPin size={15} aria-hidden="true" />
                {provinceLabel(breed.province, language)}
              </span>
              <span>
                {t('compare.dim.endangered')} · {levelLabel(breed.endangered, language)}
              </span>
              {hasPhoto && hasVerifiedCoordinates(breed) && (
                <Link to={`/explore?breed_id=${encodeURIComponent(breed.id)}`} className="catalog-action">
                  {t('enc.viewOnMap')}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
            {children}
            {hasProfileText(breed) ? (
              <section className="space-y-4 text-sm leading-7" lang="zh-CN">
                <p>{breed.story || t('enc.storyPending')}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(['appearance', 'performance'] as const).map((field) => (
                    <div key={field} className="rounded-xl bg-stage-soft p-4">
                      <h3 className="mb-1 font-medium text-stage-muted" lang={language}>
                        {t(`detail.${field}`)}
                      </h3>
                      <p>{breed[field] || t('enc.dataPending')}</p>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <p className="rounded-lg bg-stage-soft p-4 text-sm leading-6">{t('enc.profilePending')}</p>
            )}
            <section className="space-y-3 border-t border-stage-border pt-5 text-sm leading-6">
              <h3 className="font-serif text-xl">{t('detail.provenanceTitle')}</h3>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-stage-muted">
                <dt>{t('enc.recordId')}</dt>
                <dd className="min-w-0 break-all font-mono">{breed.id}</dd>
                <dt>{t('enc.recordName')}</dt>
                <dd>{meta.officialName}</dd>
                {meta.aliases.length > 0 && (
                  <>
                    <dt>{t('enc.aliasCount')}</dt>
                    <dd>{meta.aliases.join('、')}</dd>
                  </>
                )}
                <dt>{t('enc.basis')}</dt>
                <dd>{t(`verify.${getVerificationLevel(breed)}Detail`)}</dd>
                <dt>{t('detail.protectionStatus')}</dt>
                <dd>{t(`enc.status.${meta.protectionStatus}`)}</dd>
                <dt>{t('detail.verifiedAt')}</dt>
                <dd>{meta.verifiedAt}</dd>
              </dl>
              {breed.category === '蜂' && (
                <p className="text-xs leading-5 text-stage-muted">{t('enc.protectionScope')}</p>
              )}
              <ul className="space-y-1">
                {meta.sourceIds.map((id) => {
                  const source = getBreedSource(id);
                  const isBeeNotice = id === 'moa-notice-940' && breed.category === '蜂';
                  return (
                    <li key={id}>
                      {source?.url ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-stage-gold underline underline-offset-4"
                        >
                          {source.title} <ExternalLink className="inline" size={13} aria-hidden="true" />
                          <span className="sr-only">{t('detail.newWindow')}</span>
                        </a>
                      ) : (
                        source?.title || id
                      )}
                      {source?.pdfUrl && (
                        <a
                          href={source.pdfUrl + (isBeeNotice ? '#page=6' : '')}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 inline-block text-stage-gold underline underline-offset-4"
                        >
                          {isBeeNotice ? t('detail.beeNoticePdf') : 'PDF'}
                          <span className="sr-only">
                            {' '}
                            · {source.title}
                            {t('detail.newWindow')}
                          </span>
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs leading-5 text-stage-muted">{t('detail.provenanceNote')}</p>
              <a
                href={`https://github.com/runner-cpu/BreedMuseum/issues/new?${issue}`}
                target="_blank"
                rel="noreferrer"
                className="catalog-action"
              >
                {t('enc.correct')}
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
