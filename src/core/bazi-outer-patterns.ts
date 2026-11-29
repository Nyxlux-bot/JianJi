import { GAN_HE, ZHI_CHONG, ZHI_SAN_HE, ZHI_SAN_HUI } from './bazi-relation-rules';
import { DIZHI_WUXING, TIANGAN_WUXING, WuXing } from './liuyao-data';
import { GENERATES, getController, getTenGod, LU_BRANCH, TenGodGroup } from './bazi-ten-gods';

// 外格只作"兼论"列出：月令正格仍是主格（《子平真诠·论外格用舍》"提纲有用提纲重"）
export interface BaziOuterPattern {
    name: string;
    source: string;
}

export interface OuterPatternInput {
    stems: string[]; // 年、月、日、时干
    branches: string[]; // 年、月、日、时支
    dayMasterRootLevel: number; // 3 本气、2 中气、1 余气、0 无根（已计冲、合局）
    strengthGrade: string;
    groupForces: Record<TenGodGroup, number>;
}

interface PatternFacts extends OuterPatternInput {
    dayStem: string;
    dayElement: WuXing;
    dayPillar: string;
    hourPillar: string;
    visibleStems: string[]; // 年、月、时干
    visibleTenGods: string[];
}

const ZAI_YUAN = '《渊海子平·格局》';
const ZHEN_QUAN = '《子平真诠·论杂格》';
const DI_TIAN_SUI = '《滴天髓》';

const SPECIAL_DOMINANT_SHARE = 0.5; // 所从之神须占异党力量过半，否则论从势
const COMBINATION_SEASON: Record<WuXing, string[]> = {
    土: ['辰', '戌', '丑', '未'],
    金: ['申', '酉', '戌'],
    水: ['亥', '子', '丑'],
    木: ['寅', '卯', '辰'],
    火: ['巳', '未'], // 《渊海子平·论运化气》戊癸化火"南不化午"
};
const HIDDEN_MAIN_STEMS: Record<string, string> = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };
const SPECIAL_ELEMENT_NAMES: Record<WuXing, string> = { 木: '曲直格', 火: '炎上格', 土: '稼穑格', 金: '从革格', 水: '润下格' };

function countBranch(facts: PatternFacts, branch: string): number {
    return facts.branches.filter((item) => item === branch).length;
}

function hasAllBranches(facts: PatternFacts, members: string): boolean {
    return [...members].every((branch) => facts.branches.includes(branch));
}

function hasAnyBranch(facts: PatternFacts, members: string): boolean {
    return [...members].some((branch) => facts.branches.includes(branch));
}

function hasVisibleStem(facts: PatternFacts, stems: string): boolean {
    return facts.visibleStems.some((stem) => stems.includes(stem));
}

function hasVisibleElement(facts: PatternFacts, element: WuXing): boolean {
    return facts.visibleStems.some((stem) => TIANGAN_WUXING[stem] === element);
}

function hasVisibleTenGod(facts: PatternFacts, ...tenGods: string[]): boolean {
    return facts.visibleTenGods.some((tenGod) => tenGods.includes(tenGod));
}

function isBranchClashed(facts: PatternFacts, index: number): boolean {
    const branch = facts.branches[index];
    return facts.branches.some((other, otherIndex) => otherIndex !== index
        && ZHI_CHONG.some((pair) => pair === `${branch}${other}` || pair === `${other}${branch}`));
}

function fullCombinationElements(facts: PatternFacts): WuXing[] {
    return [ZHI_SAN_HUI, ZHI_SAN_HE].flatMap((table) => Object.entries(table)
        .filter(([members]) => hasAllBranches(facts, members))
        .map(([, element]) => element));
}

// 专旺五格："甲乙日干，取地支寅卯辰，或亥卯未木局！要不见辛庚之气"；稼穑须辰戌丑未全
function detectSpecialElementPattern(facts: PatternFacts): BaziOuterPattern | null {
    const element = facts.dayElement;
    const formed = element === '土'
        ? hasAllBranches(facts, '辰戌丑未')
        : fullCombinationElements(facts).includes(element);
    if (!formed || hasVisibleElement(facts, getController(element))) {
        return null;
    }
    // 炎上"局中无水"、润下"忌辰戌丑未官乡"：官杀不得透出（上一行已判），炎上另不见水支
    if (element === '火' && hasAnyBranch(facts, '亥子')) {
        return null;
    }
    return { name: SPECIAL_ELEMENT_NAMES[element], source: `${ZAI_YUAN}外十八格` };
}

// 化气格：日干与月干或时干相合，化神得令，独自相合，不见克化神之干（《滴天髓·化象》原注）
function detectTransformation(facts: PatternFacts): BaziOuterPattern | null {
    const partnerIndex = [1, 3].find((index) => GAN_HE[`${facts.dayStem}${facts.stems[index]}`] || GAN_HE[`${facts.stems[index]}${facts.dayStem}`]);
    if (partnerIndex === undefined) {
        return null;
    }
    const partner = facts.stems[partnerIndex];
    const element = GAN_HE[`${facts.dayStem}${partner}`] ?? GAN_HE[`${partner}${facts.dayStem}`];
    if (!COMBINATION_SEASON[element].includes(facts.branches[1])) {
        return null; // 化神不得月令，合而不化
    }
    const otherStems = facts.stems.filter((_, index) => index !== 2 && index !== partnerIndex);
    if (otherStems.includes(partner) || otherStems.includes(facts.dayStem)) {
        return null; // 争合、妒合不化
    }
    // 《滴天髓·假化》原注"日主孤弱而遇合神真，不能不化"：日主中气以上有根则不孤弱，合而不化
    if (facts.dayMasterRootLevel >= 2) {
        return null;
    }
    const transformedDamaged = otherStems.some((stem) => TIANGAN_WUXING[stem] === getController(element));
    const isFalse = transformedDamaged || facts.dayMasterRootLevel === 1; // "化神有余而日带根苗""闲神来伤化气"
    return { name: `${isFalse ? '假化' : '化'}${element}格`, source: `${DI_TIAN_SUI}化象、假化；${ZAI_YUAN}化气十段锦` };
}

// 从格命名：从弱按所从之神（过半为从财、从杀、从儿，否则从势）；从强按比劫、印孰重
function detectFollowPattern(facts: PatternFacts, special: BaziOuterPattern | null): BaziOuterPattern | null {
    const isFalse = facts.strengthGrade.startsWith('假');
    const prefix = isFalse ? '假' : '';
    if (facts.strengthGrade.endsWith('从弱')) {
        const { 财: wealth, 官杀: officer, 食伤: output } = facts.groupForces;
        const total = wealth + officer + output;
        const [topGroup, topForce] = ([['财', wealth], ['官杀', officer], ['食伤', output]] as [string, number][])
            .reduce((best, item) => (item[1] > best[1] ? item : best));
        const name = total > 0 && topForce / total >= SPECIAL_DOMINANT_SHARE
            ? { 财: '弃命从财格', 官杀: '弃命从杀格', 食伤: '从儿格' }[topGroup]
            : '从势格';
        return { name: `${prefix}${name}`, source: `${ZHEN_QUAN}弃命从财、弃命从煞；${DI_TIAN_SUI}从象、假从` };
    }
    if (facts.strengthGrade.endsWith('从强')) {
        if (special) {
            return null; // 已成一方秀气，以专旺格名
        }
        const name = facts.groupForces.比劫 >= facts.groupForces.印 ? '从旺格' : '从强格';
        return { name: `${prefix}${name}`, source: `${DI_TIAN_SUI}从象` };
    }
    return null;
}

interface LiteralPattern {
    name: string;
    source: string;
    matches: (facts: PatternFacts) => boolean;
}

const noOfficerVisible = (facts: PatternFacts) => !hasVisibleTenGod(facts, '正官', '七杀');
// 拱位：日、时两支之间所夹之支
const GONG_LU_PAIRS: [string, string, string][] = [['丁巳', '丁未', '午'], ['己未', '己巳', '午'], ['戊辰', '戊午', '巳'], ['癸丑', '癸亥', '子'], ['癸亥', '癸丑', '子']];
const GONG_GUI_PAIRS: [string, string, string][] = [['甲寅', '甲子', '丑'], ['壬子', '壬寅', '丑'], ['甲申', '甲戌', '酉'], ['戊申', '戊午', '未'], ['乙未', '乙酉', '申'], ['辛丑', '辛卯', '寅']];
const JIA_QIU_PAIRS: [string, string, string][] = [['甲寅', '甲子', '丑'], ['乙卯', '丁巳', '辰'], ['甲午', '壬申', '未'], ['癸酉', '癸亥', '戌']];

function matchesGongPattern(facts: PatternFacts, pairs: [string, string, string][]): boolean {
    const pair = pairs.find(([day, hour]) => facts.dayPillar === day && facts.hourPillar === hour);
    return Boolean(pair) && !facts.branches.includes(pair![2]) && !isBranchClashed(facts, 2) && !isBranchClashed(facts, 3);
}

// 各格条件逐字取自原文："不见/忌/怕"者为不成，"为妙"者不作硬性要求
const LITERAL_PATTERNS: LiteralPattern[] = [
    {
        name: '时上偏财格', source: `${ZAI_YUAN}内十八格`,
        // "只要时上一位；不要多，而三处不要再见财。却怕冲"
        matches: (f) => f.visibleTenGods[2] === '偏财' && !f.visibleTenGods.slice(0, 2).some((g) => g === '偏财' || g === '正财') && !isBranchClashed(f, 3),
    },
    {
        name: '时上一位贵格', source: `${ZAI_YUAN}内十八格`,
        // "惟只时上，只见一位方为贵……要本身自旺"
        matches: (f) => f.visibleTenGods[2] === '七杀' && !f.visibleTenGods.slice(0, 2).some((g) => g === '七杀' || g === '正官')
            && !['身弱', '偏弱', '从弱', '假从弱'].includes(f.strengthGrade),
    },
    {
        name: '合禄格', source: `${ZAI_YUAN}内十八格；${ZHEN_QUAN}`,
        // 戊日庚申时："四柱有甲乙字丙字巳字刑坏……甲丙卯寅兼巳字"；癸日庚申时："有戊字并巳字……或丙字""大忌寅来"
        // （子平真诠例盘己酉、癸未、癸未、庚申，年透己土七杀仍入格）
        matches: (f) => (f.dayStem === '戊' && f.hourPillar === '庚申' && !hasVisibleStem(f, '甲乙丙') && !hasAnyBranch(f, '寅卯巳'))
            || (f.dayStem === '癸' && f.hourPillar === '庚申' && !hasVisibleStem(f, '戊丙') && !hasAnyBranch(f, '巳寅')),
    },
    {
        name: '归禄格', source: `${ZAI_YUAN}内十八格`,
        // "六甲日生人得寅时，谓之归禄……但四柱全不见官杀"
        matches: (f) => f.branches[3] === LU_BRANCH[f.dayStem] && noOfficerVisible(f)
            && !f.branches.some((branch) => DIZHI_WUXING[branch] === getController(f.dayElement)),
    },
    { name: '拱禄格', source: `${ZAI_YUAN}内十八格`, matches: (f) => matchesGongPattern(f, GONG_LU_PAIRS) && !hasVisibleTenGod(f, '七杀') },
    { name: '拱贵格', source: `${ZAI_YUAN}内十八格`, matches: (f) => matchesGongPattern(f, GONG_GUI_PAIRS) && noOfficerVisible(f) },
    {
        name: '六乙鼠贵格', source: `${ZAI_YUAN}内十八格`,
        // "六乙日子时……四柱中元无官星……大怕午字冲之……庚字辛字并申字酉字丑字……减分数"
        matches: (f) => f.dayStem === '乙' && f.branches[3] === '子' && !hasVisibleStem(f, '庚辛') && !hasAnyBranch(f, '申酉丑午'),
    },
    {
        name: '井栏叉格', source: `${ZHEN_QUAN}；${ZAI_YUAN}内十八格`,
        // 子平真诠"庚金生三七月……以申子辰冲寅午戌……若透丙丁，有巳午……非井拦之格"（例盘戊子、庚申、庚申、庚申）
        matches: (f) => f.dayStem === '庚' && ['辰', '申'].includes(f.branches[1])
            && f.branches.filter((branch) => '申子辰'.includes(branch)).length >= 3 && f.branches.includes('申') && hasAnyBranch(f, '子辰')
            && !hasAnyBranch(f, '寅午戌巳') && !hasVisibleStem(f, '丙丁'),
    },
    {
        name: '飞天禄马格', source: `${ZAI_YUAN}内十八格`,
        // 庚壬日"用子字多"，忌丁午（庚）、己午（壬）；辛癸日"用亥字"多，忌丙巳（辛）、戊巳（癸），癸日见戌则亥不冲
        matches: (f) => (['庚', '壬'].includes(f.dayStem) && countBranch(f, '子') >= 2 && !f.branches.includes('午')
                && !hasVisibleStem(f, f.dayStem === '庚' ? '丁' : '己'))
            || (['辛', '癸'].includes(f.dayStem) && countBranch(f, '亥') >= 2 && !f.branches.includes('巳')
                && !hasVisibleStem(f, f.dayStem === '辛' ? '丙' : '戊') && !(f.dayStem === '癸' && f.branches.includes('戌'))),
    },
    {
        name: '六阴朝阳格', source: `${ZAI_YUAN}内十八格；${ZHEN_QUAN}朝阳`,
        // "六辛日……戊子时……子字则要一位……有丙字丁字午字，则减分数"；子平真诠"要干头无木火"
        matches: (f) => f.dayStem === '辛' && f.hourPillar === '戊子' && countBranch(f, '子') === 1
            && !hasVisibleStem(f, '甲乙丙丁') && !f.branches.includes('午'),
    },
    {
        name: '壬骑龙背格', source: `${ZAI_YUAN}内十八格`,
        // "以辰多者贵，寅多者富……大忌官星来破格"
        matches: (f) => f.dayPillar === '壬辰' && (countBranch(f, '辰') >= 2 || countBranch(f, '寅') >= 2) && !hasVisibleStem(f, '戊己'),
    },
    {
        name: '刑合格', source: `${ZAI_YUAN}内十八格；${ZHEN_QUAN}`,
        // "六癸日……甲寅时……有戊字巳字，则减分数。又怕庚寅伤甲字……忌申字"
        matches: (f) => f.dayStem === '癸' && f.hourPillar === '甲寅' && !hasVisibleStem(f, '戊己庚') && !hasAnyBranch(f, '巳申'),
    },
    {
        name: '子遥巳格', source: `${ZAI_YUAN}内十八格；${ZHEN_QUAN}遥合`,
        // "甲子日逢甲子时……不喜庚辛申酉出，丑来相绊亦非宜；更无午字相冲害"
        matches: (f) => f.dayPillar === '甲子' && f.hourPillar === '甲子' && !hasVisibleStem(f, '庚辛') && !hasAnyBranch(f, '申酉丑午'),
    },
    {
        name: '丑遥巳格', source: `${ZAI_YUAN}内十八格；${ZHEN_QUAN}遥合`,
        // "辛丑、癸丑二日……丑字多为妙……有子字绊住"；辛嫌巳午丙丁，癸嫌戊己巳丁
        matches: (f) => ['辛丑', '癸丑'].includes(f.dayPillar) && countBranch(f, '丑') >= 2 && !f.branches.includes('子')
            && (f.dayStem === '辛'
                ? !hasVisibleStem(f, '丙丁') && !hasAnyBranch(f, '巳午')
                : !hasVisibleStem(f, '戊己丁') && !f.branches.includes('巳')),
    },
    {
        name: '倒冲格', source: `${ZHEN_QUAN}；${ZAI_YUAN}内十八格`,
        // 子平真诠"以四柱列财官而对面以冲之，要支中字多，方冲得动……运忌填实"（例盘戊午×4冲子财、甲寅庚午丙午甲午冲子官）；
        // 渊海"四柱中元无官星，方用此格……若四柱有未字，则午不能去冲……若四柱中有辰字，则巳不能冲"
        matches: (f) => {
            const branch = f.branches[2];
            const target = ZHI_CHONG.map((pair) => (pair[0] === branch ? pair[1] : pair[1] === branch ? pair[0] : '')).find(Boolean);
            if (!target || countBranch(f, branch) < 3 || f.branches.includes(target)) return false;
            const targetStem = HIDDEN_MAIN_STEMS[target];
            const targetGod = getTenGod(f.dayStem, targetStem);
            const filled = f.visibleStems.some((stem) => TIANGAN_WUXING[stem] === TIANGAN_WUXING[targetStem]);
            const binder = { 午: '未', 巳: f.dayStem === '丁' ? '辰申' : '申' }[branch] ?? '';
            return ['正官', '七杀', '正财', '偏财'].includes(targetGod) && !filled && !hasAnyBranch(f, binder);
        },
    },
    {
        name: '六甲趋干格', source: `${ZAI_YUAN}外十八格`,
        // "六甲日生，亥多者是！有官杀，非此格……忌巳字冲之……忌见财星，及寅巳二字"
        matches: (f) => f.dayStem === '甲' && countBranch(f, '亥') >= 2 && !hasVisibleStem(f, '庚辛戊己') && !hasAnyBranch(f, '巳寅'),
    },
    {
        name: '六壬趋艮格', source: `${ZAI_YUAN}外十八格`,
        // "壬水日主多见寅字……怕午字申字冲之，忌财官填实"
        matches: (f) => f.dayStem === '壬' && countBranch(f, '寅') >= 2 && !hasAnyBranch(f, '午申') && !hasVisibleStem(f, '丙丁戊己'),
    },
    {
        name: '勾陈得位格', source: `${ZAI_YUAN}外十八格`,
        // "勾陈遇亥卯未木局为官，申子辰水局为财地……戊寅戊子戊申、己卯己亥己未日"
        matches: (f) => ['戊寅', '戊子', '戊申', '己卯', '己亥', '己未'].includes(f.dayPillar) && (hasAllBranches(f, '亥卯未') || hasAllBranches(f, '申子辰')),
    },
    {
        name: '玄武当权格', source: `${ZAI_YUAN}外十八格`,
        // "壬癸二日生，值寅午戌火局为财，辰戌丑未为官……壬寅壬午壬戌、癸巳癸未癸丑"
        matches: (f) => ['壬寅', '壬午', '壬戌', '癸巳', '癸未', '癸丑'].includes(f.dayPillar) && (hasAllBranches(f, '寅午戌') || hasAllBranches(f, '辰戌丑未')),
    },
    {
        name: '日德秀气格', source: `${ZAI_YUAN}外十八格`,
        // "要天干三个乙字，地支巳酉丑全"
        matches: (f) => f.stems.filter((stem) => stem === '乙').length >= 3 && hasAllBranches(f, '巳酉丑'),
    },
    {
        name: '福德格', source: `${ZAI_YUAN}外十八格`,
        // "己丑日主，地支巳酉丑全……福德非独己土，五陰皆有"
        matches: (f) => '乙丁己辛癸'.includes(f.dayStem) && '巳酉丑'.includes(f.branches[2]) && hasAllBranches(f, '巳酉丑'),
    },
    {
        name: '伤官生财格', source: `${ZAI_YUAN}外十八格`,
        // "乙日生，地支见寅午戌局全……怕官乡"
        matches: (f) => fullCombinationElements(f).includes(GENERATES[f.dayElement]) && !hasVisibleTenGod(f, '正官', '七杀'),
    },
    {
        name: '伤官带杀格', source: `${ZAI_YUAN}外十八格`,
        // "甲乙日生，寅午戌地支全。若干头有庚辛，则藉庚辛为权"
        matches: (f) => fullCombinationElements(f).includes(GENERATES[f.dayElement]) && hasVisibleTenGod(f, '正官', '七杀'),
    },
    { name: '岁德扶财格', source: `${ZAI_YUAN}外十八格`, matches: (f) => ['正财', '偏财'].includes(f.visibleTenGods[0]) }, // "甲日见戊己年"
    { name: '岁德扶杀格', source: `${ZAI_YUAN}外十八格`, matches: (f) => f.visibleTenGods[0] === '七杀' }, // "甲日见庚年"
    { name: '夹丘格', source: `${ZAI_YUAN}外十八格`, matches: (f) => matchesGongPattern(f, JIA_QIU_PAIRS) && noOfficerVisible(f) }, // "要虚拱，不要填实……不犯柱中官杀位"
    {
        name: '两干不杂格', source: `${ZAI_YUAN}外十八格`,
        // "年月日时，连占两干，统一而不杂"
        matches: (f) => f.stems[0] === f.stems[1] && f.stems[2] === f.stems[3] && f.stems[0] !== f.stems[2],
    },
];

export function detectOuterPatterns(input: OuterPatternInput): BaziOuterPattern[] {
    const dayStem = input.stems[2];
    const dayElement = TIANGAN_WUXING[dayStem];
    if (!dayElement) {
        return [];
    }
    const visibleStems = [input.stems[0], input.stems[1], input.stems[3]];
    const facts: PatternFacts = {
        ...input,
        dayStem,
        dayElement,
        dayPillar: `${input.stems[2]}${input.branches[2]}`,
        hourPillar: `${input.stems[3]}${input.branches[3]}`,
        visibleStems,
        visibleTenGods: visibleStems.map((stem) => getTenGod(dayStem, stem)),
    };
    const special = detectSpecialElementPattern(facts);
    return [
        detectFollowPattern(facts, special),
        special,
        detectTransformation(facts),
        ...LITERAL_PATTERNS.filter((pattern) => pattern.matches(facts)).map(({ name, source }) => ({ name, source })),
    ].filter((pattern): pattern is BaziOuterPattern => pattern !== null);
}

// 供用神判断：外格里改变取用的那一类。化气格以化论；从格随旺衰判定；一方秀气须日主确已旺极
// （《子平真诠·论杂格》"本是一派劫财"），否则仍按月令正格取用
export function resolveDecisiveOuterPattern(patterns: BaziOuterPattern[], strengthGrade: string): BaziOuterPattern | undefined {
    return patterns.find((pattern) => /化.格$/.test(pattern.name))
        ?? patterns.find((pattern) => /从(财|杀|儿|势|旺|强)格$/.test(pattern.name))
        ?? patterns.find((pattern) => /^(曲直|炎上|稼穑|从革|润下)格$/.test(pattern.name) && ['身旺', '从强', '假从强'].includes(strengthGrade));
}

