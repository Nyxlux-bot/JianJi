import { ZIWEI_PATTERN_CATALOG } from '../../features/ziwei/patterns';
import type { GlossaryClassicBookLink, GlossaryEntry } from './types';
import { ZW_DINGFU, ZW_DINGGUI, ZW_DINGPIN, ZW_GOULV, ZW_GUSUI, ZW_NVMING, ZW_TAIWEI, ZW_TONGYUAN, ZW_WENDA } from './ziwei-stars';

/**
 * 紫微格局：每个 features/ziwei/patterns.ts 规则一条，格名、吉凶、来源取规则目录。
 * 原注、赋文照录《紫微斗数全书》；后世通行的格局《全书》未载，不挂引文。
 */

type Quote = [GlossaryClassicBookLink, string];

const PATTERNS: Record<string, { summary: string; quotes?: Quote[]; aliases?: string[] }> = {
    caiyinjiayin: { summary: '天相守命，武曲、天梁分居两邻相夹。武曲为财、天梁为荫，夹住天相之印，主富；田宅宫如此也算。', quotes: [[ZW_DINGFU, '财荫夹印 相守命武梁来夹是也，田宅宫亦然。']] },
    riyuejiacai: { summary: '武曲守命，太阳、太阴分居两邻相夹。日月夹住财星，不贵则富；财帛宫如此也算。', quotes: [[ZW_DINGFU, '日月夹财 武守命日月来夹是也，财帛宫亦然。'], [ZW_TAIWEI, '日月夹财，不权则富。']] },
    cailujiama: { summary: '天马守命，武曲与禄（禄存或化禄）分居两邻相夹，主因奔走得财；逢生旺之地更好。', quotes: [[ZW_DINGFU, '财禄夹马 马守命武禄来夹是也，逢生旺尤妙。']] },
    yinyingongshen: { summary: '身宫在田宅，天梁、天相从三方四正拱照，主有祖荫家业；身宫不可坐空亡。', quotes: [[ZW_DINGFU, '荫印拱身 身临田宅梁相拱冲是也，勿坐空亡。']] },
    riyuezhaobi: { summary: '太阳、太阴同在田宅宫，主置产丰厚；落在辰戌丑未墓库之宫更好。', quotes: [[ZW_DINGFU, '日月照璧 日月临田宅宫是也，喜居墓库。']] },
    jincan: { summary: '太阳单独坐命在午宫，日正当中，光辉最盛，主富贵声名。', quotes: [[ZW_DINGFU, '金灿光辉 太阳单守，命在午宫是也。']] },
    riyuejiaming: { summary: '太阳、太阴分居命宫两邻相夹，命宫不坐空亡、本宫又有吉星才算，主贵。', quotes: [[ZW_DINGGUI, '日月夹命 不坐空亡遇逢本宫有吉星是也。']] },
    richufusang: { summary: '太阳在卯宫坐命，如日初升，主贵显；太阳在卯守官禄宫也算。', quotes: [[ZW_DINGGUI, '日出扶桑 日在卯守命是也，守官禄宫亦然。']] },
    yueluohai: { summary: '太阴在亥宫坐命，月朗天门，主清贵。', quotes: [[ZW_DINGGUI, '月落亥宫 月在亥守命是也，又名月朗天门。']], aliases: ['月朗天门'] },
    yueshengcanghai: { summary: '太阴在子宫守田宅，月生沧海，主家业丰盈、清贵。', quotes: [[ZW_DINGGUI, '月生沧海 月在子宫守田宅是也。']] },
    junchen: { summary: '紫微与左辅、右弼同守命宫，君有贤臣辅佐，主经邦济世之才；再会天相、武曲、太阴更好。', quotes: [[ZW_DINGGUI, '君臣庆会 紫微左右同守命是也，更会相武阴妙上。'], [ZW_TAIWEI, '君臣庆会，材善经邦。']] },
    fubigongzhu: { summary: '紫微守命，左辅、右弼在三方四正拱照或在两邻相夹，主得力辅佐而显贵。', quotes: [[ZW_DINGGUI, '辅弼拱主 紫微守命二星来拱是也，夹之亦然。']] },
    jinyufujia: { summary: '紫微守命，太阳、太阴分居两邻相夹，如日月扶持帝驾，主贵。', quotes: [[ZW_DINGGUI, '金舆扶驾 紫微守命前后有日月来夹是也。']] },
    caiyinjialu: { summary: '禄（禄存或化禄）守命，天梁、天相分居两邻相夹，主贵；禄在财帛宫如此也算。', quotes: [[ZW_DINGGUI, '财印夹禄 禄守命梁相来夹是也，入财亦然。']] },
    lumapeiyin: { summary: '天马与禄、天相同宫，且在命宫三方四正之内，主动中得禄、名利双收。原注简略，这里照几何上明确的写法取。', quotes: [[ZW_DINGGUI, '禄马佩印 马前有禄印星同宫是也。']] },
    zuogui: { summary: '天魁、天钺一颗坐命，另一颗在命宫三方四正相拱，主一生多贵人提携。', quotes: [[ZW_DINGGUI, '坐贵向贵 谓魁钺在命迭相坐拱是也。'], [ZW_WENDA, '魁钺斗中司科之星，入命坐贵向贵']] },
    matoudaijian: { summary: '天马与擎羊同宫守命，马头带剑，主武职、威镇边疆；不是只看午宫。', quotes: [[ZW_DINGGUI, '马头带剑 谓马有刃是也不是居午格。'], [ZW_TAIWEI, '马头带剑，镇卫边疆。']] },
    xingqiu: { summary: '天刑与廉贞同临身命，刑囚夹印，主武勇、掌刑法。', quotes: [[ZW_DINGGUI, '刑囚夹印 天刑廉贞同临身命主武勇之人。'], [ZW_TAIWEI, '刑囚夹印，刑杖惟司。']] },
    tanhuo: { summary: '贪狼与火星同守命宫，两星都在庙旺之地，主横发武贵。', quotes: [[ZW_DINGGUI, '贪火相逢 谓二星守命同居庙旺是也。']] },
    wuqushouyuan: { summary: '武曲在卯宫守命，余宫不算，主财权兼得。', quotes: [[ZW_DINGGUI, '武曲守垣 武守命卯宫是也，余不是。']] },
    quanlushengfeng: { summary: '化权、化禄两星同守命宫，且在庙旺之地；落陷不算。', quotes: [[ZW_DINGGUI, '权禄生逢 二星守命庙旺是也，陷不是。']] },
    yangrenrumiao: { summary: '擎羊在辰戌丑未入庙之地守命，又遇吉星，主刚毅有权。', quotes: [[ZW_DINGGUI, '羊刃入庙 辰戍丑未守命遇吉是也。']] },
    qishachaodou: { summary: '七杀在寅、申宫守命为七杀朝斗，在子、午宫守命为七杀仰斗，主爵禄荣昌。', quotes: [[ZW_GUSUI, '七杀朝斗爵禄荣昌，紫府同宫终身福厚。'], [ZW_GUSUI, '朝斗仰斗爵禄荣昌，文桂文华九重贵显。']], aliases: ['七杀仰斗', '朝斗仰斗'] },
    riyuebingming: { summary: '太阳、太阴都在庙旺之地，从三方四正照命，日月并明，主辅佐朝廷的大贵。', quotes: [[ZW_GUSUI, '科权对拱跃三汲于禹门，日月并明佐九重于尧殿。']] },
    mingzhu: { summary: '命宫在未无主星，太阳在卯、太阴在亥从三合照命，明珠出海，主功名顺遂。', quotes: [[ZW_GUSUI, '府相同来会命宫全家食禄，三合明珠生旺地稳步蟾宫。']] },
    riyuetonglin: { summary: '太阳、太阴同守命宫（只在丑未），主官居侯伯。', quotes: [[ZW_GUSUI, '科明禄暗位列三台，日月同临官居侯伯。']] },
    kequanlugong: { summary: '化科、化权、化禄三化都在命宫三方四正之内，名誉昭彰，后世称三奇加会。', quotes: [[ZW_GUSUI, '科权禄拱名誉昭彰，武曲庙垣威名赫奕。']], aliases: ['三奇加会'] },
    fuxiang: { summary: '天府、天相不坐命，而从命宫三方四正会照，主衣禄丰足、全家食禄。', quotes: [[ZW_TONGYUAN, '府相朝垣千锺食禄 命寅申，府相在财帛宫，禄官朝者，上格别宫次之。']] },
    zifuchaoyuan: { summary: '紫微、天府不坐命，而从命宫三方四正朝照，主食禄万钟。', quotes: [[ZW_GUSUI, '巨日同宫官封三代，紫府朝垣食禄万钟。']] },
    wenxinganggong: { summary: '文昌、文曲不坐命，而从命宫三方四正拱照，文星暗拱，主登科及第。', quotes: [[ZW_GUSUI, '科禄巡逢周勃欣然入相，文星暗拱贾谊允矣登科。']] },
    jujimao: { summary: '巨门、天机同在卯宫守命，乙辛己丙年生人为上，不贵即富；甲年生人因擎羊破格，平常。', quotes: [[ZW_TONGYUAN, '巨机居卯乙辛己丙至公卿 不贵即富，甲人平常何也，因甲禄到寅卯宫有擎羊破格耳。']] },
    minglu: { summary: '命宫有禄为明禄，命宫的六合宫有禄为暗禄，明暗两禄相会，锦上添花。', quotes: [[ZW_GUSUI, '子午巨门石中隐玉，明禄暗禄锦上添花。']] },
    kemingluan: { summary: '命宫有化科为明，六合宫有禄为暗，科明禄暗，主位列三台。', quotes: [[ZW_GUSUI, '科明禄暗位列三台，日月同临官居侯伯。']] },
    shengbufengshi: { summary: '廉贞守命，命宫又坐空亡，主怀才不遇、生不逢时。', quotes: [[ZW_DINGPIN, '生不逢时 命坐空亡逢廉贞是也。']] },
    lufengliangsha: { summary: '禄（禄存或化禄）坐空亡，又逢地空地劫等煞星，禄被冲散，主空有其名。', quotes: [[ZW_DINGPIN, '禄逢两杀 禄坐空亡又逢空劫杀星是也。']] },
    maluokongwang: { summary: '天马落在空亡之地，即使有禄冲会也无用，主奔波劳碌。', quotes: [[ZW_DINGPIN, '马落空亡 马既落亡虽禄冲会无用主奔波。']] },
    riyuecanghui: { summary: '太阳、太阴都在失辉之地（反背），三方四正又见巨门之暗，主劳碌难显。', quotes: [[ZW_DINGPIN, '日月藏辉 日月反背又逢巨暗是也。']] },
    caiyuqiuchou: { summary: '武曲（财星）与廉贞（囚星）一守命、一守身，财与囚相仇，主因财生是非。', quotes: [[ZW_DINGPIN, '财与囚仇 武贞同守身命是也。']] },
    yishenggupin: { summary: '破军守命又在陷地，主一生孤贫。', quotes: [[ZW_DINGPIN, '一生孤贫 谓破守命星陷地是也。']] },
    junzizaiye: { summary: '擎羊、陀罗、火星、铃星守身命，且在陷地，君子在野、小人在位，主怀才难展。', quotes: [[ZW_DINGPIN, '君子在野 谓四杀守身命而言临陷地是也。'], [ZW_WENDA, '更与诸杀同宫，或诸吉合照，君子在野，小人在位。']] },
    liangchonghuagai: { summary: '禄存与生年化禄同坐命宫，又遇地空地劫，两重华盖，主孤高、宜清修。', quotes: [[ZW_DINGPIN, '两重华盖 谓禄存化禄坐命遇空劫是也。']] },
    zifu: { summary: '紫微、天府同守命宫（只在寅申），主终身福厚。', quotes: [[ZW_GUSUI, '七杀朝斗爵禄荣昌，紫府同宫终身福厚。']] },
    shizhong: { summary: '巨门在子午宫守命，石中隐玉，才华内敛，大器晚成；得三方科禄照更显。', quotes: [[ZW_NVMING, '论石中隐玉格 命在子午逢巨门是也'], [ZW_GUSUI, '子午巨门石中隐玉，明禄暗禄锦上添花。']] },
    juri: { summary: '巨门、太阳同守命宫（寅申），日照巨门之暗，主官封三代。', quotes: [[ZW_GUSUI, '巨日同宫官封三代，紫府朝垣食禄万钟。']] },
    tanwu: { summary: '武曲、贪狼同守命宫（丑未），主威镇边夷、先难后发。', quotes: [[ZW_GUSUI, '擎羊火星威权出众，贪武同行威镇边夷。']] },
    wengui: { summary: '文昌、文曲同守命宫，主才学出众、九重贵显。', quotes: [[ZW_GUSUI, '朝斗仰斗爵禄荣昌，文桂文华九重贵显。']] },
    shanyin: { summary: '天机、天梁同守命宫，善荫朝纲，主仁慈之长、宜谋略与清职。', quotes: [[ZW_TAIWEI, '善荫朝纲，仁慈之长。']] },
    luma: { summary: '天马与禄存同宫，且在命宫三方四正之内，禄马交驰，主动中得财。', quotes: [[ZW_WENDA, '如与禄存同宫，谓之禄马交驰'], [ZW_TAIWEI, '日月最嫌反背，禄马最喜交驰。']] },
    jiyue: { summary: '天机、太阴、天同、天梁四星会于命宫三方四正，机月同梁，主宜公职、作吏人。', quotes: [[ZW_GUSUI, '七杀破军宜出外，机月同梁作吏人。'], [ZW_TONGYUAN, '机月同梁作吏人 命在寅申方论，加吉不论，无吉无杀亦是平常人，凶杀空劫化忌为下格。']] },
    fanshui: { summary: '贪狼在子或亥宫守命，泛水桃花，主贪花恋酒、风流多情。', quotes: [[ZW_GOULV, '贪狼居子乃为泛水桃花，天刑遭贪必主风流刑杖。']], aliases: ['犯水桃花'] },
    fanbei: { summary: '太阳在戌亥子、太阴在辰巳午，日月都失辉，又照命宫，主劳心费力。已成日月藏辉的不重复标。', quotes: [[ZW_TAIWEI, '日月最嫌反背，禄马最喜交驰。']] },

    shapolang: { summary: '七杀、破军、贪狼之一坐命，三星在三方四正会齐，主变动开创、大起大落。' },
    kongming: { summary: '命宫没有十四主星，借对宫迁移的主星来看，主性情随环境而变。' },
    yangliang: { summary: '太阳、天梁、文昌与禄存或化禄会于命宫三方四正，主利考试功名。' },
    xiongsu: { summary: '廉贞在寅或申宫守命，不见擎羊陀罗火铃四煞，主正直有为。' },
    jixiang: { summary: '紫微在午宫守命，不见四煞，帝星居离明之位，主尊贵。' },
    yingxing: { summary: '破军在子或午宫守命，入庙，主开创有成。' },
    shouxing: { summary: '天梁在午宫守命，入庙，主长寿清显。' },
    lingtan: { summary: '贪狼与铃星同守命宫，主横发武贵。' },
    zuoyou: { summary: '左辅、右弼同守命宫（命宫无紫微），主人缘助力。' },
    kuiyuejia: { summary: '天魁、天钺分居命宫两邻相夹，主多贵人。' },
    zuoyoujia: { summary: '左辅、右弼分居命宫两邻相夹（命宫无紫微），主多助力。' },
    changqujia: { summary: '文昌、文曲分居命宫两邻相夹，主文采聪慧。' },
    yangtuoji: { summary: '生年化忌星守命，擎羊、陀罗分居两邻相夹，主困顿是非。' },
    huolingjia: { summary: '火星、铃星分居命宫两邻相夹，主急躁多灾。' },
    kongjiejia: { summary: '地空、地劫分居命宫两邻相夹，主空耗破财。' },
};

const TONE = { good: ['吉', 'auspicious'], mixed: ['中', 'neutral'], bad: ['凶', 'inauspicious'] } as const;
const BASIS = { note: '原注', verse: '赋文无注，取通行释义', later: '后世通行，《全书》未载' } as const;

export const ZIWEI_PATTERN_GLOSSARY: GlossaryEntry[] = ZIWEI_PATTERN_CATALOG.map((rule): GlossaryEntry => {
    const data = PATTERNS[rule.key];
    const quotes = data?.quotes ?? [];
    const links = quotes.map(([link]) => link).filter((link, i, all) => all.findIndex((item) => item.chapterId === link.chapterId && item.label === link.label) === i);
    return {
        id: `ziwei-pattern:${rule.key}`,
        category: 'ziwei-pattern',
        categoryLabel: '格局',
        title: rule.name,
        subtitle: `${TONE[rule.tone][0]} · ${rule.source.replace('全书·', '')} · ${BASIS[rule.basis]}`,
        aliases: data?.aliases,
        nature: TONE[rule.tone][1],
        summary: data?.summary ?? '',
        focusHint: rule.basis === 'later' ? '后世格局，宜与《全书》所载格局分开看' : '成格还要看整盘与运限，单凭一格不定吉凶',
        blocks: [],
        citations: quotes.map(([link, original]) => ({ source: `《紫微斗数全书·${link.label ? link.label.replace(/（.*$/, '') : link.chapterTitle}》`, original, bookLink: link })),
        bookLinks: links,
    };
});
