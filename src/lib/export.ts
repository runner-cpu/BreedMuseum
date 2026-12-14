import type { Breed } from '@/data/breeds';
import { getBreedMetadata, hasProfileText } from '@/data/breedMetadata';
import { protectionLabel } from '@/data/verification';
export function serializeCsv(rows: (string | number)[][]): string {
  return rows.map(row => row.map(value => {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^[=+@\-\t\r]/.test(text)) text = "'" + text;
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }).join(',')).join('\r\n');
}
export function downloadCsv(rows: (string | number)[][], filename: string): void {
  const blob = new Blob(['\uFEFF' + serializeCsv(rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function breedCsvRows(breeds: readonly Breed[]): string[][] {
  const headers = ['记录ID', '品种名称', '英文名称', '类别', '所属省份', '编辑濒危标签', '体貌特征', '生产性能', '文化故事', '官方名录状态', '核对日期', '来源ID', '指标口径', '图片权利'];
  return [headers, ...breeds.map(b => {
    const meta = getBreedMetadata(b);
    const text = hasProfileText(b) ? [b.appearance, b.performance, b.story] : ['', '', ''];
    return [b.id, b.name, b.englishName, b.category, b.province, b.endangered, ...text,
      protectionLabel(meta.protectionStatus), meta.verifiedAt, meta.sourceIds.join(';'),
      meta.metricBasis === 'not-available' ? '暂无指标' : '编辑归一化指标（0–100），非实测性能',
      meta.imageRights === 'verified' ? meta.imageSource || '已核验' : meta.imageRights === 'project-svg' ? '暂无照片' : '待核验'];
  })];
}
export function exportBreedsToCSV(breeds: readonly Breed[], filename = '中国地方畜禽品种.csv'): void {
  downloadCsv(breedCsvRows(breeds), filename);
}
