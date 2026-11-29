import { WuXing } from './liuyao-data';
import { getTenGod, TenGodGroup } from './bazi-ten-gods';

export type BaziPatternState = '成格' | '败格' | '成中有败' | '败中有救' | '未成格' | '依外格论';

export interface BaziPatternVerdict {
    state: BaziPatternState;
    reason: string;
    xiangShen: string[]; // 相神（《子平真诠·论相神紧要》"赖此一字而成者，均谓之相"）
}

export interface PatternQualityInput {
    mainPattern: string; // 月令主格，如"杂气食神格"
    stems: string[]; // 年、月、日、时干
    dayElement: WuXing;
    monthBranch: string;
    strengthGrade: string;
    groupForces: Record<TenGodGroup, number>;
    monthClashed: boolean;
    rootLevelOf: (element: WuXing | undefined) => number;
    stemElement: (stem: string) => WuXing | undefined;
}

interface Clause {
    holds: boolean;
    text: string; // 引《子平真诠·论用神成败救应》原句
    xiang?: string;
}

interface PatternRules {
    success: Clause[];
    failure: Clause[];
    flaw: Clause[]; // 带忌：成中有败
    rescue: Clause[]; // 救应：败中有成
}

const SOURCE = '《子平真诠·论用神成败救应》';

function buildRules(input: PatternQualityInput): PatternRules | null {
    const dayStem = input.stems[2];
    const visible = [input.stems[0], input.stems[1], input.stems[3]].map((stem) => getTenGod(dayStem, stem));
    const has = (...tenGods: string[]) => visible.some((tenGod) => tenGods.includes(tenGod));
    const wealth = has('正财', '偏财');
    const print = has('正印', '偏印');
    const officer = has('正官');
    const killer = has('七杀');
    const eating = has('食神');
    const hurting = has('伤官');
    const output = eating || hurting;
    const peers = has('比肩', '劫财');
    const strong = ['身旺', '偏旺'].includes(input.strengthGrade);
    const weak = ['身弱', '偏弱'].includes(input.strengthGrade);
    const forces = input.groupForces;
    const printHeavy = forces.印 > forces.比劫;
    const wealthStemRootLight = [input.stems[0], input.stems[1], input.stems[3]]
        .filter((stem) => ['正财', '偏财'].includes(getTenGod(dayStem, stem)))
        .every((stem) => input.rootLevelOf(input.stemElement(stem)) <= 1);
    const printRooted = [input.stems[0], input.stems[1], input.stems[3]]
        .filter((stem) => ['正印', '偏印'].includes(getTenGod(dayStem, stem)))
        .some((stem) => input.rootLevelOf(input.stemElement(stem)) > 0);
    const metalWaterHurting = input.dayElement === '金' && ['亥', '子', '丑'].includes(input.monthBranch);
    const name = input.mainPattern.replace(/^杂气/, '').replace(/格$/, '');

    switch (name) {
        case '正官':
            return {
                success: [
                    { holds: wealth && !input.monthClashed, text: '官逢财印，又无刑冲破害', xiang: '财' },
                    { holds: print && !input.monthClashed, text: '官逢财印，又无刑冲破害', xiang: '印' },
                ],
                failure: [
                    { holds: hurting, text: '官逢伤克刑冲' },
                    { holds: input.monthClashed, text: '官逢伤克刑冲（月令受冲）' },
                    { holds: killer, text: '杂煞（救应条云"杂煞而合煞以清之"）' },
                ],
                flaw: [{ holds: wealth && hurting, text: '正官逢财而又逢伤' }],
                rescue: [{ holds: hurting && print, text: '官逢伤而透印以解之', xiang: '印' }],
            };
        case '正财':
        case '偏财':
            return {
                success: [
                    { holds: officer, text: '财生官旺', xiang: '官' },
                    { holds: eating && strong && peers, text: '财逢食生而身强带比', xiang: '食' },
                    { holds: print && strong, text: '财格透印而位置妥贴', xiang: '印' },
                ],
                failure: [
                    { holds: forces.比劫 > forces.财 && peers, text: '财轻比重' },
                    { holds: killer, text: '财透七煞' },
                ],
                flaw: [{ holds: officer && hurting, text: '财旺生官而又逢伤' }],
                rescue: [
                    { holds: forces.比劫 > forces.财 && peers && (eating || officer), text: '财逢劫而透食以化之，生官以制之', xiang: eating ? '食' : '官' },
                    { holds: killer && eating, text: '逢煞而食神制煞以生财', xiang: '食' },
                ],
            };
        case '正印':
        case '偏印':
            return {
                success: [
                    { holds: killer && !printHeavy, text: '印轻逢煞', xiang: '煞' },
                    { holds: officer, text: '官印双全', xiang: '官' },
                    { holds: strong && printHeavy && output, text: '身印两旺而用食伤泄气', xiang: '食伤' },
                    { holds: printHeavy && wealth && wealthStemRootLight, text: '印多逢财而财透根轻', xiang: '财' },
                ],
                failure: [
                    { holds: !printHeavy && wealth, text: '印轻逢财' },
                    { holds: strong && printHeavy && killer, text: '身强印重而透煞' },
                ],
                flaw: [
                    { holds: output && wealth, text: '印透食以泄气，而又遇财露' },
                    { holds: killer && wealth, text: '透煞以生印，而又透财' },
                ],
                rescue: [{ holds: !printHeavy && wealth && peers, text: '印逢财而劫财以解之', xiang: '劫' }],
            };
        case '食神':
            return {
                success: [
                    { holds: wealth, text: '食神生财', xiang: '财' },
                    { holds: killer && !wealth, text: '食带煞而无财', xiang: '煞' },
                    { holds: killer && print, text: '弃食就煞而透印', xiang: '印' },
                ],
                failure: [
                    { holds: has('偏印'), text: '食神逢枭' },
                    { holds: wealth && killer, text: '生财露煞' },
                ],
                flaw: [{ holds: killer && print && wealth, text: '食神带煞印而又逢财' }],
                rescue: [{ holds: has('偏印') && (killer || wealth), text: '食逢枭而就煞以成格，或生财以护食', xiang: killer ? '煞' : '财' }],
            };
        case '七杀':
            return {
                success: [{ holds: strong && output, text: '身强七煞逢制', xiang: '食伤' }],
                failure: [{ holds: wealth && !output, text: '七煞逢财无制' }],
                flaw: [{ holds: output && print, text: '七煞逢食制而又逢印' }],
                rescue: [],
            };
        case '伤官':
            return {
                success: [
                    { holds: wealth, text: '伤官生财', xiang: '财' },
                    { holds: print && printRooted, text: '伤官佩印而伤官旺，印有根', xiang: '印' },
                    { holds: weak && killer && print, text: '伤官旺、身主弱而透煞印', xiang: '煞印' },
                    { holds: killer && !wealth, text: '伤官带煞而无财', xiang: '煞' },
                ],
                failure: [
                    { holds: officer && !metalWaterHurting, text: '伤官非金水而见官' },
                    { holds: wealth && killer, text: '生财带煞' },
                    { holds: print && strong, text: '佩印而伤轻身旺' },
                ],
                flaw: [{ holds: print && wealth, text: '佩印而印又遭伤' }],
                rescue: [],
            };
        case '阳刃':
            return {
                success: [{ holds: (officer || killer) && (wealth || print) && !hurting, text: '阳刃透官煞而露财印，不见伤官', xiang: officer ? '官' : '煞' }],
                failure: [{ holds: !officer && !killer, text: '阳刃无官煞' }],
                flaw: [],
                rescue: [{ holds: (officer || killer) && output && print, text: '阳刃用官煞带伤食，而重印以护之', xiang: '印' }],
            };
        case '建禄':
        case '月劫':
            return {
                success: [
                    { holds: officer && (wealth || print), text: '透官而逢财印', xiang: '官' },
                    { holds: wealth && output, text: '透财而逢食伤', xiang: '财' },
                    { holds: killer && output, text: '透煞而遇制伏', xiang: '煞' },
                ],
                failure: [{ holds: !wealth && !officer, text: '无财官，透煞印' }],
                flaw: [],
                rescue: [],
            };
        default:
            return null;
    }
}

export function evaluatePatternQuality(input: PatternQualityInput, outerDecides: boolean): BaziPatternVerdict {
    if (outerDecides) {
        return { state: '依外格论', reason: '日主从化或一方专旺，月令正格不论成败（《子平真诠·论外格用舍》）', xiangShen: [] };
    }
    const rules = buildRules(input);
    if (!rules) {
        return { state: '未成格', reason: '月令格神不明', xiangShen: [] };
    }
    const pick = (clauses: Clause[]) => clauses.filter((clause) => clause.holds);
    const success = pick(rules.success);
    const failure = pick(rules.failure);
    const flaw = pick(rules.flaw);
    const rescue = pick(rules.rescue);
    const quote = (clauses: Clause[]) => [...new Set(clauses.map((clause) => clause.text))].join('；');
    const xiang = (clauses: Clause[]) => [...new Set(clauses.map((clause) => clause.xiang).filter((item): item is string => Boolean(item)))];

    if (failure.length > 0 && rescue.length > 0) {
        return { state: '败中有救', reason: `${quote(failure)}；救应：${quote(rescue)}（${SOURCE}）`, xiangShen: xiang(rescue) };
    }
    if (failure.length > 0) {
        return { state: '败格', reason: `${quote(failure)}（${SOURCE}）`, xiangShen: [] };
    }
    if (success.length > 0 && flaw.length > 0) {
        return { state: '成中有败', reason: `${quote(success)}；带忌：${quote(flaw)}（${SOURCE}）`, xiangShen: xiang(success) };
    }
    if (success.length > 0) {
        return { state: '成格', reason: `${quote(success)}（${SOURCE}）`, xiangShen: xiang(success) };
    }
    return { state: '未成格', reason: '四柱未见成格之神，亦无破格之神', xiangShen: [] };
}
