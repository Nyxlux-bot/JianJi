import { resolveZiweiTerm, type GlossaryEntry, type GlossaryStrip } from '../../core/glossary';
import { resolveZiweiBrightnessLabel } from './brightness/baseline';
import type { ZiweiAlgorithm } from './types';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const RANK: Record<string, GlossaryStrip['cells'][number]['rank']> = { 庙: 'high', 旺: 'high', 得: 'mid', 利: 'mid', 平: 'mid', 不: 'low', 陷: 'low' };
const cache = new Map<string, GlossaryEntry | null>();

/**
 * 星曜词条补上本盘流派的十二宫庙陷横带，本宫一格标出；庙陷表里没有的星（多数辅星）原样返回。
 * 结果按流派 + 星 + 宫缓存，宫卡反复渲染不重算。
 */
export function ziweiStarEntry(name: string, branch: string, algorithm: ZiweiAlgorithm): GlossaryEntry | null {
    const key = `${algorithm}:${name}:${branch}`;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    const entry = resolveZiweiTerm(name, 'ziwei-star');
    const levels = [...BRANCHES].map((z) => resolveZiweiBrightnessLabel(algorithm, name, z));
    const result = entry && levels.some(Boolean)
        ? {
            ...entry,
            strip: {
                heading: '十二宫庙陷',
                note: algorithm === 'zhongzhou' ? '中州派' : '通行 · 全书系',
                cells: [...BRANCHES].map((z, i) => ({ key: z, value: levels[i] || '—', rank: RANK[levels[i]] ?? 'mid' })),
                current: branch,
                legend: ['庙旺', '得利平', '不陷'] as const,
            },
        }
        : entry;
    cache.set(key, result);
    return result;
}
