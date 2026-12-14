import { Download, Link2 } from 'lucide-react';
import { useState } from 'react';
import { useSettings } from '@/contexts/AppSettings';
import type { Breed } from '@/data/breeds';
import { exportBreedsToCSV } from '@/lib/export';

/** 直接复制当前地址，保留 Pages 部署子目录、路由和筛选顺序。 */
export function CopyLink() {
  const { t } = useSettings();
  const [copied, setCopied] = useState('');
  const [manual, setManual] = useState('');
  const copy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setManual('');
      setCopied(url);
    } catch {
      setManual(url);
      setCopied('');
    }
  };
  return (
    <>
      <button type="button" className="catalog-action" onClick={copy}>
        <Link2 size={16} aria-hidden="true" />
        <span aria-live="polite">{t(copied === window.location.href ? 'common.copied' : 'enc.copy')}</span>
      </button>
      {manual === window.location.href && (
        <label className="order-last min-w-0 basis-full py-2 text-xs text-stage-muted">{t('common.copyFail')}
          <input readOnly value={manual} onFocus={event => event.target.select()} className="mt-1 block w-full rounded border border-stage-border bg-stage-soft p-2 text-base text-stage-fg" />
        </label>
      )}
    </>
  );
}

export function RecordActions({ rows, comparison = false }: { rows: readonly Breed[]; comparison?: boolean }) {
  const { t } = useSettings();
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <CopyLink />
      <button type="button" disabled={!rows.length} className="catalog-action" onClick={() => exportBreedsToCSV(rows, t(comparison ? 'compare.csvName' : 'enc.csvName'))}>
        <Download size={16} aria-hidden="true" />{t('dash.exportCsv')}
      </button>
    </div>
  );
}
