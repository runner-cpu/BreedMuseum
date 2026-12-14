import { categories, isKnownProvince, provinces } from '@/data/catalog';

// 第一次提问才加载完整馆藏。网络中断后可再次尝试，不永久缓存失败的 Promise。
const fetchData = async () => {
  const [{ breeds }, search, metadata, { hasBreedImage }] = await Promise.all([
    import('@/data/breeds'),
    import('@/data/breedSearch'),
    import('@/data/breedMetadata'),
    import('@/data/breedImage'),
  ]);
  return { breeds, ...search, ...metadata, hasBreedImage };
};
let pending: ReturnType<typeof fetchData> | undefined;

export async function answerQuestion(input: string): Promise<string> {
  const query = input.trim().replace(/[？?。！!]+$/u, '');
  if (!query) return '可以问我品种名称、类别、产区或馆藏统计。';
  pending ??= fetchData().catch((error) => {
    pending = undefined;
    throw error;
  });
  const { breeds, hasBreedImage, getBreedMetadata, hasProfileText, matchesBreedNameQuery, normalizeBreedQuery } =
    await pending;
  const name = query
    .replace(/^(介绍一下|介绍|什么是)/, '')
    .replace(/(有什么特点|有何特点|的特点|怎么样|是什么|是否在国家级保护名录|属于国家级保护名录吗)$/, '')
    .trim();
  const needle = normalizeBreedQuery(name);
  const exact = breeds.find(
    (b) =>
      b.name === name ||
      (needle && normalizeBreedQuery(b.englishName) === needle) ||
      getBreedMetadata(b).aliases.includes(name),
  );
  const province = provinces.find((p) => query.includes(p));
  const category = categories.find((c) => query.includes(c));
  const protectedOnly = /国家级保护|保护名录/.test(query);
  const illustrated = /有图|带图|图鉴/.test(query);
  const protectionScope = '本馆匹配第 940 号公告中的畜禽和蜂品种名称，未收录蚕。';
  const stats = /多少|数量|统计|总共|几种|记录|哪些|几条|总数/.test(query);
  if (query.includes('蚕')) return protectionScope;
  if (!exact && (stats || query === category || query === province || protectedOnly || illustrated)) {
    const rows = breeds.filter(
      (b) =>
        (!province || b.province === province) &&
        (!category || b.category === category) &&
        (!protectedOnly || getBreedMetadata(b).protectionStatus === 'national-list') &&
        (!illustrated || hasBreedImage(b.image)),
    );
    const scope =
      [province, category, protectedOnly ? '国家级保护名录匹配' : '', illustrated ? '有图展品' : '']
        .filter(Boolean)
        .join(' · ') || '完整馆藏';
    const examples = rows
      .slice(0, 4)
      .map((b) => b.name)
      .join('、');
    return `${scope}共 ${rows.length.toLocaleString('zh-CN')} 条记录，其中 ${rows.filter((b) => hasBreedImage(b.image)).length} 条有图片链接。${examples ? `例如${examples}。` : ''}地图仅展示有图且可落点的记录。${protectedOnly ? protectionScope : ''}`;
  }
  const matches = exact ? [exact] : breeds.filter((b) => matchesBreedNameQuery(b, name));
  if (matches.length === 1) {
    const breed = matches[0];
    const location = isKnownProvince(breed.province) ? `记录产区为${breed.province}` : '产区待核验';
    const protection =
      getBreedMetadata(breed).protectionStatus === 'national-list' ? '匹配国家级保护名录。' : '保护状态待核验。';
    const text = hasProfileText(breed)
      ? `${breed.appearance} ${breed.performance} 以上为馆藏编辑资料。`
      : '当前仅收录名录信息，体貌和性能资料待补充。';
    return `${breed.name}属于${breed.category}，${location}。${protection}${text}`;
  }
  if (matches.length)
    return `找到 ${matches.length} 条相关记录，包括${matches
      .slice(0, 5)
      .map((b) => b.name)
      .join('、')}。请输入完整品种名。`;
  return '未找到匹配的品种。试试“东北民猪”“云南有哪些品种”或“鸡有多少条记录”。';
}
