/**
 * Small, audited facts used by the shell and the landing page. Keeping these
 * facts independent of the 1186-record module prevents the first paint from
 * importing the complete collection just to render a footer statistic.
 *
 * `mappable` 按省份与非哨兵坐标计数，包含省会代理坐标。
 * 访客地图使用 visibleMappable，不包含仅有省份的增量记录。
 */
export const COLLECTION_VERSION = '2026-09-27';

export const COLLECTION_SUMMARY = {
  total: 1186,
  /**
   * 有图口径只检查记录包含非占位图片地址，不确认网络可用性或授权。
   * 地图、百科默认图鉴、看板的有图统计使用这一口径（与 `visibleBreeds.ts` 同一判定）。
   * 由 `collectionSummary.test.ts` 与运行时 `visibleBreeds` 逐项比对，防止漂移。
   */
  visibleTotal: 667,
  /** 有图记录覆盖的省级行政区数（全馆藏为 31，含仅有名录条目的省份） */
  visibleProvinces: 30,
  /** 有图记录覆盖的类别数（全馆藏为 15，蜂暂无可用图片） */
  visibleCategories: 14,
  /**
   * 地图实际渲染的落点：有图记录都有省份和非哨兵坐标，
   * 按 0.14 半径聚合后得到的产区簇数量。
   * 全馆中有 1062 条使用非哨兵坐标（含省会参考点），地图只画有图记录。
   */
  visibleMappable: 667,
  visibleClusters: 202,
  provinces: 31,
  categories: 15,
  /** 青藏高原口径：青海 + 西藏 */
  plateau: 66,
  /** 青海地方品种数 */
  qinghai: 28,
  /** 西藏地方品种数 */
  xizang: 38,
  /** 青藏高原口径下收录于农业农村部第940号公告的品种数（青海7 + 西藏7，含西藏中蜂） */
  plateauNationalProtected: 14,
  editorialEndangered: 82,
  nationalProtectedMatches: 283,
  /** 有省份与非哨兵坐标的记录数（含省会代理坐标） */
  mappable: 1062,
  /** 产区待核验、暂不落点也不参与省份统计的记录数 */
  unverifiedProvince: 124,
} as const;

/**
 * 工程质量仪表盘常量（/about 页与文档共用）。
 *
 * 这些是**人工维护的里程碑快照**，由里程碑收口时按实测结果更新，
 * `collectionSummary.test.ts` 只保证它们是非负整数、不会悄悄变成小数或负数。
 * 测试数量不参与数据审计，也不阻止别人在本地跑更多测试；它们只用来向观众说明
 * 「这个项目有自动化测试体系」，不是每次提交的实时计数。
 */
export const QUALITY_SUMMARY = {
  /** Vitest 用例数（`npx vitest run` 的实际总数） */
  unitTests: 184,
  /** Playwright 用例数；每个用例在桌面/移动两个 project 各跑一次，含按设备条件跳过的用例 */
  e2eTests: 54,
  auditChecks: 11,
  workflows: 2,
  dataVersion: COLLECTION_VERSION,
} as const;
