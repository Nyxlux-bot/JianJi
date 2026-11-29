import type { GlossaryClassicBookLink, GlossaryEntry } from './types';

type Category = 'bazi-strength' | 'bazi-pattern' | 'bazi-yongshen';

function chapter(bookId: string, bookTitle: string, number: string, chapterTitle: string): GlossaryClassicBookLink {
    return { bookId, bookTitle, chapterId: `${bookId}-${number}`, chapterTitle };
}
const zi = (number: string, title: string) => chapter('zipingzhenquan', '子平真诠', number, title);
const di = (number: string, title: string) => chapter('ditiansuichanwei', '滴天髓阐微', number, title);
const yuan = chapter('yuanhaiziping', '渊海子平', '042', '格局');
const strength = di('018', '衰旺');
const follow = di('047', '从象');
const mixedFollow = di('049', '假从');
const momentum = di('029', '顺逆');
const transformation = di('048', '化象');
const mixedTransformation = di('050', '假化');
const quality = zi('010', '论用神成败救应');
const mixedMonth = zi('017', '论杂气如何取用');
const special = zi('042', '论杂格');
const season = zi('015', '论用神配气候得失');

function entry(category: Category, categoryLabel: string, title: string, summary: string, book: GlossaryClassicBookLink, original: string): GlossaryEntry {
    return {
        id: `${category}:${title}`, category, categoryLabel, title, summary, blocks: [],
        citations: [{ source: `《${book.bookTitle}·${book.chapterTitle}》`, original, bookLink: book }],
        bookLinks: [book],
    };
}
const grade = (name: string, summary: string, book: GlossaryClassicBookLink, quote: string, focusHint: string) => ({
    ...entry('bazi-strength', '旺衰', name, summary, book, quote), subtitle: '日主旺衰 · 九档', focusHint,
});
const pattern = (name: string, summary: string, book: GlossaryClassicBookLink, quote: string) =>
    entry('bazi-pattern', '格局', name, summary, book, quote);
const verdict = (name: string, summary: string, book: GlossaryClassicBookLink, quote: string, focusHint: string) =>
    ({ ...entry('bazi-pattern', '格局成败', name, summary, book, quote), focusHint });

const balanceQuote = '旺则宜泄宜伤，衰则喜帮喜助';
const followQuote = '既从矣，当论所从之神';
const momentumQuote = '顺逆不齐也，不可逆者，其气势而已矣';
const rescueQuote = '成中有败，必是带忌；败中有成，全凭救应';

// 按释义弹窗的显示顺序排列。九档为本应用的分级，古籍引文说明取势原则。
export const BAZI_STRENGTH_GLOSSARY: GlossaryEntry[] = [
    grade('从强', '印比得令成势，日主随强势而行。取用要看这股力量如何流通。', momentum, momentumQuote, '比较印星和比劫，看哪一方主导全局。'),
    grade('假从强', '全局以印比为主，克泄耗日主的天干虽透出，却缺少有力的根，强势中仍有牵制。', momentum, momentumQuote, '查透出的异党在哪一支能通根。'),
    grade('身旺', '扶助日主的根气、印星和比劫占明显优势。结合财官食伤能否承接这股力量取用。', strength, balanceQuote, '观察食伤能否泄秀、财官能否得用。'),
    grade('偏旺', '扶身之力略占上风。看月令、通根和当令之神，再看克泄耗是否得用。', strength, balanceQuote, '先分清力量来自得令、得地还是透干相助。'),
    grade('平和', '扶身与克泄耗之力相近。此时取用还要看月令格局和寒暖燥湿。', di('019', '中和'), '既识中和之正理，而于五行之妙，有全能焉', '合看成格所需的相神与调候。'),
    grade('偏弱', '日主所得生扶稍逊，仍有印比或根气可依。可从本盘依据看哪些位置能补足生扶。', strength, balanceQuote, '看印比在哪一柱得根，是否受合冲影响。'),
    grade('身弱', '财、官杀、食伤一方明显较重，日主仍有可用的生扶。看支中根气与天干印比能否接应。', strength, '天干得一比肩，不如地支得一余气墓库', '先找日主的根，再看印比能否扶身。'),
    grade('假从弱', '日主随异党之势，支中却留有微根或暗助。岁运扶起这些根气时，要重新衡量所从之势。', mixedFollow, '中有比劫暗生，从之不真', '从旺衰依据中找出所留的微根。'),
    grade('从弱', '日主孤弱，难靠印比自立，取用随全局占主导的财、官杀或食伤。', follow, followQuote, '先辨所从之神，再看用神喜忌。'),
];

type NamedReading = [name: string, summary: string, book: GlossaryClassicBookLink, quote: string];
const officer = zi('032', '论正官（附取运）');
const wealth = zi('033', '论财（附取运）');
const seal = zi('034', '论印绶（附取运）');
const peer = zi('040', '论建禄月劫');
const regular: NamedReading[] = [
    ['正官格', '以正官为格神，重在官星有根，财能生官、印能护官，再察伤克刑冲。', officer, '官以克身，虽与七煞有别，终受彼制'],
    ['七杀格', '以七杀为格神。结合身杀轻重，看食神能否制杀，或印星能否化杀生身。', zi('036', '论偏官（附取运）'), '煞以攻身，似非美物，百大贵之格，多存七煞'],
    ['正财格', '日主所克且阴阳相异者为正财。以正财取格，再看身能否任财、食神能否生财。', wealth, '财为我克，使用之物也，以能生官，所以为美'],
    ['偏财格', '日主所克且阴阳相同者为偏财。以偏财取格，再看财根、身强弱和比劫争财。', wealth, '财为我克，使用之物也，以能生官，所以为美'],
    ['正印格', '生助日主且阴阳相异者为正印。以正印取格，看官印相生及财印是否相碍。', seal, '印绶喜其生身，正偏同为美格'],
    ['偏印格', '生助日主且阴阳相同者为偏印。以偏印取格，兼看食神是否受制及财能否调节。', seal, '印绶喜其生身，正偏同为美格'],
    ['食神格', '以日主所生、阴阳相同的食神取格。看身能否生食，以及食神生财、制杀的配合。', zi('035', '论食神（附取运）'), '食神本属泄气，以其能生正财，所以喜之'],
    ['伤官格', '以日主所生、阴阳相异的伤官取格。结合身强弱，看生财、佩印或与官星相遇的关系。', zi('037', '论伤官（附取运）'), '伤官虽非吉神，实为秀气'],
];

// 这里只收引擎实际命名的古格。每一条都能回到书阁对应的原文。
const historical: Array<[string, string, string]> = [
    ['时上偏财格', '偏财独见于时干，另查其他位置是否重财、时支有无冲破。', '只要时上一位；不要多，而三处不要再见财'],
    ['时上一位贵格', '时干独见七杀，身有承受之力，再看年月是否重见官杀。', '惟只时上，只见一位方为贵'],
    ['合禄格', '戊日或癸日遇庚申时，古法取时柱暗合官禄，还要查明见和刑冲。', '以庚申时合卯中乙木为戊官'],
    ['归禄格', '日干在时支得禄，四柱再查官杀是否破其专。', '日禄在寅，余皆仿此'],
    ['拱禄格', '日、时两支虚拱日干之禄，拱位须空，并查刑冲及填实。', '最怕冲了日时拱位'],
    ['拱贵格', '特定日时隔支相拱，古法取所拱贵位，兼查刑冲与填实。', '所拱之位怕填实'],
    ['六乙鼠贵格', '乙日子时，古法以子遥引官星，另查午冲及金官明见。', '此格以子暗合巳，巳动合申'],
    ['井栏叉格', '庚日以申子辰一方之气遥冲对宫，格例重视火官是否明见。', '庚日喜逢全润下，贵神名曰井栏叉'],
    ['飞天禄马格', '以重复的子或亥遥冲午或巳，取对宫之官，再查合绊和填实。', '以辛癸日用亥字！冲巳中丙戊为官星'],
    ['壬骑龙背格', '壬辰日再逢辰或寅，古法以辰为龙背，考察财官是否明见。', '此格以辰多者贵，寅多者富'],
    ['刑合格', '癸日甲寅时，以寅刑巳取所藏官星，再查明透与冲破。', '喜逢甲寅时，用寅刑巳中戊土'],
    ['子遥巳格', '甲子日再遇甲子时，古法循子、巳之间的遥合关系取官。', '子中癸水遥合巳中戊土'],
    ['丑遥巳格', '辛丑或癸丑日多见丑，循丑遥合巳而取官，另查填实与羁绊。', '用丑字多，遥合巳中丙戊'],
    ['倒冲格', '同一地支重叠，遥冲对宫财官。对宫填实或冲神受合会影响取格。', '凡四柱中元无官星，方用此格'],
    ['六甲趋干格', '甲日多亥，亥居乾宫，古法称趋乾。须兼看财官显露和巳冲。', '六甲日生，亥多者是'],
    ['六壬趋艮格', '壬日多寅，寅居艮宫，古法取寅中甲木暗邀财官。', '壬水日主多见寅字'],
    ['勾陈得位格', '特定戊己日柱遇木局为官，或遇水局为财。合看日支与全局所会的五行。', '勾陈遇亥卯未木局为官，申子辰水局为财地是也'],
    ['玄武当权格', '壬癸水日坐财官，再见火局为财或土聚为官，兼察冲破。', '壬癸名为玄武神，财官两见始成真'],
    ['日德秀气格', '此处沿用《渊海子平》的格例，天干乙木多见，地支会齐巳酉丑金局。', '要天干三个乙字，地支巳酉丑全'],
    ['福德格', '阴干日主坐巳、酉、丑之一，地支会齐金局，再辨刑冲破害。', '福德非独己土，五陰皆有'],
    ['伤官生财格', '地支所会之气泄日主，并可转而生财。此为书中外格的特定取法。', '地支见寅午戌局全，则自以戊己为财'],
    ['伤官带杀格', '泄秀之局遇天干官杀，看食伤是否有力制杀。', '若干头有庚辛，则藉庚辛为权，火制之为福'],
    ['岁德扶财格', '年干为日主的财星，古法称岁德扶财。与月令所取的主格一同考察。', '且如甲日见戊己年是也'],
    ['岁德扶杀格', '年干为日主的七杀，古法称岁德扶杀。还要观察七杀的制化。', '且如甲日见庚年是也'],
    ['夹丘格', '日支与时支虚拱财库，古法亦称拱财，重在拱位是否填实。', '亦名“拱财”。此格用日支与时支，更拱其财'],
    ['两干不杂格', '四柱天干只见两字，排列符合古法所取的相连形式。', '连占两干，统一而不杂也'],
    ['五行俱足格', '四柱和胎元的五个纳音合起来具备金木水火土。喜忌还须结合月令与全局取用。', '此格取年月日时胎，带金木水火土全者是也'],
];

const followNames: Array<[string, string]> = [
    ['弃命从财格', '日主孤弱，异党以财星为主，顺财势取用。'],
    ['弃命从杀格', '日主孤弱，异党以官杀为主，顺官杀之势取用。'],
    ['从儿格', '日主孤弱，异党以食伤为主，顺日主所生之气取用。'],
    ['从势格', '财、官杀、食伤合力成势，单独一方不足以主局，随合力取用。'],
    ['从旺格', '印比成势而比劫力量居先，依全局旺势取用。'],
    ['从强格', '印比成势而印星力量居先，顺生扶之势取用。'],
];
const elements = ['木', '火', '土', '金', '水'];
const oneElement = ['曲直格', '炎上格', '稼穑格', '从革格', '润下格'];

export const BAZI_PATTERN_GLOSSARY: GlossaryEntry[] = [
    ...regular.flatMap(([name, text, book, quote]) => [
        pattern(name, text, book, quote),
        pattern('杂气' + name, '辰、戌、丑、未月藏气较多，依透干、会支选取格神。' + text, mixedMonth, '透干会取其清者用之，杂而不杂也'),
    ]),
    pattern('建禄格', '日干在月支临禄。再从四柱找能配合取用的财、官杀或食伤。', peer, '建禄者，月建逢禄堂也'),
    pattern('月劫格', '月令比劫主事，结合官杀约束或食伤泄秀考察成格条件。', quality, '建禄月劫，透官而逢财印，透财而逢食伤，透煞而遇制伏'),
    pattern('阳刃格', '阳日干生在刃月，劫财之气旺盛，重点看官杀能否制刃。', zi('038', '论阳刃'), '阳刃者，劫我正财之神'),
    pattern('六阴朝阳格', '辛日戊子时，古法以戊引丙火为辛之官，须查木火是否明见。', special, '有朝阳成格者，戊去朝丙，辛日得官'),
    ...historical.map(([name, text, quote]) => pattern(name, text, yuan, quote)),
    ...elements.flatMap((element, i) => [
        pattern(oneElement[i], `日主属${element}，${element}得时并聚成一方之势，取用要看这股专旺之气的生泄。`, special, '有取五行一方秀气者'),
        pattern(`化${element}格`, `日干逢合，化神为${element}。看化神能否得时得势，以及日主是否另有强根。`, transformation, '化得真者只论化'),
        pattern(`假化${element}格`, `日干有合化为${element}的条件，但仍有微根或化神受损，须辨化气是否得助。`, mixedTransformation, '日主孤弱而遇合神真，不能不化，但暗扶日主'),
    ]),
    ...followNames.flatMap(([name, text]) => {
        const strong = name === '从强格' || name === '从旺格';
        return [
            pattern(name, text, strong ? momentum : follow, strong ? momentumQuote : followQuote),
            pattern('假' + name, text + (strong ? '透出的异党根浅，故记为假从。' : '仍有微根或暗助，故记为假从。'), strong ? momentum : mixedFollow, strong ? momentumQuote : '中有比劫暗生，从之不真'),
        ];
    }),
    verdict('成格', '四柱具备主格所需的配合。', quality, '何谓成？如官逢财印，又无刑冲破害，官格成也', '查成格所依的相神及其根气。'),
    verdict('败格', '格神受到破坏，所见配合未能救应。', quality, '何谓败？官逢伤克刑冲，官格败也', '从判定理由找出损伤格神的十神或刑冲。'),
    verdict('成中有败', '主格有成格条件，同时又出现损伤这组配合的忌神。', quality, rescueQuote, '分开看成格的条件与所带的忌神。'),
    verdict('败中有救', '主格本有破损，另有一字化解，格局仍有可取之处。', quality, rescueQuote, '先看破格之神，再看救神有无根气。'),
    verdict('未成格', '现有条件不足以确认成格或败格。', quality, '用神专寻月令，以四柱配之，必有成败', '结合本盘的判定理由查缺少哪一环。'),
    verdict('依外格论', '全局以从、化或专旺之势定格，取用和成败改从相应外格考察。', zi('023', '论外格用舍'), '外格者，盖因月令无用，权而用之', '对照外格栏的定格依据。'),
    pattern('会局兼格', '月支参加完整三合或三会而化出另一种气，在月令主格之外兼看局神。', zi('011', '论用神变化'), '丁生亥月，本为正官，支全卯未，则化为印'),
    pattern('相神', '能够扶助格神、成就格局或化解破损的那一神。', zi('016', '论相神紧要'), '月令既得用神，则别位亦必有相，若君之有相，辅者是也'),
];

export const BAZI_YONGSHEN_GLOSSARY: GlossaryEntry[] = [
    entry('bazi-yongshen', '用神', '调候', '按日干与生月的寒暖燥湿选取调节之气。对照本盘所列天干的先后和《穷通宝鉴》原句，与格局取用合看。', season, '论命惟以月令用神为主，然亦须配气候而互参之'),
];
