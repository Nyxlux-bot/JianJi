import type { GlossaryCategory, GlossaryClassicBookLink, GlossaryClassicCitation, GlossaryDetailBlock, GlossaryEntry } from './types';
import { ZW, ZW_ANMING, ZW_GOULV, ZW_GUSUI, ZW_TAIWEI, ZW_TANXING, ZW_WENDA } from './ziwei-stars';

/**
 * 紫微杂曜（iztro 的 adjectiveStars 共 38 颗）与长生、博士、岁前、将前四套十二神。
 * 起法表照 iztro 排盘生成，check-glossary 逐格回算；《全书·安身命例》有安星诀的照录原文，
 * 排法与 iztro 不同处在「说明」里写明。《全书》未论及的星只写精评与起法，不挂引文。
 */

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

type Basis = '年支' | '年干' | '月' | '时';
const KEYS: Record<Basis, string[]> = {
    年支: [...BRANCHES].map((z) => `${z}年`),
    年干: [...STEMS].map((g) => `${g}年`),
    月: MONTHS,
    时: [...BRANCHES].map((z) => `${z}时`),
};
const BASIS_LABEL: Record<Basis, string> = { 年支: '生年地支', 年干: '生年天干', 月: '农历生月', 时: '生时' };

/** places 为按子（甲、正月、子时）起排的落宫地支 */
const table = (basis: Basis, places: string): GlossaryDetailBlock => ({
    heading: `起法 · 按${BASIS_LABEL[basis]}`,
    items: KEYS[basis].map((key, i) => ({ label: key, content: `在${places[i]}宫。` })),
});

const anxing = (original: string, translation?: string, link: GlossaryClassicBookLink = ZW_ANMING): GlossaryClassicCitation => ({
    source: `《紫微斗数全书·${link.chapterTitle}》`,
    original,
    ...(translation ? { translation } : {}),
    bookLink: link,
});

const linksOf = (citations: GlossaryClassicCitation[]) => citations
    .map((c) => c.bookLink!)
    .filter((link, i, all) => all.findIndex((item) => item.chapterId === link.chapterId) === i);

/**
 * 中州派（王亭之《中州派紫微斗数初级讲义》「诸星阴阳五行喜忌一览」）的阴阳五行、庙陷与喜忌，按本应用的话转述。
 * 讲义尚在版权期内，只取星性要点，不录原文、不进书阁。
 */
const ZZ: Record<string, Array<[string, string]>> = {
    'ziwei-adjective:天伤': [['五行', '阳水。'], ['主', '虚耗。'], ['轻重', '落丑、酉、戌祸轻；落子、卯、辰、午、未祸重。']],
    'ziwei-adjective:天使': [['五行', '阴水。'], ['主', '灾祸。'], ['轻重', '落子、午、未祸轻；落丑、卯、辰、酉、戌祸重。']],
    'ziwei-adjective:天刑': [['五行', '阳火。'], ['主', '孤克、刑罚；吉则为自律。'], ['喜忌', '喜昌曲，喜居寅午戌、申子辰；忌丑未。']],
    'ziwei-adjective:天姚': [['五行', '阴水。'], ['主', '风流；凶则为色祸。'], ['喜忌', '喜居寅午戌、申子辰，最喜卯酉戌亥；忌丑未。']],
    'ziwei-adjective:天哭': [['五行', '阳金。'], ['主', '刑克、受伤。'], ['庙', '丑、卯、申。']],
    'ziwei-adjective:天虚': [['五行', '阴土。'], ['主', '空虚、忧虑。'], ['庙', '丑、卯、申。']],
    'ziwei-adjective:红鸾': [['五行', '阴水。'], ['主', '婚姻；会凶星则主桃花。'], ['庙', '丑、寅、卯、辰、戌、亥。']],
    'ziwei-adjective:天喜': [['五行', '阳水。'], ['主', '喜庆；会凶星则主桃花。'], ['庙', '丑、寅、卯、辰、戌、亥。']],
    'ziwei-adjective:三台': [['五行', '阳土。'], ['主', '贵，作主星的随从。']],
    'ziwei-adjective:八座': [['五行', '阴土。'], ['主', '贵，作主星的随从。']],
    'ziwei-adjective:龙池': [['五行', '阳水。'], ['主', '科甲，兼主才艺。']],
    'ziwei-adjective:凤阁': [['五行', '阳土。'], ['主', '科名，兼主才艺。']],
    'ziwei-adjective:天才': [['五行', '阴木。'], ['主', '才华。']],
    'ziwei-adjective:天寿': [['五行', '阴土。'], ['主', '寿。'], ['庙', '酉、戌、亥。']],
    'ziwei-adjective:恩光': [['五行', '阳火。'], ['主', '受殊荣，也主为人服务。'], ['庙陷', '庙丑、辰、午、戌；陷酉。']],
    'ziwei-adjective:天贵': [['五行', '阳土。'], ['主', '官爵，也主为人服务。'], ['庙陷', '庙寅、辰；陷酉。']],
    'ziwei-adjective:天官': [['五行', '阳土。'], ['主', '显达。'], ['庙', '午、未。']],
    'ziwei-adjective:天福': [['五行', '阳土。'], ['主', '福寿。'], ['庙', '寅、申、巳、卯。']],
    'ziwei-adjective:台辅': [['五行', '阳土。'], ['主', '贵，为台阁之星；凶则只得虚名。'], ['陷', '酉、戌，余宫皆吉。']],
    'ziwei-adjective:封诰': [['五行', '阴土。'], ['主', '科名，为封章之星；凶则只得浮名。'], ['庙陷', '庙子、丑、寅、卯、午；陷申、亥。']],
    'ziwei-adjective:孤辰': [['五行', '阳火。'], ['主', '孤。'], ['忌', '入父母宫、福德宫；与寡宿同入命、夫妻、福德，又会武巨杀机破与四煞空劫，主迟婚，否则生离不和。']],
    'ziwei-adjective:寡宿': [['五行', '阴火。'], ['主', '寡。'], ['忌', '入夫妻宫、福德宫；与孤辰同论。']],
    'ziwei-adjective:蜚廉': [['五行', '阳火。'], ['主', '孤克、小人，兼有桃花。']],
    'ziwei-adjective:破碎': [['五行', '阴火。'], ['主', '财帛耗损，也主失意。']],
    'ziwei-adjective:解神': [['主', '化解。中州派把按月起的叫月解，与按年起的年解分开。'], ['喜', '与龙池、凤阁夹天府、天相。'], ['忌', '流年解神遇天马，夫妻宫、福德宫又不吉，主离婚。']],
    'ziwei-adjective:年解': [['主', '解凶。中州派称生年解神，与按月起的月解分开。']],
    'ziwei-adjective:天巫': [['主', '升迁，也主遗产。']],
    'ziwei-adjective:天月': [['主', '病。'], ['忌', '入疾厄宫；见煞主慢性病或流行病。']],
    'ziwei-adjective:阴煞': [['主', '小人。'], ['忌', '入命宫、福德宫。']],
    'ziwei-adjective:截路': [['主', '阻滞。中州派称截空，一星占两宫，分正副。'], ['喜忌', '忌入命宫、身宫，喜入疾厄宫。']],
    'ziwei-adjective:空亡': [['主', '阻滞。与截路合为截空，一星占两宫。'], ['喜忌', '忌入命宫、身宫，喜入疾厄宫。']],
    'ziwei-adjective:截空': [['主', '阻滞。一星占两宫，分正副。'], ['喜忌', '忌入命宫、身宫，喜入疾厄宫。']],
    'ziwei-adjective:大耗': [['主', '破耗；与咸池同度为桃花，主因色破财。']],
    'ziwei-adjective:旬空': [['主', '空散。']],
    'ziwei-adjective:华盖': [['主', '孤高、聪明才艺，也主神秘。']],
    'ziwei-adjective:咸池': [['主', '好色。'], ['喜', '天德与空曜可以化解。']],
    'ziwei-adjective:天德': [['主', '化凶，尤其能化桃花。']],
    'ziwei-adjective:月德': [['主', '化凶助吉，仁慈。']],

    'ziwei-changsheng:长生': [['主', '生发；最喜天机同度，主才智；不畏诸煞。']],
    'ziwei-changsheng:沐浴': [['主', '桃花；入夫妻宫反主和谐。'], ['忌', '居酉宫。']],
    'ziwei-changsheng:冠带': [['主', '喜庆，利官禄。'], ['喜', '居命宫、身宫。']],
    'ziwei-changsheng:临官': [['主', '喜庆，十二宫皆吉。']],
    'ziwei-changsheng:帝旺': [['主', '魄力与体质，十二宫皆吉。']],
    'ziwei-changsheng:衰': [['主', '颓废、冷退。']],
    'ziwei-changsheng:病': [['主', '病弱。']],
    'ziwei-changsheng:死': [['主', '无生气。'], ['忌', '入命宫及命宫前后一宫。']],
    'ziwei-changsheng:墓': [['主', '暗力。'], ['喜忌', '喜财帛、事业宫；不利化科、化权。']],
    'ziwei-changsheng:绝': [['主', '孤独。']],
    'ziwei-changsheng:胎': [['主', '增荣。'], ['忌', '空亡，不喜入旺运。']],
    'ziwei-changsheng:养': [['主', '培育，十二宫皆利。']],

    'ziwei-boshi:博士': [['主', '聪明；喜辅佐诸曜，可助科名。']],
    'ziwei-boshi:力士': [['主', '权势；喜化权同会。']],
    'ziwei-boshi:青龙': [['主', '喜事，辰年最吉。']],
    'ziwei-boshi:小耗': [['主', '耗财；见煞防遗失。']],
    'ziwei-boshi:将军': [['主', '威福；流日命宫逢之主得意。']],
    'ziwei-boshi:奏书': [['主', '文字喜庆；打官司逢之可胜。']],
    'ziwei-boshi:飞廉': [['主', '谗言、嫉忌。']],
    'ziwei-boshi:喜神': [['主', '喜庆，也主拖延。']],
    'ziwei-boshi:病符': [['主', '灾病，带是非。']],
    'ziwei-boshi:大耗': [['主', '破耗，难继祖业，也主失物；会桃花则为色灾。']],
    'ziwei-boshi:伏兵': [['主', '暗中损耗、拖延。']],
    'ziwei-boshi:官府': [['主', '兴讼。'], ['忌', '与七杀、白虎、丧门、吊客同会。']],

    'ziwei-jiangqian:将星': [['主', '武贵、得意；流日逢之神采飞扬。']],
    'ziwei-jiangqian:攀鞍': [['主', '利功名，可解凶。'], ['喜', '坐命宫、身宫。']],
    'ziwei-jiangqian:岁驿': [['主', '迁动；流年命宫、迁移宫又见天马，主奔忙。']],
    'ziwei-jiangqian:息神': [['主', '沉默。'], ['忌', '与煞星同度。']],
    'ziwei-jiangqian:华盖': [['主', '孤高、才艺；流日逢之主解厄。']],
    'ziwei-jiangqian:劫煞': [['主', '劫财。'], ['忌', '与武曲、七杀、火星、擎羊同度。']],
    'ziwei-jiangqian:灾煞': [['主', '财帛上有小人。']],
    'ziwei-jiangqian:天煞': [['主', '女命不利父亲、丈夫；也主远行或分离。']],
    'ziwei-jiangqian:指背': [['主', '诽谤。']],
    'ziwei-jiangqian:咸池': [['主', '桃花；会大耗主因色破财。']],
    'ziwei-jiangqian:月煞': [['主', '男命不利妻子、母亲；也主远行或分居。']],
    'ziwei-jiangqian:亡神': [['主', '耗财；流日逢之主失物。']],

    'ziwei-suiqian:岁建': [['主', '一年吉凶。'], ['喜忌', '喜六吉，忌与煞星同度。']],
    'ziwei-suiqian:晦气': [['主', '波折不顺。']],
    'ziwei-suiqian:丧门': [['主', '不幸。']],
    'ziwei-suiqian:贯索': [['主', '束缚。']],
    'ziwei-suiqian:官符': [['主', '诉讼。']],
    'ziwei-suiqian:小耗': [['主', '遗失。']],
    'ziwei-suiqian:大耗': [['主', '耗财。']],
    'ziwei-suiqian:龙德': [['主', '逢凶化吉。']],
    'ziwei-suiqian:白虎': [['主', '不吉。'], ['忌', '会丧门、吊客、官符。']],
    'ziwei-suiqian:天德': [['主', '化凶。']],
    'ziwei-suiqian:吊客': [['主', '吊丧或不顺利。']],
    'ziwei-suiqian:病符': [['主', '小灾病、小是非。']],
};

interface MinorOptions {
    rule?: [Basis, string];
    how?: string;
    note?: string;
    citations?: GlossaryClassicCitation[];
    aliases?: string[];
    focusHint?: string;
}

const make = (category: GlossaryCategory, categoryLabel: string, focus: string) => (
    name: string, subtitle: string, nature: GlossaryEntry['nature'], summary: string, opts: MinorOptions = {},
): GlossaryEntry => {
    const citations = opts.citations ?? [];
    const zz = ZZ[`${category}:${name}`];
    return {
        id: `${category}:${name}`,
        category,
        categoryLabel,
        title: name,
        subtitle,
        aliases: opts.aliases,
        nature,
        summary,
        focusHint: opts.focusHint ?? focus,
        blocks: [
            ...(zz ? [{ heading: '中州派说法', items: zz.map(([label, content]) => ({ label, content })) }] : []),
            ...(opts.rule ? [table(...opts.rule)] : []),
            ...(opts.how ? [{ heading: '起法', paragraphs: [opts.how] }] : []),
            ...(opts.note ? [{ heading: '说明', paragraphs: [opts.note] }] : []),
        ],
        citations,
        bookLinks: linksOf(citations),
    };
};

const adj = make('ziwei-adjective', '杂曜', '杂曜力量小，只作主星的点缀，要和同宫主星、辅煞合看');

const XIAN_KU = anxing('天哭天虚起午宫。午宫起子两分踪。哭逆巳兮虚顺未。数到生年便居中。', '天哭、天虚都从午宫起子年，天哭逆行（丑年到巳），天虚顺行（丑年到未），数到生年地支即是。');
const KU_XU_ASK = anxing('希夷先生答曰：哭虚为恶曜，临命最非常。加临父母内，破荡卖田庄。若教身命陷，穷独带刑伤。', '陈希夷答：天哭天虚是恶曜，临命最不寻常；落父母宫，破荡卖田；身命落陷，穷困孤独又带刑伤。', ZW_WENDA);
const LUAN_XI = anxing('卯上起子逆数之，数到当生太岁支，坐守此宫红鸾位，对宫天喜不差移，', '从卯宫起子年，逆数到生年地支，所到之宫是红鸾，它的对宫就是天喜。');
const LUAN_XI_AGE = anxing('年少婚姻喜事奇，老人必主丧其妻，三十年前为吉曜，五十年后不相宜。', '年少逢之婚姻喜事奇佳，老人逢之反主丧妻；三十岁前是吉曜，五十岁后就不相宜。');
const LONG_FENG = anxing('龙池子顺辰，凤阁子戌逆。', '龙池从辰宫起子年顺行，凤阁从戌宫起子年逆行，数到生年地支即是。');
const TAI_FENG = anxing('由午宫起子顺数至本生时安之。', '台辅从午宫起子时，顺数到生时安星。');
const FENG_GAO = anxing('由寅起宫子顺数至本生时安之。', '封诰从寅宫起子时，顺数到生时安星。');
const XING_YAO = anxing('天刑星从酉上起正月顺至本生月便安之。天姚星从丑上起正月顺至本生月即安之。', '天刑从酉宫起正月、天姚从丑宫起正月，顺数到生月安星。');
const TAI_ZUO = anxing('三台寻左辅将初一日加在左辅宫，顺数至本生日安之。八座寻右弼将初一加右弼宫逆数至本生日安之是也。', '三台从左辅所在宫起初一，顺数到生日；八座从右弼所在宫起初一，逆数到生日。');
const DE = anxing('天德星从酉上起子，顺数至流年太岁上是也。月德星从子上起子，顺数至流年太岁上是也。', '天德从酉宫起子年顺数，月德从子宫起子年顺数，数到所论之年的地支。');
const JIE = anxing('解神从戌上起子，逆数至当生年太岁上是也。', '解神从戌宫起子年，逆数到生年地支安星。');
const JIE_KONG = anxing('甲己申酉宫，乙庚午未宫，丙辛辰巳宫，丁壬寅卯宫，戊癸子丑宫。', '截路空亡按生年天干取：甲己年在申酉，乙庚年在午未，丙辛年在辰巳，丁壬年在寅卯，戊癸年在子丑。');
const XUN_KONG = anxing('甲子旬中空戌亥，甲寅旬中空子丑，甲辰旬中空寅卯，甲午旬中空辰巳，甲申旬中空午未，甲戌旬中空申酉。', '生年在甲子旬，空戌亥；甲寅旬空子丑，甲辰旬空寅卯，甲午旬空辰巳，甲申旬空午未，甲戌旬空申酉。');
const KONG_IMPORTANT = anxing('看身安命禄马不落空亡天空截空最紧，旬空次之。', '看身命与禄马，最要紧的是不落空亡、天空、截空，旬空次之。', ZW_TANXING);
const SHANG_SHI = anxing('命前六位是天伤，命后六位天使当。', '命宫往前数第六位是天伤，往后数第六位是天使。');
const SHANG_SHI_ASK = anxing('希夷先生答曰：天伤乃上天虚耗之神，天使乃上天传使之神。太岁二限逢之不问得地否？只要吉多为福其祸稍轻', '陈希夷答：天伤是上天的虚耗之神，天使是上天的传使之神。流年、大小限逢之，不论得地与否，只有吉星多时祸才轻些。', ZW_WENDA);

export const ZIWEI_ADJECTIVE_GLOSSARY: GlossaryEntry[] = [
    adj('红鸾', '婚喜之星 · 属水 · 按年支', 'auspicious',
        '红鸾主婚恋、喜庆、人缘与容貌，是桃花中的正缘之星。大限、流年遇之多应婚喜；年少为吉，老年反主刑克配偶。与天喜永在对宫。',
        { rule: ['年支', '卯寅丑子亥戌酉申未午巳辰'], citations: [LUAN_XI, LUAN_XI_AGE] }),
    adj('天喜', '喜庆之星 · 属水 · 按年支', 'auspicious',
        '天喜主喜庆、添丁、婚嫁与欢乐，与红鸾同论而偏重喜事、生育。永在红鸾的对宫。',
        { rule: ['年支', '酉申未午巳辰卯寅丑子亥戌'], citations: [LUAN_XI] }),
    adj('天姚', '风流之星 · 按生月', 'neutral',
        '天姚主风流、魅力、艺术与人缘，也主桃花是非。入庙旺有才艺、多人缘；会恶星则因色招祸。与天刑同按生月起。',
        { rule: ['月', '丑寅卯辰巳午未申酉戌亥子'], citations: [XING_YAO, anxing('希夷先生答曰：天姚守身命，心性阴毒，多疑恐、善颜色、风流多婢、主淫。入庙旺主富贵多奴，居亥有学识。', '陈希夷答：天姚守身命，心性阴沉多疑，善于察言观色，风流；入庙旺主富贵，居亥宫有学识。', ZW_WENDA)] }),
    adj('天刑', '刑法之星 · 按生月', 'neutral',
        '天刑主刑法、纪律、孤克与医药手术，性刚直。入庙可为武职、法律、医术之用，落陷多孤刑官非。',
        { rule: ['月', '酉戌亥子丑寅卯辰巳午未申'], citations: [XING_YAO, anxing('希夷先生答曰：天刑守命身，不为僧道定主孤刑，不夭则贫。父母兄弟不得全，二限逢之主出家，官事牢狱失财，入庙则吉。', '陈希夷答：天刑守身命，不作僧道就主孤刑，不夭则贫，父母兄弟难全；大小限逢之主出家或官司破财，入庙则吉。', ZW_WENDA)] }),
    adj('天哭', '忧伤之星 · 按年支', 'inauspicious',
        '天哭主悲伤、哭泣、忧愁与刑伤，临身命多烦恼。与天虚同起于午宫，分顺逆而行。',
        { rule: ['年支', '午巳辰卯寅丑子亥戌酉申未'], citations: [XIAN_KU, KU_XU_ASK] }),
    adj('天虚', '空虚之星 · 按年支', 'inauspicious',
        '天虚主空虚、不实、虚耗与忧思，事多虚名少实利。与天哭同起于午宫，分顺逆而行。',
        { rule: ['年支', '午未申酉戌亥子丑寅卯辰巳'], citations: [XIAN_KU, KU_XU_ASK] }),
    adj('龙池', '才艺之星 · 按年支', 'auspicious',
        '龙池主才艺、文学、科名，也应耳朵与听觉。与凤阁成对，同会更显文采。',
        { rule: ['年支', '辰巳午未申酉戌亥子丑寅卯'], citations: [LONG_FENG] }),
    adj('凤阁', '才艺之星 · 按年支', 'auspicious',
        '凤阁主才艺、仪容、科名与品味。与龙池成对，同会更显文采。',
        { rule: ['年支', '戌酉申未午巳辰卯寅丑子亥'], citations: [LONG_FENG] }),
    adj('台辅', '贵显之星 · 按生时', 'auspicious',
        '台辅主地位、名望与辅佐之力，与封诰成对，多作贵显的助力。',
        { rule: ['时', '午未申酉戌亥子丑寅卯辰巳'], citations: [TAI_FENG] }),
    adj('封诰', '封赠之星 · 按生时', 'auspicious',
        '封诰主封赠、荣誉、证书与名分，与台辅成对，多应受奖、得名。',
        { rule: ['时', '寅卯辰巳午未申酉戌亥子丑'], citations: [FENG_GAO] }),
    adj('三台', '地位之星 · 按左辅与生日', 'auspicious',
        '三台主地位、名望与排场，与八座成对；会魁钺吉星为「三台八座」，主显贵。',
        { how: '从左辅所在宫起初一，顺数到生日安星。', citations: [TAI_ZUO, anxing('如魁钺三台星会吉星。则三台八座矣。', '魁钺与三台会吉星，就成「三台八座」之格。', ZW_WENDA)] }),
    adj('八座', '地位之星 · 按右弼与生日', 'auspicious',
        '八座主地位、仪仗与出行排场，与三台成对；同会吉星主显贵。',
        { how: '从右弼所在宫起初一，逆数到生日安星。', citations: [TAI_ZUO] }),
    adj('恩光', '恩宠之星 · 按文昌与生日', 'auspicious',
        '恩光主恩宠、殊荣与长上提拔，多应受人赏识、得到特别的机会。与天贵成对。',
        { how: '从文昌所在宫起初一，顺数到生日，再退一宫安星。' }),
    adj('天贵', '尊贵之星 · 按文曲与生日', 'auspicious',
        '天贵主尊贵、贵人与名誉，多应得贵人相助。与恩光成对。',
        { how: '从文曲所在宫起初一，顺数到生日，再退一宫安星。' }),
    adj('天官', '贵显之星 · 按年干', 'auspicious',
        '天官主官职、贵显与名望，利功名升迁；与天福同按生年天干起。',
        { rule: ['年干', '未辰巳寅卯酉亥酉戌午'] }),
    adj('天福', '福禄之星 · 按年干', 'auspicious',
        '天福主福禄、享受与寿元，逢吉更增福分。',
        { rule: ['年干', '酉申子亥卯寅午巳午巳'] }),
    adj('天厨', '口福之星 · 按年干', 'auspicious',
        '天厨主口福、饮食与厨艺，利餐饮、美食相关之事。',
        { rule: ['年干', '巳午子巳午申寅午酉亥'] }),
    adj('天巫', '升迁之星 · 按生月', 'auspicious',
        '天巫主升迁、遗产与宗教玄学之缘，逢吉利于晋升、得到长辈所留。',
        { rule: ['月', '巳申寅亥巳申寅亥巳申寅亥'] }),
    adj('天月', '疾病之星 · 按生月', 'inauspicious',
        '天月主疾病、病痛与体弱，临命宫、疾厄宫要留意健康。',
        { rule: ['月', '戌巳辰寅未卯亥未寅午戌寅'] }),
    adj('阴煞', '阴私之星 · 按生月', 'inauspicious',
        '阴煞主小人暗害、阴私之扰与莫名的阻滞，宜防背后是非。',
        { rule: ['月', '寅子戌申午辰寅子戌申午辰'] }),
    adj('解神', '解厄之星 · 按生月', 'auspicious',
        '解神主解厄化灾，能减轻同宫凶星的危害，也主分离、解除。',
        { rule: ['月', '申申戌戌子子寅寅辰辰午午'], note: '这一颗按生月起，《全书》没有。《全书》所说的「解神」按生年地支从戌宫逆起，就是本应用的「年解」。' }),
    adj('年解', '解厄之星 · 按年支', 'auspicious',
        '年解主解厄化灾，与解神同义，按生年地支起；流年也另起一颗年解，看当年能否化解。',
        { rule: ['年支', '戌酉申未午巳辰卯寅丑子亥'], citations: [JIE], note: '《全书》称作「解神」，起法与这里相同。' }),
    adj('天德', '化吉之星 · 按年支', 'auspicious',
        '天德主逢凶化吉、德行与长上庇护，能减轻灾厄。',
        { rule: ['年支', '酉戌亥子丑寅卯辰巳午未申'], citations: [DE] }),
    adj('月德', '化吉之星 · 按年支', 'auspicious',
        '月德主化解灾厄、柔和与女性贵人，与天德同论而力稍轻。',
        { rule: ['年支', '巳午未申酉戌亥子丑寅卯辰'], citations: [DE], note: '《全书》写月德「从子上起子」；本应用照通行排法，从巳宫起子年顺行。' }),
    adj('孤辰', '孤独之星 · 按年支', 'inauspicious',
        '孤辰主孤独、性情孤僻、六亲缘薄，男命尤忌。与寡宿按生年三会方取。',
        { rule: ['年支', '寅寅巳巳巳申申申亥亥亥寅'] }),
    adj('寡宿', '孤寡之星 · 按年支', 'inauspicious',
        '寡宿主孤寡、冷清、缘分淡薄，女命尤忌。与孤辰按生年三会方取。',
        { rule: ['年支', '戌戌丑丑丑辰辰辰未未未戌'] }),
    adj('华盖', '孤高之星 · 按年支', 'neutral',
        '华盖主孤高、清高、宗教与艺术之缘，宜修行、学术、玄学；也主孤独。',
        { rule: ['年支', '辰丑戌未辰丑戌未辰丑戌未'] }),
    adj('咸池', '桃花之星 · 按年支', 'inauspicious',
        '咸池主桃花、情欲与酒色，人缘好而易惹感情纠葛。',
        { rule: ['年支', '酉午卯子酉午卯子酉午卯子'] }),
    adj('破碎', '破耗之星 · 按年支', 'inauspicious',
        '破碎主破耗、残缺与事不圆满，做事多有缺憾、半途而废。',
        { rule: ['年支', '巳丑酉巳丑酉巳丑酉巳丑酉'] }),
    adj('蜚廉', '是非之星 · 按年支', 'inauspicious',
        '蜚廉主口舌是非、小人与孤克，宜防流言中伤。按生年地支起，与博士十二神里的「飞廉」不是一颗。',
        { rule: ['年支', '申酉戌巳午未寅卯辰亥子丑'] }),
    adj('天空', '空亡之星 · 按年支', 'inauspicious',
        '天空主空想、虚幻与精神上的追求，事多落空，宜宗教哲学、创意。按生年地支前一位起。',
        { rule: ['年支', '丑寅卯辰巳午未申酉戌亥子'], note: '《全书》说的「天空」按生时起，是六煞里的地空；这一颗按生年起，是另一颗星。' }),
    adj('截路', '阻隔之星 · 按年干', 'inauspicious',
        '截路即截空的一半，主阻隔、中断、事到中途被截。《全书》合称截路空亡，按生年天干取两宫，其中阳支一宫为截路。',
        { rule: ['年干', '申午辰寅子申午辰寅子'], citations: [JIE_KONG, KONG_IMPORTANT] }),
    adj('空亡', '落空之星 · 按年干', 'inauspicious',
        '空亡即截空的另一半，主落空、虚耗、得而复失。与截路合称截路空亡，两宫中阴支一宫为空亡。',
        { rule: ['年干', '酉未巳卯丑酉未巳卯丑'], citations: [JIE_KONG, KONG_IMPORTANT] }),
    adj('截空', '中州派杂曜 · 按年干', 'inauspicious',
        '中州派把截路、空亡合成一颗截空，主阻滞、中断、事到中途被截。通行盘分排截路与空亡两颗。',
        {
            how: '截路、空亡两宫里，阳年取截路那一宫（阳支），阴年取空亡那一宫（阴支）：甲年在申，乙年在未，丙年在辰，丁年在卯，戊年在子，己年在酉，庚年在午，辛年在巳，壬年在寅，癸年在丑。',
            note: '中州派说截空一星占两宫、分正副，本应用盘上只标上面这一宫（正截空），另一宫为副，力量较轻。',
            citations: [JIE_KONG, KONG_IMPORTANT],
        }),
    adj('大耗', '中州派杂曜 · 按年支', 'inauspicious',
        '中州派另排的一颗大耗，主破耗、失财；与咸池同为桃花杂曜，两星同宫主因感情破财。通行盘不排这颗。',
        { how: '取生年地支的对宫，阳年顺移一宫、阴年逆移一宫：子年在未，丑年在午，寅年在酉，卯年在申，依此类推。博士、岁前十二神里的大耗是另外的起法。' }),
    adj('旬空', '旬中空亡 · 按年干支', 'inauspicious',
        '旬空主虚而不实、力量减半，吉星逢之减吉，凶星逢之减凶。按生年所在之旬取两个空支，本应用取其中与生年阴阳相同的一支。',
        { how: '生年在甲子旬空戌亥，甲戌旬空申酉，甲申旬空午未，甲午旬空辰巳，甲辰旬空寅卯，甲寅旬空子丑；阳年取阳支，阴年取阴支。', citations: [XUN_KONG, KONG_IMPORTANT] }),
    adj('天才', '才智之星 · 按命宫与年支', 'auspicious',
        '天才主聪明、才智与悟性，利学习、创作。',
        { how: '从命宫起子年，顺数到生年地支安星。' }),
    adj('天寿', '寿元之星 · 按身宫与年支', 'auspicious',
        '天寿主长寿、稳重与福泽绵长。',
        { how: '从身宫起子年，顺数到生年地支安星。' }),
    adj('天伤', '虚耗之神 · 夹迁移宫', 'inauspicious',
        '天伤是上天的虚耗之神，与天使分夹迁移宫，通行排法在仆役宫。本身不定吉凶，大小限、流年走到时，吉多则祸轻，逢凶星则多破耗。',
        { how: '通行排法安在仆役宫，即命宫前数第六位。中州派阳男阴女照此，阴男阳女与天使对调，天伤改安疾厄宫；设置选中州派时盘面按中州派排。', citations: [SHANG_SHI, SHANG_SHI_ASK] }),
    adj('天使', '传使之神 · 夹迁移宫', 'inauspicious',
        '天使是上天的传使之神，与天伤分夹迁移宫，通行排法在疾厄宫。大小限、流年走到时，吉多则祸轻，逢巨门、羊陀、火铃、化忌多主灾厄。',
        { how: '通行排法安在疾厄宫，即命宫后数第六位。中州派阳男阴女照此，阴男阳女与天伤对调，天使改安仆役宫；设置选中州派时盘面按中州派排。', citations: [SHANG_SHI, SHANG_SHI_ASK] }),
];

/* ---------------- 四套十二神 ---------------- */

const CHANGSHENG_RULE = anxing('火局命寅起长生。木局命亥起长生。水局命申起长生。金局命巳起长生。土局命申起长生。', '长生按五行局起：火局在寅，木局在亥，水局在申，金局在巳，土局在申。');
const CHANGSHENG_ORDER = anxing('安长生、沐浴、冠带、临官、帝旺、衰、病、死、墓、绝、胎、养 男命顺数、女命逆数。', '长生十二神依次为长生、沐浴、冠带、临官、帝旺、衰、病、死、墓、绝、胎、养，男命顺排、女命逆排。');
const CHANGSHENG_NOTE = '起点按五行局；本应用照通行排法，阳男阴女顺排、阴男阳女逆排，与《全书》「男顺女逆」的写法不同。';
const cs = make('ziwei-changsheng', '长生十二神', '长生十二神看本宫气数的盛衰，配合主星旺弱参看');
const ORDINAL = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const csEntry = (name: string, nature: GlossaryEntry['nature'], summary: string) => cs(name, `长生十二神 · 第${ORDINAL[CS_ORDER.indexOf(name)]}位`, nature, summary, {
    how: `五行局定长生之宫（水土局申、木局亥、金局巳、火局寅），阳男阴女顺行、阴男阳女逆行，依次为${CS_ORDER.join('、')}。`,
    note: CHANGSHENG_NOTE,
    citations: [CHANGSHENG_RULE, CHANGSHENG_ORDER],
});
const CS_ORDER = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];

export const ZIWEI_CHANGSHENG_GLOSSARY: GlossaryEntry[] = [
    csEntry('长生', 'auspicious', '长生是气数初生之地，主生机、开始与成长，宫中事情有新生之象。'),
    csEntry('沐浴', 'neutral', '沐浴如初生沐浴，主不稳、易受诱惑与桃花，又称败地。'),
    csEntry('冠带', 'auspicious', '冠带如成年加冠，主体面、名声与渐入正轨。'),
    csEntry('临官', 'auspicious', '临官如出仕任官，主得位、得力，事业渐有所成。'),
    csEntry('帝旺', 'auspicious', '帝旺是气数最盛之地，主强旺、得势，但盛极也要防转衰。'),
    csEntry('衰', 'neutral', '衰是盛极而退，主力量减弱、宜守不宜攻。'),
    csEntry('病', 'inauspicious', '病主气弱、体虚与病痛，宫中之事乏力。'),
    csEntry('死', 'inauspicious', '死主气绝、停滞，宫中之事难以推动。'),
    csEntry('墓', 'neutral', '墓是收藏之地，主收敛、积蓄，也主闭塞不显。'),
    csEntry('绝', 'inauspicious', '绝是气数断绝之地，主中断、了结，绝处亦待逢生。'),
    csEntry('胎', 'neutral', '胎是气数受胎之地，主孕育、酝酿，事在萌芽未成形。'),
    csEntry('养', 'auspicious', '养是孕育成形、待时而生，主养护、积累与平稳。'),
];

const BOSHI_SONG = anxing('博士聪明力士权，青龙喜气小耗钱，将军威武奏书福，蜚廉主弧喜神延，病符带疾耗退祖，伏兵宫府口舌缠，生年坐守十二杀，方敢断人祸福源。', '博士主聪明，力士主权势，青龙主喜气，小耗主耗钱，将军主威武，奏书主福禄，蜚廉主孤，喜神主延喜；病符带疾病，大耗退祖业，伏兵、官府主口舌纠缠。');
const BOSHI_RULE = anxing('要知不论男女命寻禄存星起，阳男阴女顺推轮，阴男阳女逆流行。', '博士十二神不论男女，都从禄存所在宫起博士；阳男阴女顺排，阴男阳女逆排。');
const BOSHI_TAIWEI = anxing('奏书博士与流禄，尽作吉祥。力士将军同青龙，显其权势。', '奏书、博士与流禄，都作吉祥看；力士、将军与青龙，显其权势。', ZW_TAIWEI);
const BS_ORDER = ['博士', '力士', '青龙', '小耗', '将军', '奏书', '飞廉', '喜神', '病符', '大耗', '伏兵', '官府'];
const bs = make('ziwei-boshi', '博士十二神', '博士十二神随禄存而行，看生年禄的气象落在各宫的样子');
const bsEntry = (name: string, nature: GlossaryEntry['nature'], summary: string, line: string, extra: GlossaryClassicCitation[] = [], aliases?: string[]) => bs(name, `博士十二神 · 随禄存起`, nature, summary, {
    how: `从禄存所在宫起博士，阳男阴女顺行、阴男阳女逆行，依次为${BS_ORDER.join('、')}。`,
    citations: [anxing(line), BOSHI_SONG, ...extra, BOSHI_RULE],
    aliases,
});

export const ZIWEI_BOSHI_GLOSSARY: GlossaryEntry[] = [
    bsEntry('博士', 'auspicious', '博士永与禄存同宫，主聪明、学识与文书之利。', '博士属水主聪明', [BOSHI_TAIWEI]),
    bsEntry('力士', 'auspicious', '力士主权势、力量与执行力，与将军、青龙同显权势。', '力士属火主权势', [BOSHI_TAIWEI]),
    bsEntry('青龙', 'auspicious', '青龙主喜气、进财与文书之喜。', '青龙属木主喜气', [BOSHI_TAIWEI]),
    bsEntry('小耗', 'inauspicious', '小耗主小的破耗、钱财进出与浪费。', '大小耗属火小耗钱财大耗退祖'),
    bsEntry('将军', 'neutral', '将军主威武、刚猛，也主欠和、争强。', '将军属木主威猛欠合', [BOSHI_TAIWEI]),
    bsEntry('奏书', 'auspicious', '奏书主福禄、文书与意外之荣。', '奏书属金主福禄', [BOSHI_TAIWEI]),
    bsEntry('飞廉', 'inauspicious', '飞廉主孤独、是非与口舌。歌诀里写作「蜚廉」，与杂曜里按年支起的蜚廉不是一颗。', '飞廉属火主孤', [], ['蜚廉']),
    bsEntry('喜神', 'auspicious', '喜神主喜气、喜庆与好消息。', '喜神属火主喜气'),
    bsEntry('病符', 'inauspicious', '病符主疾病与病痛。', '病符主病'),
    bsEntry('大耗', 'inauspicious', '大耗主大的破耗、退祖业与失财，歌诀里又叫天耗。', '大小耗属火小耗钱财大耗退祖', [anxing('大耗会廉贞于官禄枷杻囚徒，官符会刑杀于迁移离乡远配。', '大耗与廉贞会于官禄宫，有牢狱之灾；官符与刑煞会于迁移宫，有离乡远配之厄。', ZW_GOULV)], ['天耗']),
    bsEntry('伏兵', 'inauspicious', '伏兵主口舌、暗中是非与潜伏的麻烦。', '伏兵属火主口舌'),
    bsEntry('官府', 'inauspicious', '官府主官非、口舌与诉讼，歌诀里写作「宫府」。', '官府主官符', [], ['宫府']),
];

const SANG_DIAO = anxing('流年太岁前二位是丧门，后二位是吊客，丧门对照安白虎，吊客对照安官府。', '太岁之宫往前两位是丧门，往后两位是吊客；丧门的对宫是白虎，吊客的对宫是官符。');
const SANG_DIAO_GUSUI = anxing('吊客丧门绿珠有堕楼之厄，官符太岁公冶有缧绁之忧。', '吊客丧门同临，有绿珠坠楼之厄；官符与太岁同临，有公冶长身陷囹圄之忧。', ZW_GUSUI);
const SQ_ORDER = ['岁建', '晦气', '丧门', '贯索', '官符', '小耗', '大耗', '龙德', '白虎', '天德', '吊客', '病符'];
const sq = make('ziwei-suiqian', '岁前十二神', '岁前十二神随太岁而行，多用来看流年吉凶');
const sqEntry = (name: string, nature: GlossaryEntry['nature'], summary: string, citations: GlossaryClassicCitation[] = []) => sq(name, '岁前十二神 · 随太岁起', nature, summary, {
    how: `从生年地支之宫起岁建，顺行十二宫，依次为${SQ_ORDER.join('、')}；看流年时从流年地支起。`,
    citations,
});

export const ZIWEI_SUIQIAN_GLOSSARY: GlossaryEntry[] = [
    sqEntry('岁建', 'neutral', '岁建即太岁所在，主当年的主事与变动，吉凶看同宫星曜。', [anxing('岁君属火'), SANG_DIAO_GUSUI]),
    sqEntry('晦气', 'inauspicious', '晦气主不顺、阻滞与运气晦暗。'),
    sqEntry('丧门', 'inauspicious', '丧门主丧服、悲伤与家宅不宁，流年最忌与天哭同临。', [SANG_DIAO, anxing('丧门木'), anxing('天哭丧门流年莫遇，遇之实防破害。', '天哭、丧门在流年最好不要遇上，遇上要防破败伤害。', ZW('006', '斗数发微论'))]),
    sqEntry('贯索', 'inauspicious', '贯索主牵连、拘束与官非缠绕。'),
    sqEntry('官符', 'inauspicious', '官符主官非、诉讼与口舌，在丧门之后、吊客对宫。', [SANG_DIAO, anxing('官符火'), SANG_DIAO_GUSUI]),
    sqEntry('小耗', 'inauspicious', '小耗主小破耗、钱财流失。'),
    sqEntry('大耗', 'inauspicious', '大耗主大破耗、失财与损失，在太岁的对宫。'),
    sqEntry('龙德', 'auspicious', '龙德主化解、贵人与德泽，逢之可减灾。'),
    sqEntry('白虎', 'inauspicious', '白虎主血光、伤灾、官非与丧事，在丧门的对宫。', [SANG_DIAO, anxing('白虎金')]),
    sqEntry('天德', 'auspicious', '天德主逢凶化吉、德泽庇护。这是岁前十二神里的天德，与杂曜里的天德落在同一宫。'),
    sqEntry('吊客', 'inauspicious', '吊客主吊丧、孝服与悲事，在太岁之后两位。', [SANG_DIAO, anxing('吊客火'), SANG_DIAO_GUSUI]),
    sqEntry('病符', 'inauspicious', '病符主疾病与病痛，在太岁之后一位。', [anxing('官府发于吉曜，流杀怕逢破军。羊陀凭太岁以引行，病符官符皆作祸。', '官府逢吉曜也会发作，流煞怕遇破军；羊陀随太岁而行，病符、官符都会作祸。', ZW_TAIWEI)]),
];

const JQ_ORDER = ['将星', '攀鞍', '岁驿', '息神', '华盖', '劫煞', '灾煞', '天煞', '指背', '咸池', '月煞', '亡神'];
const jq = make('ziwei-jiangqian', '将前十二神', '将前十二神随将星而行，多用来看流年吉凶');
const jqEntry = (name: string, nature: GlossaryEntry['nature'], summary: string) => jq(name, '将前十二神 · 随将星起', nature, summary, {
    how: `将星按生年三合局取：申子辰在子，寅午戌在午，巳酉丑在酉，亥卯未在卯；从将星顺行十二宫，依次为${JQ_ORDER.join('、')}。`,
});

export const ZIWEI_JIANGQIAN_GLOSSARY: GlossaryEntry[] = [
    jqEntry('将星', 'auspicious', '将星主领导、权威与掌控，利武职与管理。'),
    jqEntry('攀鞍', 'auspicious', '攀鞍主功名、升迁与得到提拔，如攀上马鞍。'),
    jqEntry('岁驿', 'neutral', '岁驿即驿马，主奔波、迁动与出行。'),
    jqEntry('息神', 'inauspicious', '息神主消沉、意志低落与停滞。'),
    jqEntry('华盖', 'neutral', '华盖主孤高、宗教与艺术之缘。这是将前十二神里的华盖，与杂曜里的华盖落在同一宫。'),
    jqEntry('劫煞', 'inauspicious', '劫煞主劫夺、破财与意外损失。'),
    jqEntry('灾煞', 'inauspicious', '灾煞主灾厄与小人，多应在钱财上受人算计。'),
    jqEntry('天煞', 'inauspicious', '天煞主刑克，女命尤其不利父亲与丈夫，也主远行、分离。'),
    jqEntry('指背', 'inauspicious', '指背主背后被人指点、诽谤与是非。'),
    jqEntry('咸池', 'inauspicious', '咸池主桃花、情欲与酒色。这是将前十二神里的咸池，与杂曜里的咸池落在同一宫。'),
    jqEntry('月煞', 'inauspicious', '月煞主刑克，男命尤其不利妻子与母亲，也主远行、分居。'),
    jqEntry('亡神', 'inauspicious', '亡神主耗散、遗失与心神不定。'),
];

/** 运限流曜：大限、流年、流月、流日、流时各自另起的十颗星，词条落到同名的本星 */
export const ZIWEI_FLOW_GLOSSARY: GlossaryEntry = {
    id: 'ziwei-basic:流曜',
    category: 'ziwei-basic',
    categoryLabel: '基础',
    title: '流曜',
    subtitle: '运限另起的禄羊陀、魁钺、昌曲、马、鸾喜',
    aliases: ['运曜', '流星'],
    nature: 'neutral',
    summary: '每个运限都用它自己的天干地支，照生年的起法另排一套禄存、擎羊、陀罗、天魁、天钺、文昌、文曲、天马、红鸾、天喜，称为流曜：大限的写作「运禄」「运羊」，流年的写作「流禄」「流羊」，流月、流日、流时依次写作「月」「日」「时」。流年另有一颗年解。流曜只在那一段时间起作用，和本命的同名星合看。',
    focusHint: '流羊、流陀冲本命化忌最忌；流禄、流魁钺会吉星主当时有利',
    blocks: [{ heading: '写法', items: [
        { label: '运', content: '大限流曜，按大限宫的干支起。' },
        { label: '流', content: '流年流曜，按流年干支起。' },
        { label: '月', content: '流月流曜。' },
        { label: '日', content: '流日流曜。' },
        { label: '时', content: '流时流曜。' },
    ] }],
    citations: [anxing('假如己丑流年流禄在午、流羊在未、流陀在巳', '比如己丑流年，流禄在午宫，流羊在未宫，流陀在巳宫（按流年天干己起禄存）。')],
    bookLinks: [ZW_ANMING],
};
