import {
    BaziAnalysisProfile,
    BaziBaseInfo,
    BaziCangGanGroup,
    BaziFourPillars,
    BaziShufangDetail,
    BaziSubject,
} from './bazi-types';
import { evaluateBaziRelationInteractions, BaziRelationState, BaziRelationType } from './bazi-relations';
import { SixtyCycle } from 'tyme4ts';
import { ZHI_BAN_HE, ZHI_CHONG, ZHI_SAN_HE, ZHI_SAN_HUI } from './bazi-relation-rules';
import { buildWuXingBandFromMonthBranch } from './renyuan-duty';
import { DIZHI_WUXING, TIANGAN_WUXING, WuXing } from './liuyao-data';
import { CONTROLS, GENERATES, getGeneratingParent, getStemPolarity, getTenGod, getTenGodGroup, LU_BRANCH, TenGodGroup } from './bazi-ten-gods';
import { BaziOuterPattern, detectOuterPatterns, resolveDecisiveOuterPattern } from './bazi-outer-patterns';
import { evaluatePatternQuality } from './bazi-pattern-quality';
import { resolveTiaoHou } from './bazi-tiaohou';
import { resolveUsefulGods } from './bazi-yongshen';

export const BAZI_ANALYSIS_PROFILE_VERSION: BaziAnalysisProfile['version'] = 'bazi_school_analysis_v15';

type StrengthStatus = '旺' | '相' | '休' | '囚' | '死' | '—';
export interface BaziAnalysisInput {
    fourPillars: BaziFourPillars;
    cangGan: [BaziCangGanGroup, BaziCangGanGroup, BaziCangGanGroup, BaziCangGanGroup];
    baseInfo: BaziBaseInfo;
    subject: BaziSubject;
};

const SUPPORTIVE_STATUSES = new Set<StrengthStatus>(['旺', '相']);
const STRUCTURE_TEN_GODS = new Set(['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印']);
const PEER_TEN_GODS = new Set(['比肩', '劫财']);
const ZAQI_BRANCHES = new Set(['辰', '戌', '丑', '未']);
const YANG_REN_BRANCH: Record<string, string> = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };

type StrengthGrade = '身旺' | '偏旺' | '平和' | '偏弱' | '身弱' | '从强' | '从弱' | '假从强' | '假从弱';
// 天干 10、地支 12、藏干本中余比例与五行能量模型（bazi-wuxing-energy）一致
const STRENGTH_STEM_WEIGHT = 10;
const STRENGTH_BRANCH_WEIGHT = 12;
const HIDDEN_STEM_RATIOS: Record<number, number[]> = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };
const MONTH_BRANCH_FACTOR = 2.5; // 月令为提纲，约占全盘三成；按 11 个标注盘校准（3 倍时平和/偏旺仅隔 1.7 个点，2.5 倍拉开到 7.8）
// 离日主越远力量越减：年 0.8，月、时紧贴 0.9，日支坐下 1.0（通行"邻支减一成、隔支减两成"）
const BRANCH_POSITION_FACTORS = [0.8, 0.9, 1, 0.9];
const VISIBLE_STEM_POSITION_FACTORS = [0.8, 1, 1]; // 年、月、时干
const ROOTLESS_STEM_FACTOR = 0.5;
const ROOTLESS_PRINT_RECEIVED_FACTOR = 0.5; // 日主无根时印的生扶只收一半，另一半不计入任何一方
const SEASON_SUPPORT_BONUS = 1.2;
// 五档阈值按命理师标注定死，取相邻两档标注盘之间的中点（不再每轮重取分位，避免分界漂移）：
// 身弱最高 34.5%（丙寅 己亥 己卯 辛未）、偏弱最低 35.9% → 35%（两侧余量都不足 1 个点）；偏弱 35.9%、平和最低 46.3% → 41%；平和最高 50.5%、偏旺最低 58.3% → 54%；
// 身旺暂无标注盘，沿用 1950–2049 年抽样同党占比的 80 分位 69%
// shortcut: 辛巳 辛卯 己巳 壬申（命理师判偏弱）算得 26.9% 落在身弱，疑缺地支杀印相生或火土同宫，待命理师说明理由后再补；
// 另未计合而不化、六合化气、刑害
export const NORMAL_STRENGTH_GRADES = [
    { grade: '身旺', minRatio: 0.69 },
    { grade: '偏旺', minRatio: 0.54 },
    { grade: '平和', minRatio: 0.41 },
    { grade: '偏弱', minRatio: 0.35 },
    { grade: '身弱', minRatio: 0 },
] as const;
const FOLLOW_STRONG_MIN_RATIO = 0.65; // 各支本气皆印比时，比例只挡掉多个虚透异党
const FOLLOW_STRONG_DOMINANT_RATIO = 0.8; // 地支本气夹杂异党时，同党须过八成才论从强
const ZHONG_SHEN_BRANCHES = new Set(['子', '午', '卯', '酉']);
const COMBINATION_CENTER_STEMS: Partial<Record<WuXing, string>> = { 水: '癸', 木: '乙', 火: '丁', 金: '辛' }; // 子卯午酉本气
const FOLLOW_WEAK_MAX_RATIO = 0.3; // 《滴天髓》从象、假从例盘的同党占比都在三成以内
const ADJACENT_CHONG_REMAINING = 0;
const DISTANT_CHONG_REMAINING = 0.5;
const MAIN_QI_ROOT = 3;
const MIDDLE_QI_ROOT = 2;
const ACTION_RELATIONS = new Set<BaziRelationType>([
    'gan_ke',
    'gan_chong',
    'zhi_chong',
    'zhi_po',
    'zhi_hai',
    'zhi_xing_pair',
    'zhi_xing_summary',
    'zhi_self_xing',
    'pillar_gaitou',
    'pillar_jiejiao',
    'pillar_fanyin',
]);
const COMBINATION_RELATIONS = new Set<BaziRelationType>([
    'gan_he',
    'zhi_san_hui',
    'zhi_san_he',
    'zhi_liu_he',
    'zhi_an_he',
]);

function isSamePartyElement(dayElement: WuXing, element: WuXing | undefined): boolean {
    return element === dayElement || (element !== undefined && GENERATES[element] === dayElement);
}

function getHiddenStems(input: BaziAnalysisInput): string[][] {
    return input.cangGan.map((group) => group.items.map((item) => item.gan));
}

function getMonthBranch(input: BaziAnalysisInput): string {
    return input.fourPillars[1].slice(1, 2);
}

function getDayMasterStem(input: BaziAnalysisInput): string {
    return input.fourPillars[2].slice(0, 1);
}

function getStrengthFacts(input: BaziAnalysisInput): {
    status: StrengthStatus;
    dayRoot: boolean;
    supportRoot: boolean;
} {
    const dayStem = getDayMasterStem(input);
    const dayElement = TIANGAN_WUXING[dayStem];
    const supportElement = dayElement ? getGeneratingParent(dayElement) : undefined;
    const monthBranch = getMonthBranch(input);
    const status = (buildWuXingBandFromMonthBranch(monthBranch).find((item) => item.element === dayElement)?.status ?? '—') as StrengthStatus;
    const branches = input.fourPillars.map((pillar) => pillar.slice(1, 2));
    const hiddenStems = getHiddenStems(input);
    const dayRoot = branches.some((branch) => DIZHI_WUXING[branch] === dayElement)
        || hiddenStems.flat().some((stem) => TIANGAN_WUXING[stem] === dayElement);
    const supportRoot = branches.some((branch) => DIZHI_WUXING[branch] === supportElement)
        || hiddenStems.flat().some((stem) => TIANGAN_WUXING[stem] === supportElement);
    return { status, dayRoot, supportRoot };
}

interface StrengthContext {
    dayElement: WuXing;
    seasonSupportsDayMaster: boolean;
    branches: string[];
    monthBranch: string;
    dayMasterRootLevel: number;
    branchStems: string[][];
    combinations: Map<number, { element: WuXing; share: number }>;
    chongRemaining: number[]; // 各支受冲后剩余力量：紧贴受冲 0，隔位受冲 0.5，未受冲 1
    visibleStems: string[]; // 年、月、时干，日干是日主自身
    visibleCountsAsSameParty: boolean[];
}

type BranchFacts = Pick<StrengthContext, 'branchStems' | 'combinations' | 'chongRemaining'>;

function isFullyCombined(facts: BranchFacts, index: number): boolean {
    return facts.combinations.get(index)?.share === 1;
}

function isChongBroken(facts: BranchFacts, index: number): boolean {
    return facts.chongRemaining[index] < 1;
}

// 三会、三合齐全则整支化为局神五行；相邻半合（须带子午卯酉）只把非中神那一支化一半
function resolveBranchCombinations(branches: string[]): Map<number, { element: WuXing; share: number }> {
    const combined = new Map<number, { element: WuXing; share: number }>();
    [ZHI_SAN_HUI, ZHI_SAN_HE].forEach((table) => {
        Object.entries(table).forEach(([members, element]) => {
            if (![...members].every((branch) => branches.includes(branch))) {
                return;
            }
            // 一局只合一套：重复的支（如申子辰见两辰）只取离中神最近的一个，多出的仍按原五行论
            const centerIndex = branches.indexOf(members[1]);
            [...members].forEach((member) => {
                const nearestIndex = branches.reduce((best, branch, index) => (
                    branch === member && (best < 0 || Math.abs(index - centerIndex) < Math.abs(best - centerIndex)) ? index : best
                ), -1);
                combined.set(nearestIndex, { element, share: 1 });
            });
        });
    });
    for (let index = 0; index < branches.length - 1; index += 1) {
        const pair = `${branches[index]}${branches[index + 1]}`;
        const element = ZHI_BAN_HE[pair] ?? ZHI_BAN_HE[[...pair].reverse().join('')];
        if (!element) {
            continue;
        }
        [index, index + 1].forEach((member) => {
            if (!ZHONG_SHEN_BRANCHES.has(branches[member]) && !combined.has(member)) {
                combined.set(member, { element, share: 0.5 });
            }
        });
    }
    return combined;
}

// "旺者冲衰衰者拔"：六冲中本气被克的一方受损，土土朋冲不论，已成全合的支不受冲；
// 紧贴相冲"运根拔尽"，隔位相冲减半（《滴天髓·假从》任氏注）
function resolveChongRemaining(branches: string[], combinations: StrengthContext['combinations']): number[] {
    return branches.map((branch, index) => {
        if (combinations.get(index)?.share === 1) {
            return 1;
        }
        let remaining = 1;
        branches.forEach((other, otherIndex) => {
            const isChong = ZHI_CHONG.some((pair) => pair === `${branch}${other}` || pair === `${other}${branch}`);
            if (otherIndex === index || !isChong || CONTROLS[DIZHI_WUXING[other]] !== DIZHI_WUXING[branch]) {
                return;
            }
            const distanceRemaining = Math.abs(otherIndex - index) === 1 ? ADJACENT_CHONG_REMAINING : DISTANT_CHONG_REMAINING;
            remaining = Math.min(remaining, distanceRemaining);
        });
        return remaining;
    });
}

// 根气：本气或全合局神 3、中气 2、余气 1；受冲的支、全合化掉的原藏干不再作根
function getRootLevel(facts: BranchFacts, element: WuXing | undefined): number {
    let best = 0;
    facts.branchStems.forEach((stems, index) => {
        if (isChongBroken(facts, index)) {
            return;
        }
        if (isFullyCombined(facts, index)) {
            best = facts.combinations.get(index)?.element === element ? MAIN_QI_ROOT : best;
            return;
        }
        stems.forEach((stem, hiddenIndex) => {
            if (TIANGAN_WUXING[stem] === element) {
                best = Math.max(best, MAIN_QI_ROOT - Math.min(hiddenIndex, 2));
            }
        });
    });
    return best;
}

function buildStrengthContext(input: BaziAnalysisInput, dayElement: WuXing, seasonSupportsDayMaster: boolean): StrengthContext {
    const branches = input.fourPillars.map((pillar) => pillar.slice(1, 2));
    const combinations = resolveBranchCombinations(branches);
    const facts: BranchFacts = {
        branchStems: getHiddenStems(input),
        combinations,
        chongRemaining: resolveChongRemaining(branches, combinations),
    };
    const visibleStems = [0, 1, 3].map((index) => input.fourPillars[index].slice(0, 1));
    const printElement = getGeneratingParent(dayElement);
    // 官杀化印：有印透出、日主在地支中气以上有根时，官生印、印生身，透干官杀之力归同党；
    // 官杀自身须有根，虚浮无根之官杀生不动印，仍按克身论
    const dayMasterRootLevel = getRootLevel(facts, dayElement);
    const dayMasterRooted = dayMasterRootLevel >= MIDDLE_QI_ROOT;
    const officerFlowsToDayMaster = dayMasterRooted && visibleStems.some((stem) => TIANGAN_WUXING[stem] === printElement);
    const visibleCountsAsSameParty = visibleStems.map((stem) => {
        const element = TIANGAN_WUXING[stem];
        const isOfficer = element !== undefined && CONTROLS[element] === dayElement;
        const officerTransforms = officerFlowsToDayMaster && isOfficer && getRootLevel(facts, element) > 0;
        return isSamePartyElement(dayElement, element) || officerTransforms;
    });
    return {
        ...facts,
        dayElement,
        seasonSupportsDayMaster: seasonSupportsDayMaster && !isChongBroken(facts, 1),
        branches,
        monthBranch: branches[1],
        dayMasterRootLevel,
        visibleStems,
        visibleCountsAsSameParty,
    };
}

// 同党（印、比劫）在全盘力量中的占比；日主自身计入同党。同时按十神五类累计原始力量，供外格命名与用神取舍
function measureStrength(context: StrengthContext): { ratio: number; groupForces: Record<TenGodGroup, number> } {
    // 日主无根：日干自身同样是虚浮之气；印再旺也难受生（"水泛木浮……宜坐寅，能纳水气，不致浮泛""母多子病"），印的生扶只收一半
    const dayMasterRootless = context.dayMasterRootLevel === 0;
    let samePartyScore = STRENGTH_STEM_WEIGHT * (dayMasterRootless ? ROOTLESS_STEM_FACTOR : 1);
    let totalScore = samePartyScore;
    const groupForces: Record<TenGodGroup, number> = { 比劫: samePartyScore, 印: 0, 食伤: 0, 财: 0, 官杀: 0 };
    const addScore = (score: number, element: WuXing | undefined, sameParty = isSamePartyElement(context.dayElement, element)) => {
        const isPrint = element !== undefined && GENERATES[element] === context.dayElement;
        const receivedScore = dayMasterRootless && isPrint ? score * ROOTLESS_PRINT_RECEIVED_FACTOR : score;
        totalScore += receivedScore;
        if (element) {
            groupForces[getTenGodGroup(context.dayElement, element)] += receivedScore;
        }
        if (sameParty) {
            samePartyScore += receivedScore;
        }
    };
    // 《滴天髓》：通根如家室之可托；地支找不到根的透干是虚浮之气，力量减半
    context.visibleStems.forEach((stem, index) => {
        const positionFactor = VISIBLE_STEM_POSITION_FACTORS[index];
        const rootFactor = getRootLevel(context, TIANGAN_WUXING[stem]) > 0 ? 1 : ROOTLESS_STEM_FACTOR;
        addScore(STRENGTH_STEM_WEIGHT * positionFactor * rootFactor, TIANGAN_WUXING[stem], context.visibleCountsAsSameParty[index]);
    });
    context.branchStems.forEach((stems, pillarIndex) => {
        const ratios = HIDDEN_STEM_RATIOS[stems.length] ?? [];
        const monthFactor = pillarIndex === 1 ? MONTH_BRANCH_FACTOR : 1;
        const branchWeight = STRENGTH_BRANCH_WEIGHT * monthFactor * BRANCH_POSITION_FACTORS[pillarIndex] * context.chongRemaining[pillarIndex];
        const combination = context.combinations.get(pillarIndex);
        const combinedShare = combination?.share ?? 0;
        if (combination) {
            addScore(branchWeight * combinedShare, combination.element);
        }
        // 季月土旺用事，月中藏的是墓库余气（"根之轻者"），月令力量整体归土；
        // 寅申巳亥、子午卯酉月照藏干分，保留长生（"根之重者"，如巳中庚金）
        if (pillarIndex === 1 && ZAQI_BRANCHES.has(context.monthBranch)) {
            addScore(branchWeight * (1 - combinedShare), TIANGAN_WUXING[stems[0] ?? '']);
            return;
        }
        stems.forEach((stem, hiddenIndex) => {
            addScore(branchWeight * (1 - combinedShare) * (ratios[hiddenIndex] ?? 0), TIANGAN_WUXING[stem]);
        });
    });
    // 得令（日主五行在月令旺、相且月支未受冲）同党加成；失令不额外扣分：月令权重已体现，且《滴天髓》忌"不问有根无根便谓之弱"
    if (context.seasonSupportsDayMaster) {
        totalScore += samePartyScore * (SEASON_SUPPORT_BONUS - 1);
        samePartyScore *= SEASON_SUPPORT_BONUS;
    }
    return { ratio: samePartyScore / totalScore, groupForces };
}

function resolveStrengthGrade(context: StrengthContext, samePartyRatio: number): StrengthGrade {
    const { branchStems, visibleStems } = context;
    const isSameParty = (stem: string) => isSamePartyElement(context.dayElement, TIANGAN_WUXING[stem]);
    const monthMainIsSameParty = isSameParty(branchStems[1]?.[0] ?? '') && !isChongBroken(context, 1);

    // 从强：月令是印比且未受冲，各支本气皆印比或同党过八成；透干异党（化印的官杀不算）看它在地支本气、中气里有没有根
    const allMainQiSameParty = branchStems.every((stems) => isSameParty(stems[0] ?? ''));
    if (monthMainIsSameParty
        && samePartyRatio >= FOLLOW_STRONG_MIN_RATIO
        && (allMainQiSameParty || samePartyRatio >= FOLLOW_STRONG_DOMINANT_RATIO)) {
        const otherPartyVisible = visibleStems.filter((_, index) => !context.visibleCountsAsSameParty[index]);
        if (otherPartyVisible.length === 0) {
            return '从强';
        }
        const otherPartyRooted = otherPartyVisible.some((stem) => branchStems.some(
            (stems) => stems.slice(0, 2).some((hidden) => TIANGAN_WUXING[hidden] === TIANGAN_WUXING[stem]),
        ));
        if (!otherPartyRooted) {
            return '假从强';
        }
    }

    // 从弱：合局、冲后地支再无印比本气根，同党不过三成；中气、余气微根不挡从（《滴天髓·从象》"蟠根在未，余气在辰……其势必从"）
    const mainQiElement = (index: number) => (isFullyCombined(context, index)
        ? context.combinations.get(index)?.element
        : TIANGAN_WUXING[branchStems[index]?.[0] ?? '']);
    const hasMainQiSupport = branchStems.some((_, index) => !isChongBroken(context, index)
        && isSamePartyElement(context.dayElement, mainQiElement(index)));
    // 印比透干（不论有根无根）明有扶身之神，不论从；此处严于任铁樵（《从象》有虚透仍真从之例），以本项目命理师口径为准
    const hasVisibleSupport = visibleStems.some(isSameParty);
    if (!hasMainQiSupport && !hasVisibleSupport && samePartyRatio <= FOLLOW_WEAK_MAX_RATIO) {
        // 假从："中有比劫暗生，从之不真"——地支中气、余气暗藏印比，或本气扶助被冲、被合化掉
        const hasHiddenSupport = branchStems.some((stems, index) => !isFullyCombined(context, index) && stems.some(isSameParty));
        const hasBrokenSupport = branchStems.some((stems, index) => isSameParty(stems[0] ?? '')
            && isFullyCombined(context, index) && !isSamePartyElement(context.dayElement, mainQiElement(index)));
        return hasHiddenSupport || hasBrokenSupport ? '假从弱' : '从弱';
    }

    const grade = NORMAL_STRENGTH_GRADES.find((item) => samePartyRatio >= item.minRatio);
    return grade?.grade ?? '身弱';
}

const PILLAR_NAMES = ['年', '月', '日', '时'];
const ROOT_NAMES: Record<number, string> = { 3: '本气根', 2: '中气根', 1: '余气根' };

interface ShufangStrength {
    text: string;
    grade: StrengthGrade;
    ratio: number;
    groupForces: Record<TenGodGroup, number>;
    basis: string[];
    context: StrengthContext;
}

// 旺衰依据：把力量计算里实际起作用的令、地、生、助与冲合逐条列出
function buildStrengthBasis(context: StrengthContext, dayStem: string, season: string, ratio: number, grade: StrengthGrade): string[] {
    const basis = [`${season}（月令${context.monthBranch}）`];
    const roots = context.branchStems.flatMap((stems, index) => {
        if (isChongBroken(context, index) || isFullyCombined(context, index)) {
            return [];
        }
        const level = stems.reduce((best, stem, hiddenIndex) => (TIANGAN_WUXING[stem] === context.dayElement ? Math.max(best, MAIN_QI_ROOT - Math.min(hiddenIndex, 2)) : best), 0);
        return level > 0 ? [`${PILLAR_NAMES[index]}支${context.branches[index]}${ROOT_NAMES[level]}`] : [];
    });
    basis.push(roots.length > 0 ? `得地：${roots.join('、')}` : '日主无根：日干虚浮减半，印的生扶只收一半');
    context.visibleStems.forEach((stem, index) => {
        const element = TIANGAN_WUXING[stem];
        const position = ['年', '月', '时'][index];
        const rooted = getRootLevel(context, element) > 0 ? '有根' : '无根虚浮';
        if (isSamePartyElement(context.dayElement, element)) {
            basis.push(`${position}干${stem}${element}${getTenGod(dayStem, stem)}透出，${rooted}`);
        } else if (context.visibleCountsAsSameParty[index]) {
            basis.push(`${position}干${stem}${element}${getTenGod(dayStem, stem)}有根，经印生身（杀印相生）`);
        }
    });
    context.combinations.forEach(({ element, share }, index) => {
        basis.push(`${PILLAR_NAMES[index]}支${context.branches[index]}${share === 1 ? '入' : '半合'}${element}局`);
    });
    context.chongRemaining.forEach((remaining, index) => {
        if (remaining < 1) {
            basis.push(`${PILLAR_NAMES[index]}支${context.branches[index]}受冲，${remaining === 0 ? '紧贴拔根' : '隔位减半'}`);
        }
    });
    basis.push(`同党占比${Math.round(ratio * 100)}%，判${grade}`);
    return basis;
}

function analyzeShufangStrength(input: BaziAnalysisInput, facts: ReturnType<typeof getStrengthFacts>): ShufangStrength | null {
    const season = SUPPORTIVE_STATUSES.has(facts.status) ? '得令' : facts.status === '—' ? '月令不明' : '失令';
    const dayElement = TIANGAN_WUXING[getDayMasterStem(input)];
    if (!dayElement) {
        return null;
    }
    const context = buildStrengthContext(input, dayElement, SUPPORTIVE_STATUSES.has(facts.status));
    const { ratio, groupForces } = measureStrength(context);
    const grade = resolveStrengthGrade(context, ratio);
    return {
        text: `${grade}（同党${Math.round(ratio * 100)}%·${season}）`,
        grade,
        ratio,
        groupForces,
        basis: buildStrengthBasis(context, getDayMasterStem(input), season, ratio, grade),
        context,
    };
}

function resolveMonthCommander(input: BaziAnalysisInput): string {
    const dutyStem = input.baseInfo.renYuanDutyDetail.stem.trim();
    if (dutyStem) {
        const firstValidStem = [...dutyStem].find((stem) => Boolean(TIANGAN_WUXING[stem]));
        if (firstValidStem) {
            return firstValidStem;
        }
    }
    return input.cangGan[1]?.items[0]?.gan ?? '';
}

function findRevealedStem(dayStem: string, hiddenStems: string[], visibleStems: string[]): string | undefined {
    const candidates = hiddenStems.filter((stem) => !PEER_TEN_GODS.has(getTenGod(dayStem, stem)));
    // 同字透出优先；没有同字再看同五行（如丑藏癸、干透壬），比劫不作格
    for (const hiddenStem of candidates) {
        if (visibleStems.includes(hiddenStem)) {
            return hiddenStem;
        }
    }
    for (const hiddenStem of candidates) {
        const sameElementStem = visibleStems.find((stem) => TIANGAN_WUXING[stem] === TIANGAN_WUXING[hiddenStem]);
        if (sameElementStem) {
            return sameElementStem;
        }
    }
    return undefined;
}

// 《子平真诠》取格：专求月令，本气为主，不透本气则取透出的中气、余气
function formatShufangStructure(input: BaziAnalysisInput): string {
    const dayStem = getDayMasterStem(input);
    const monthBranch = getMonthBranch(input);
    const monthHiddenStems = input.cangGan[1]?.items.map((item) => item.gan) ?? []; // 本气、中气、余气顺序
    const mainTenGod = monthHiddenStems[0] ? getTenGod(dayStem, monthHiddenStems[0]) : '';
    if (!STRUCTURE_TEN_GODS.has(mainTenGod)) {
        return `月令${monthBranch}格`;
    }

    const luRenStructure = LU_BRANCH[dayStem] === monthBranch
        ? '建禄格'
        : YANG_REN_BRANCH[dayStem] === monthBranch ? '阳刃格' : '';
    // 月令本气就是日主禄刃：格名不变，财官煞食另取为用
    if (luRenStructure && PEER_TEN_GODS.has(mainTenGod)) {
        return luRenStructure;
    }

    const visibleStems = [0, 1, 3].map((index) => input.fourPillars[index].slice(0, 1)); // 日干是日主自身，不算透
    const revealedStem = findRevealedStem(dayStem, monthHiddenStems, visibleStems);
    const zaQiPrefix = ZAQI_BRANCHES.has(monthBranch) ? '杂气' : '';
    if (revealedStem) {
        return `${zaQiPrefix}${getTenGod(dayStem, revealedStem)}格`;
    }
    // 戊己生巳午：火不透则仍论禄刃（"戊日午月，勿作刃看；岁时火多，却为印绶"）
    if (luRenStructure) {
        return luRenStructure;
    }
    return PEER_TEN_GODS.has(mainTenGod) ? '月劫格' : `${zaQiPrefix}${mainTenGod}格`;
}

// 《子平真诠·论用神变化》"丁生亥月，本为正官，支全卯未，则化为印"：月令入三合、三会全局而化成他气，
// 兼取局神之格；局神十神按中神（子午卯酉）本气定，比劫局不作格
function formatCombinedMonthStructure(input: BaziAnalysisInput): string {
    const branches = input.fourPillars.map((pillar) => pillar.slice(1, 2));
    const monthCombination = resolveBranchCombinations(branches).get(1);
    if (!monthCombination || monthCombination.share !== 1 || monthCombination.element === DIZHI_WUXING[branches[1]]) {
        return '';
    }
    const tenGod = getTenGod(getDayMasterStem(input), COMBINATION_CENTER_STEMS[monthCombination.element] ?? '');
    return tenGod && !PEER_TEN_GODS.has(tenGod) ? `${tenGod}格` : '';
}

// 《渊海子平·外十八格》五行俱足格："取年月日时胎，带金木水火土全者是也"，例盘按纳音论
function isFiveElementsComplete(input: BaziAnalysisInput): boolean {
    const month = SixtyCycle.fromName(input.fourPillars[1]);
    const taiYuan = `${month.getHeavenStem().next(1).getName()}${month.getEarthBranch().next(3).getName()}`; // 胎元：月干进一、月支进三
    const elements = [...input.fourPillars, taiYuan].map((ganZhi) => SixtyCycle.fromName(ganZhi).getSound().getName().slice(-1));
    return new Set(elements).size === 5;
}

function getRelationFacts(input: BaziAnalysisInput) {
    const tianGan = input.fourPillars.map((pillar) => pillar.slice(0, 1));
    const diZhi = input.fourPillars.map((pillar) => pillar.slice(1, 2));
    return evaluateBaziRelationInteractions(tianGan, diZhi, {
        monthBranch: getMonthBranch(input),
        visibleStems: tianGan,
        hiddenStemsByPillar: getHiddenStems(input),
        policy: 'ziping_strict_v1',
    });
}

function isUsableRelationState(state: BaziRelationState): boolean {
    return state !== 'constrained';
}

function formatMangpaiStrength(input: BaziAnalysisInput, relations: ReturnType<typeof getRelationFacts>): string {
    const facts = getStrengthFacts(input);
    const actionCount = relations.filter((item) => ACTION_RELATIONS.has(item.relationType) && isUsableRelationState(item.state)).length;
    const root = facts.dayRoot || facts.supportRoot ? '身有根' : '身无根';
    const doing = actionCount >= 2 ? '做功强' : actionCount === 1 ? '做功有象' : '做功弱';
    return `${root}·${doing}`;
}

function formatMangpaiStructure(input: BaziAnalysisInput, relations: ReturnType<typeof getRelationFacts>): string {
    const actionCount = relations.filter((item) => ACTION_RELATIONS.has(item.relationType) && isUsableRelationState(item.state)).length;
    const combinationCount = relations.filter((item) => COMBINATION_RELATIONS.has(item.relationType) && isUsableRelationState(item.state)).length;
    if (actionCount > 0) {
        return '制化做功';
    }
    if (combinationCount > 0) {
        return '合化做功';
    }
    const commander = resolveMonthCommander(input);
    const tenGod = getTenGod(getDayMasterStem(input), commander);
    return tenGod && STRUCTURE_TEN_GODS.has(tenGod) ? `${tenGod}主事` : '宫位做功待定';
}

function mergeSchoolReferences(left: string, right: string): string {
    return left === right ? left : `书：${left}\n盲：${right}`;
}

const TIAO_HOU_URGENT_MONTHS = new Set(['亥', '子', '丑', '巳', '午', '未']);

function isMonthClashed(branches: string[]): boolean {
    return branches.some((other, index) => index !== 1
        && ZHI_CHONG.some((pair) => pair === `${branches[1]}${other}` || pair === `${other}${branches[1]}`));
}

function buildShufangDetail(input: BaziAnalysisInput, mainStructure: string, combinedStructure: string, strength: ShufangStrength): { detail: BaziShufangDetail; decisiveOuterName?: string } {
    const { context } = strength;
    const stems = input.fourPillars.map((pillar) => pillar.slice(0, 1));
    const outer: BaziOuterPattern[] = [
        ...detectOuterPatterns({ stems, branches: context.branches, dayMasterRootLevel: context.dayMasterRootLevel, strengthGrade: strength.grade, groupForces: strength.groupForces }),
        ...(isFiveElementsComplete(input) ? [{ name: '五行俱足格', source: '《渊海子平·格局》外十八格' }] : []),
    ];
    const decisive = resolveDecisiveOuterPattern(outer, strength.grade);
    // 从强、从旺不改月令取格（命理师口径：壬戌 辛亥 甲辰 乙亥 仍论偏印格），只影响用神
    const outerDecidesPattern = Boolean(decisive) && !/从(旺|强)格$/.test(decisive!.name);
    const verdict = evaluatePatternQuality({
        mainPattern: mainStructure,
        stems,
        dayElement: context.dayElement,
        monthBranch: context.monthBranch,
        strengthGrade: strength.grade,
        groupForces: strength.groupForces,
        monthClashed: isMonthClashed(context.branches),
        rootLevelOf: (element) => getRootLevel(context, element),
        stemElement: (stem) => TIANGAN_WUXING[stem],
    }, outerDecidesPattern);
    const usefulGods = resolveUsefulGods({
        dayElement: context.dayElement,
        mainPattern: mainStructure,
        strengthGrade: strength.grade,
        groupForces: strength.groupForces,
        decisiveOuter: decisive,
        verdict,
    });
    const tiaoHou = resolveTiaoHou(getDayMasterStem(input), context.monthBranch);
    return {
        decisiveOuterName: outerDecidesPattern ? decisive!.name : undefined,
        detail: {
            mainPattern: { name: mainStructure, ...verdict },
            combinedPattern: combinedStructure,
            outerPatterns: outer,
            strengthGrade: strength.grade,
            samePartyPercent: Math.round(strength.ratio * 100),
            strengthBasis: strength.basis,
            usefulGods,
            // 《子平真诠·论用神配气候得失》"论命惟以月令用神为主，然亦须配气候而互参之"
            tiaoHou: tiaoHou ? { ...tiaoHou, urgent: TIAO_HOU_URGENT_MONTHS.has(context.monthBranch) } : null,
        },
    };
}

function buildEmptyShufangDetail(mainStructure: string): { detail: BaziShufangDetail; decisiveOuterName?: string } {
    return {
        detail: {
            mainPattern: { name: mainStructure, state: '未成格', reason: '日主不明', xiangShen: [] },
            combinedPattern: '',
            outerPatterns: [],
            strengthGrade: '',
            samePartyPercent: 0,
            strengthBasis: [],
            usefulGods: { method: '扶抑', useful: '', favorable: [], unfavorable: [], reason: '日主不明' },
            tiaoHou: null,
        },
    };
}

export function buildBaziAnalysisProfile(input: BaziAnalysisInput): BaziAnalysisProfile {
    const dayMasterStem = getDayMasterStem(input);
    const dayMasterElement = TIANGAN_WUXING[dayMasterStem] ?? '';
    const dayMasterPolarity = getStemPolarity(dayMasterStem);
    const dayMasterProperty = `${dayMasterStem}${dayMasterElement}`;
    const yinYangReference = `${dayMasterPolarity}日主 · ${input.subject.genderLabel}命`;
    const strengthFacts = getStrengthFacts(input);
    const relations = getRelationFacts(input);
    const mainStructure = formatShufangStructure(input);
    const combinedStructure = formatCombinedMonthStructure(input);
    const strength = analyzeShufangStrength(input, strengthFacts);
    const { detail, decisiveOuterName } = strength ? buildShufangDetail(input, mainStructure, combinedStructure, strength) : buildEmptyShufangDetail(mainStructure);
    // 显示用格局：主格、会局兼格、改变取用的外格（从弱、化气、专旺）、五行俱足；其余古法外格只在详情里列出
    const shownOuter = detail.outerPatterns
        .filter((pattern) => pattern.name === '五行俱足格' || pattern.name === decisiveOuterName)
        .map((pattern) => pattern.name);
    const shufang = {
        strength: strength?.text ?? '月令不明',
        structure: [mainStructure, combinedStructure, ...shownOuter].filter(Boolean).join('、'),
    };
    const mangpai = {
        strength: formatMangpaiStrength(input, relations),
        structure: formatMangpaiStructure(input, relations),
    };

    return {
        version: BAZI_ANALYSIS_PROFILE_VERSION,
        dayMasterStem,
        dayMasterElement,
        dayMasterPolarity,
        dayMasterProperty,
        yinYangReference,
        shufang,
        shufangDetail: detail,
        mangpai,
        summary: {
            dayMasterProperty,
            yinYangReference,
            strengthReference: mergeSchoolReferences(shufang.strength, mangpai.strength),
            structureReference: mergeSchoolReferences(shufang.structure, mangpai.structure),
        },
    };
}

export function isBaziAnalysisProfile(value: unknown): value is BaziAnalysisProfile {
    if (!value || typeof value !== 'object') {
        return false;
    }
    const candidate = value as Partial<BaziAnalysisProfile>;
    const detail = candidate.shufangDetail;
    const strings = (list: unknown): list is string[] => Array.isArray(list) && list.every((item) => typeof item === 'string');
    const isSummary = (item: unknown): item is { strength: string; structure: string } => (
        Boolean(item)
        && typeof item === 'object'
        && typeof (item as { strength?: unknown }).strength === 'string'
        && typeof (item as { structure?: unknown }).structure === 'string'
    );
    return candidate.version === BAZI_ANALYSIS_PROFILE_VERSION
        && typeof candidate.dayMasterStem === 'string'
        && typeof candidate.dayMasterElement === 'string'
        && (candidate.dayMasterPolarity === '阴' || candidate.dayMasterPolarity === '阳')
        && typeof candidate.dayMasterProperty === 'string'
        && typeof candidate.yinYangReference === 'string'
        && isSummary(candidate.shufang)
        && typeof detail?.mainPattern?.name === 'string'
        && typeof detail.mainPattern.state === 'string'
        && typeof detail.mainPattern.reason === 'string'
        && strings(detail.mainPattern.xiangShen)
        && typeof detail.combinedPattern === 'string'
        && typeof detail.strengthGrade === 'string'
        && Number.isFinite(detail.samePartyPercent) && detail.samePartyPercent >= 0 && detail.samePartyPercent <= 100
        && strings(detail.strengthBasis)
        && Array.isArray(detail.outerPatterns)
        && detail.outerPatterns.every((item) => typeof item?.name === 'string' && typeof item.source === 'string')
        && typeof detail.usefulGods?.useful === 'string'
        && typeof detail.usefulGods.method === 'string'
        && typeof detail.usefulGods.reason === 'string'
        && strings(detail.usefulGods.favorable) && strings(detail.usefulGods.unfavorable)
        && (detail.tiaoHou === null || (strings(detail.tiaoHou?.stems) && typeof detail.tiaoHou.source === 'string' && typeof detail.tiaoHou.urgent === 'boolean'))
        && isSummary(candidate.mangpai)
        && Boolean(candidate.summary)
        && typeof candidate.summary?.dayMasterProperty === 'string'
        && typeof candidate.summary?.yinYangReference === 'string'
        && typeof candidate.summary?.strengthReference === 'string'
        && typeof candidate.summary?.structureReference === 'string';
}
