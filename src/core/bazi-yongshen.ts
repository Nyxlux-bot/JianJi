import { WuXing } from './liuyao-data';
import { CONTROLS, GENERATES, getController, getGeneratingParent, getGroupElement, getTenGodGroup, TenGodGroup } from './bazi-ten-gods';
import { BaziOuterPattern } from './bazi-outer-patterns';
import { BaziPatternVerdict } from './bazi-pattern-quality';

export type BaziUsefulGodMethod = '扶抑' | '从势' | '专旺' | '化气' | '格局';

export interface BaziUsefulGods {
    method: BaziUsefulGodMethod;
    useful: string; // 用神，如"印（火）"
    favorable: string[]; // 喜
    unfavorable: string[]; // 忌
    reason: string;
}

export interface UsefulGodInput {
    dayElement: WuXing;
    mainPattern: string;
    strengthGrade: string;
    groupForces: Record<TenGodGroup, number>;
    decisiveOuter?: BaziOuterPattern;
    verdict: BaziPatternVerdict;
}

const ZHEN_QUAN_ZA_GE = '《子平真诠·论杂格》';

function label(dayElement: WuXing, group: TenGodGroup): string {
    return `${group}（${getGroupElement(dayElement, group)}）`;
}

function generatorOf(dayElement: WuXing, group: TenGodGroup): TenGodGroup {
    return getTenGodGroup(dayElement, getGeneratingParent(getGroupElement(dayElement, group)));
}

function controllerOf(dayElement: WuXing, group: TenGodGroup): TenGodGroup {
    return getTenGodGroup(dayElement, getController(getGroupElement(dayElement, group)));
}

function build(method: BaziUsefulGodMethod, dayElement: WuXing, useful: TenGodGroup, favorable: TenGodGroup[], unfavorable: TenGodGroup[], reason: string): BaziUsefulGods {
    const unique = (groups: TenGodGroup[]) => [...new Set(groups)];
    const favorableGroups = unique([useful, ...favorable]);
    return {
        method,
        useful: label(dayElement, useful),
        favorable: favorableGroups.map((group) => label(dayElement, group)),
        unfavorable: unique(unfavorable).filter((group) => !favorableGroups.includes(group)).map((group) => label(dayElement, group)),
        reason,
    };
}

// 化气格以化神论，喜忌按化神五行而非日主十神
function resolveTransformation(name: string): BaziUsefulGods | null {
    const element = name.match(/化(.)格$/)?.[1] as WuXing | undefined;
    if (!element || !GENERATES[element]) {
        return null;
    }
    return {
        method: '化气',
        useful: `化神（${element}）`,
        favorable: [`化神（${element}）`, `化神之印（${getGeneratingParent(element)}）`, `财伤亦可（${GENERATES[element]}、${CONTROLS[element]}）`],
        unfavorable: [`化神之官煞（${getController(element)}）`],
        reason: `${name}：运喜所化之物，与所化之印绶，财伤亦可，不利官煞（${ZHEN_QUAN_ZA_GE}）`,
    };
}

function resolveFollow(input: UsefulGodInput, name: string): BaziUsefulGods {
    const { dayElement, groupForces } = input;
    if (/从财/.test(name)) {
        return build('从势', dayElement, '财', ['食伤'], ['印', '比劫'], `${name}：运喜伤食财乡，不宜身旺（${ZHEN_QUAN_ZA_GE}弃命保财）`);
    }
    if (/从杀/.test(name)) {
        return build('从势', dayElement, '官杀', ['财'], ['印', '比劫', '食伤'], `${name}：运喜财官，不宜身旺，食伤则尤忌（${ZHEN_QUAN_ZA_GE}弃命从煞）`);
    }
    if (/从儿/.test(name)) {
        return build('从势', dayElement, '食伤', ['财'], ['印', '比劫'], `${name}：顺从食伤之势，喜食伤生财，忌印夺食、比劫助身（《滴天髓·从象》）`);
    }
    if (/从势/.test(name)) {
        const strongest = (['食伤', '财', '官杀'] as TenGodGroup[]).reduce((best, group) => (groupForces[group] > groupForces[best] ? group : best));
        return build('从势', dayElement, strongest, ['食伤', '财', '官杀'], ['印', '比劫'], `${name}：财官食伤并旺，顺其势而用最旺之${strongest}，忌印比扶身（《滴天髓·从象》）`);
    }
    if (/从旺/.test(name)) {
        return build('专旺', dayElement, '比劫', ['印', '食伤'], ['官杀', '财'], `${name}：顺其旺神，喜比劫印绶，食伤泄秀亦可，忌官杀财星逆其旺势（《滴天髓·从象》）`);
    }
    return build('专旺', dayElement, '印', ['比劫'], ['财', '官杀', '食伤'], `${name}：印比重重，顺其强势，忌财坏印、官杀犯旺（《滴天髓·从象》）`);
}

const XIANG_SHEN_GROUPS: Record<string, TenGodGroup> = { 财: '财', 官: '官杀', 煞: '官杀', 印: '印', 煞印: '印', 食: '食伤', 食伤: '食伤', 劫: '比劫' };
// 《子平真诠·论用神》"财官印食，此用神之善而顺用之者也；煞伤劫刃，用神之不善而逆用之者也"
const MAIN_PATTERN_USE: Record<string, TenGodGroup> = {
    正官: '官杀', 正财: '财', 偏财: '财', 正印: '印', 偏印: '印', 食神: '食伤',
    七杀: '食伤', 伤官: '印', 阳刃: '官杀', 建禄: '官杀', 月劫: '官杀',
};

function resolveNormal(input: UsefulGodInput): BaziUsefulGods {
    const { dayElement, groupForces: forces, strengthGrade } = input;
    if (['身弱', '偏弱'].includes(strengthGrade)) {
        const heaviest = (['官杀', '食伤', '财'] as TenGodGroup[]).reduce((best, group) => (forces[group] > forces[best] ? group : best));
        const useful: TenGodGroup = heaviest === '财' ? '比劫' : '印';
        const why = ({ 官杀: '官杀重则用印化杀生身', 食伤: '食伤泄重则用印制伤生身', 财: '财多身弱则用比劫帮身分财' } as Record<string, string>)[heaviest];
        return build('扶抑', dayElement, useful, ['印', '比劫'], [heaviest, controllerOf(dayElement, useful)],
            `${strengthGrade}，异党以${heaviest}最重：${why}`);
    }
    if (['身旺', '偏旺'].includes(strengthGrade)) {
        const printDominant = forces.印 > forces.比劫;
        if (printDominant) {
            return build('扶抑', dayElement, '财', ['食伤', '财'], ['印', '官杀', '比劫'], `${strengthGrade}，同党以印为重：财星破印为用，忌官杀生印`);
        }
        const useful = (['官杀', '食伤', '财'] as TenGodGroup[]).find((group) => forces[group] > 0) ?? '食伤';
        return build('扶抑', dayElement, useful, ['食伤', '财', '官杀'], ['比劫', '印'], `${strengthGrade}，同党以比劫为重：取${useful}克泄耗身，忌印比再扶`);
    }
    const xiang = input.verdict.xiangShen.map((item) => XIANG_SHEN_GROUPS[item]).find(Boolean);
    const baseName = input.mainPattern.replace(/^杂气/, '').replace(/格$/, '');
    const useful = xiang ?? MAIN_PATTERN_USE[baseName] ?? '印';
    const basis = xiang
        ? `取相神${useful}（《子平真诠·论相神紧要》）`
        : `按月令${baseName}${['七杀', '伤官', '阳刃', '建禄', '月劫'].includes(baseName) ? '逆用' : '顺用'}（《子平真诠·论用神》）`;
    return build('格局', dayElement, useful, [generatorOf(dayElement, useful)], [controllerOf(dayElement, useful)], `${strengthGrade}，日主不偏，以格局取用：${basis}`);
}

export function resolveUsefulGods(input: UsefulGodInput): BaziUsefulGods {
    const decisive = input.decisiveOuter?.name;
    if (decisive) {
        const transformed = resolveTransformation(decisive);
        if (transformed) {
            return transformed;
        }
        if (/曲直|炎上|稼穑|从革|润下/.test(decisive)) {
            return build('专旺', input.dayElement, '比劫', ['印', '食伤', '财'], ['官杀'],
                `${decisive}：取五行一方秀气，喜印露而体纯，运喜印绶比劫之乡，财食亦吉，官煞则忌（${ZHEN_QUAN_ZA_GE}）`);
        }
        if (/从/.test(decisive)) {
            return resolveFollow(input, decisive);
        }
    }
    return resolveNormal(input);
}

