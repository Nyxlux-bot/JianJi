import type { GlossaryClassicBookLink } from './types';

/** 奇门各词条共用的书阁章节：《奇门遁甲秘笈大全》，章号对应 classics/index.json */
export const QM = (n: string, chapterTitle: string, label?: string): GlossaryClassicBookLink => ({
    bookId: 'qimendunjiamijidaquan',
    bookTitle: '奇门遁甲秘笈大全',
    chapterId: `qimendunjiamijidaquan-${n}`,
    chapterTitle,
    ...(label ? { label } : {}),
});

export const QM_ZONGXU = QM('001', '总序');
export const QM_YANBO = QM('002', '烟波钓叟歌');
export const QM_ZONGYAO = QM('003', '奇门总要诀');
export const QM_HUANGHEI = QM('006', '十二黄黑道日时歌', '星神配属与旬空驿马（十二黄黑道章内）');
export const QM_KEYING = QM('007', '十干尅应诀');
export const QM_JIUSHEN = QM('031', '九神主论章');
export const QM_ZHUKE = QM('033', '奇门主客占验论');
export const QM_POMU = QM('065', '三奇八门', '门迫歌 · 三奇入墓歌（三奇八门章内）');
