import { TIANGAN_WUXING, WuXing } from './liuyao-data';

export type TenGodGroup = '比劫' | '印' | '食伤' | '财' | '官杀';

const YANG_STEMS = new Set(['甲', '丙', '戊', '庚', '壬']);

export const GENERATES: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
export const CONTROLS: Record<WuXing, WuXing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
// 日干禄位（戊己从火土同宫：戊禄巳、己禄午）
export const LU_BRANCH: Record<string, string> = {
    甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
};

export function getStemPolarity(stem: string): '阴' | '阳' {
    return YANG_STEMS.has(stem) ? '阳' : '阴';
}

export function getGeneratingParent(element: WuXing): WuXing {
    const parent = (Object.keys(GENERATES) as WuXing[]).find((candidate) => GENERATES[candidate] === element);
    if (!parent) {
        throw new Error(`无法解析${element}的生扶五行`);
    }
    return parent;
}

export function getController(element: WuXing): WuXing {
    const controller = (Object.keys(CONTROLS) as WuXing[]).find((candidate) => CONTROLS[candidate] === element);
    if (!controller) {
        throw new Error(`无法解析${element}的克制五行`);
    }
    return controller;
}

export function getTenGod(dayStem: string, targetStem: string): string {
    const dayElement = TIANGAN_WUXING[dayStem];
    const targetElement = TIANGAN_WUXING[targetStem];
    if (!dayElement || !targetElement) {
        return '';
    }

    const samePolarity = getStemPolarity(dayStem) === getStemPolarity(targetStem);
    if (dayElement === targetElement) {
        return samePolarity ? '比肩' : '劫财';
    }
    if (GENERATES[dayElement] === targetElement) {
        return samePolarity ? '食神' : '伤官';
    }
    if (CONTROLS[dayElement] === targetElement) {
        return samePolarity ? '偏财' : '正财';
    }
    if (CONTROLS[targetElement] === dayElement) {
        return samePolarity ? '七杀' : '正官';
    }
    return samePolarity ? '偏印' : '正印';
}

export function getTenGodGroup(dayElement: WuXing, element: WuXing): TenGodGroup {
    if (element === dayElement) return '比劫';
    if (GENERATES[element] === dayElement) return '印';
    if (GENERATES[dayElement] === element) return '食伤';
    if (CONTROLS[dayElement] === element) return '财';
    return '官杀';
}

export function getGroupElement(dayElement: WuXing, group: TenGodGroup): WuXing {
    switch (group) {
        case '比劫': return dayElement;
        case '印': return getGeneratingParent(dayElement);
        case '食伤': return GENERATES[dayElement];
        case '财': return CONTROLS[dayElement];
        default: return getController(dayElement);
    }
}
