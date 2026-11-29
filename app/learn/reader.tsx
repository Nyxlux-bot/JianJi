/**
 * 典籍阅读：宋体正文、字号三档、底部目录、上一篇 / 下一篇；读到的篇和位置存本机，再打开这部书时接着读。
 * 目录随包内置，正文打开时才读入。
 * preview=1 是查典模式：从术语弹窗临时翻来，不动案头续读（lastBookId 与这部书的进度），只记字号；
 * q 是引文开头，进来时定位到引文所在段并淡金标出。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import SheetModal from '../../src/components/SheetModal';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import ClassicDiagramView from '../../src/components/ClassicDiagramView';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import StatusBarDecor from '../../src/components/StatusBarDecor';
import { BackIcon, ChevronRightIcon } from '../../src/components/Icons';
import { getClassicBookMeta, loadClassicChapters, type ClassicChapter } from '../../src/data/classics';
import { loadReadingState, saveReadingState, type ReadingState } from '../../src/services/reading-progress';
import { findQuoteParagraphRange } from '../../src/core/glossary/quote-match';
import { buildResultPalette, type ResultPalette } from '../../src/theme/result-palette';
import { useTheme } from '../../src/theme/ThemeContext';

const SERIF = Platform.select({ ios: 'Songti SC', android: 'serif', default: 'serif' });
const SIZES = [
    { size: 16, lineHeight: 30, baihuaSize: 14.5, baihuaLineHeight: 25, tableSize: 13, tableLineHeight: 20, label: '小' },
    { size: 18, lineHeight: 34, baihuaSize: 16, baihuaLineHeight: 28, tableSize: 14.5, tableLineHeight: 22, label: '中' },
    { size: 20, lineHeight: 38, baihuaSize: 17.5, baihuaLineHeight: 31, tableSize: 16, tableLineHeight: 25, label: '大' },
];
const TOC_ROW = 44;
const BAIHUA_PREFIX = '【白话】';
const SUBHEADING_RE = /^【([^】]{1,36})】$/;
const TABLE_SEP_RE = /^\|[\s:|-]+\|$/;
const FIGURE_RE = /^!\[([^\]]+)\]\(([a-z0-9-]+)\)$/;

type FontSpec = (typeof SIZES)[number];
type QuoteRange = { start: number; end: number };
type ReaderBlock =
    | { kind: 'quote'; key: string; start: number; paragraphs: string[] }
    | { kind: 'subheading'; key: string; title: string }
    | { kind: 'baihua'; key: string; paragraphs: string[] }
    | { kind: 'table'; key: string; rows: string[][] }
    | { kind: 'paragraph'; key: string; text: string };

function isPipeRow(line: string): boolean {
    const trimmed = line.trim();
    return trimmed.length >= 3 && trimmed.startsWith('|') && trimmed.endsWith('|');
}

function parsePipeCells(line: string): string[] {
    return line.trim().slice(1, -1).split('|').map((cell) => cell.trim());
}

/** 估算表格单元格显示宽度（全角字计 1，半角/数字/标点计 0.58），用于同列跨行对齐 */
function measureVisualUnits(text: string): number {
    let units = 0;
    for (const ch of text) {
        units += ch.charCodeAt(0) > 0x2e7f ? 1 : 0.58;
    }
    return units;
}

/** 引文框只显示纯文字：去掉【白话】前缀，表格行改成空格分隔、分隔线不显示，图示行换成图名 */
function plainQuoteText(text: string): string {
    const trimmed = text.trim();
    if (TABLE_SEP_RE.test(trimmed)) return '';
    if (isPipeRow(trimmed)) return parsePipeCells(trimmed).join('　');
    const figure = FIGURE_RE.exec(trimmed);
    if (figure) return `〔${figure[1]}〕`;
    return trimmed.startsWith(BAIHUA_PREFIX) ? trimmed.slice(BAIHUA_PREFIX.length).trimStart() : text;
}

/** 将段落列表组织为阅读块：保留与 paragraphs 完全一致的索引边界，绝不破坏查典 quoteRange 定位 */
function buildReaderBlocks(paragraphs: string[], quoteRange: QuoteRange | null, chapterId: string, query?: string): ReaderBlock[] {
    const blocks: ReaderBlock[] = [];
    const appendSlice = (from: number, to: number) => {
        let i = from;
        while (i < to) {
            const raw = paragraphs[i];
            const trimmed = raw.trim();
            // 1. 连续多行 | ... | 合并为古典细线表格（单行 | ... | 不成表，兼容《悟真篇》等古本原字）
            if (isPipeRow(trimmed)) {
                let end = i + 1;
                while (end < to && isPipeRow(paragraphs[end])) end++;
                if (end - i >= 2) {
                    const parsedRows = paragraphs
                        .slice(i, end)
                        .filter((line) => !TABLE_SEP_RE.test(line.trim()))
                        .map(parsePipeCells);
                    // 表头加分隔线只剩一行时也按表画，分隔线不当正文
                    if (parsedRows.length >= 1) {
                        const colCount = Math.max(...parsedRows.map((row) => row.length));
                        const normalizedRows = parsedRows.map((row) => (
                            row.length < colCount ? [...row, ...Array(colCount - row.length).fill('')] : row
                        ));
                        blocks.push({ kind: 'table', key: `table-${i}`, rows: normalizedRows });
                        i = end;
                        continue;
                    }
                }
            }
            // 2. 连续【白话】段落归为同一导读引用块，去前缀、不加首行全角缩进
            if (trimmed.startsWith(BAIHUA_PREFIX)) {
                const start = i;
                const items: string[] = [];
                while (i < to && paragraphs[i].trim().startsWith(BAIHUA_PREFIX)) {
                    const body = paragraphs[i].trim().slice(BAIHUA_PREFIX.length).trimStart();
                    if (body) items.push(body);
                    i++;
                }
                if (items.length > 0) {
                    blocks.push({ kind: 'baihua', key: `baihua-${start}`, paragraphs: items });
                }
                continue;
            }
            // 3. 篇内小标题：整行【...】（非【白话】）
            const headingMatch = SUBHEADING_RE.exec(trimmed);
            if (headingMatch && headingMatch[1] !== '白话') {
                blocks.push({ kind: 'subheading', key: `sub-${i}`, title: headingMatch[1] });
                i++;
                continue;
            }
            // 4. 普通古籍正文段落
            blocks.push({ kind: 'paragraph', key: `p-${i}`, text: raw });
            i++;
        }
    };

    if (!quoteRange) {
        appendSlice(0, paragraphs.length);
        return blocks;
    }
    appendSlice(0, quoteRange.start);
    blocks.push({
        kind: 'quote',
        key: `quote-${chapterId}-${quoteRange.start}-${query ?? ''}`,
        start: quoteRange.start,
        paragraphs: paragraphs.slice(quoteRange.start, quoteRange.end + 1).map(plainQuoteText).filter(Boolean),
    });
    appendSlice(quoteRange.end + 1, paragraphs.length);
    return blocks;
}

/** 古典细线表格卡片：首行淡金表头、斑马纹细线分隔、按列宽跨行对齐并支持横向滚动与三档字号缩放 */
function ReaderTable({ rows, font, styles }: { rows: string[][]; font: FontSpec; styles: Styles }) {
    const colSpecs = useMemo(() => {
        const colCount = rows[0]?.length ?? 0;
        const padX = 20;
        const minW = Math.round(font.tableSize * 2.4) + padX;
        const maxEm = colCount <= 3 ? 15 : 10.5;
        const maxW = Math.round(font.tableSize * maxEm) + padX;
        return Array.from({ length: colCount }, (_, colIndex) => {
            let maxUnits = 0;
            for (const row of rows) {
                const units = measureVisualUnits(row[colIndex] ?? '');
                if (units > maxUnits) maxUnits = units;
            }
            const width = Math.max(minW, Math.min(maxW, Math.ceil(maxUnits * font.tableSize * 1.08) + padX));
            const centered = colCount >= 4 && maxUnits <= 2.6;
            return { width, centered };
        });
    }, [rows, font.tableSize]);

    const colCount = colSpecs.length;
    return (
        <View style={styles.tableCard}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator
                nestedScrollEnabled
                contentContainerStyle={styles.tableScrollContent}
            >
                <View style={[styles.tableInner, { width: colSpecs.reduce((sum, col) => sum + col.width, 0) }]}>
                    {rows.map((row, rowIndex) => {
                        const isHead = rowIndex === 0;
                        const isStripe = rowIndex > 0 && rowIndex % 2 === 0;
                        return (
                            <View
                                key={rowIndex}
                                style={[
                                    styles.tableRow,
                                    isHead ? styles.tableHeadRow : isStripe && styles.tableStripeRow,
                                    rowIndex === rows.length - 1 && styles.tableRowLast,
                                ]}
                            >
                                {row.map((cell, colIndex) => {
                                    const spec = colSpecs[colIndex];
                                    const isLead = !isHead && colIndex === 0 && colCount >= 2 && spec.width <= Math.round(font.tableSize * 9) + 20;
                                    return (
                                        <View
                                            key={colIndex}
                                            style={[
                                                styles.tableCell,
                                                colIndex > 0 && styles.tableCellBorder,
                                                { flexBasis: spec.width, minWidth: spec.width, flexGrow: spec.width, flexShrink: 0 },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    isHead ? styles.tableHeadText : styles.tableCellText,
                                                    isLead && styles.tableCellLead,
                                                    (isHead || spec.centered) && styles.tableCellCenter,
                                                    { fontSize: font.tableSize, lineHeight: font.tableLineHeight },
                                                ]}
                                            >
                                                {cell}
                                            </Text>
                                        </View>
                                    );
                                })}
                            </View>
                        );
                    })}
                </View>
            </ScrollView>
        </View>
    );
}

export default function ReaderPage() {
    const { Colors } = useTheme();
    const insets = useSafeAreaInsets();
    const palette = useMemo(() => buildResultPalette(Colors), [Colors]);
    const styles = useMemo(() => makeStyles(palette), [palette]);
    const params = useLocalSearchParams<{ book?: string; chapter?: string; preview?: string; q?: string; from?: string }>();
    const preview = params.preview === '1';
    const book = useMemo(() => getClassicBookMeta(params.book || ''), [params.book]);
    const [texts, setTexts] = useState<ClassicChapter[] | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [chapterId, setChapterId] = useState<string | null>(null);
    const [fontSize, setFontSize] = useState(1);
    const [tocOpen, setTocOpen] = useState(false);
    const stateRef = useRef<ReadingState | null>(null);
    const scrollRef = useRef<ScrollViewInstance>(null);
    const restoreRef = useRef(0);
    const viewHeight = useRef(0);

    useEffect(() => {
        if (!book) return;
        let alive = true;
        setTexts(null);
        setLoadFailed(false);
        loadClassicChapters(book.id)
            .then((chapters) => { if (alive) setTexts(chapters); })
            .catch(() => { if (alive) setLoadFailed(true); });
        return () => { alive = false; };
    }, [book]);

    // 读入进度：没指定篇就接着上次读到的篇，同一篇恢复到上次位置
    useEffect(() => {
        if (!book) return;
        loadReadingState().then((state) => {
            stateRef.current = state;
            setFontSize(state.fontSize);
            const saved = state.books[book.id];
            const target = params.chapter || saved?.chapterId || book.chapters[0]?.id || null;
            // 查典模式直接定位引文，不接续上次读到的位置
            restoreRef.current = !preview && saved && saved.chapterId === target ? saved.progress : 0;
            setChapterId(target);
        });
    }, [book, params.chapter, preview]);

    const index = book && chapterId ? book.chapters.findIndex((item) => item.id === chapterId) : -1;
    const chapter = index >= 0 ? texts?.[index] : undefined;
    const paragraphs = useMemo(() => (chapter ? chapter.text.split('\n').filter(Boolean) : []), [chapter]);
    const quoteRange = useMemo(() => {
        if (!preview || !params.q || !book || chapter?.id !== params.chapter) return null;
        return findQuoteParagraphRange(paragraphs, params.q, book.id);
    }, [preview, params.q, params.chapter, book, chapter?.id, paragraphs]);
    const blocks = useMemo(
        () => (chapter ? buildReaderBlocks(paragraphs, quoteRange, chapter.id, params.q) : []),
        [paragraphs, quoteRange, chapter, params.q],
    );
    const quoteScrolled = useRef(false);
    useEffect(() => {
        quoteScrolled.current = false;
    }, [book?.id, params.chapter, params.q]);
    const scrollToQuote = (y: number) => {
        if (quoteScrolled.current) return;
        quoteScrolled.current = true;
        setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, y - 40), animated: false }), 0);
    };
    const progressRef = useRef(0);
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const save = (progress: number, nextFont = fontSize) => {
        clearTimeout(saveTimerRef.current);
        if (!book || !chapter || !stateRef.current) return;
        if (preview) {
            // 查典不算在读：案头续读和这部书的进度原样留着，只记字号
            if (nextFont === stateRef.current.fontSize) return;
            const next: ReadingState = { ...stateRef.current, fontSize: nextFont };
            stateRef.current = next;
            saveReadingState(next);
            return;
        }
        const next: ReadingState = {
            ...stateRef.current,
            lastBookId: book.id,
            fontSize: nextFont,
            books: { ...stateRef.current.books, [book.id]: { chapterId: chapter.id, progress } },
        };
        stateRef.current = next;
        saveReadingState(next);
    };
    const saveRef = useRef(save);
    saveRef.current = save;

    // 换篇时记下「读到这一篇」；离开页面时记下读到的位置
    useEffect(() => {
        progressRef.current = restoreRef.current;
        if (chapter && stateRef.current) save(restoreRef.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chapter?.id]);
    useEffect(() => {
        const flush = () => saveRef.current(progressRef.current);
        if (Platform.OS === 'web') window.addEventListener('pagehide', flush);
        return () => {
            if (Platform.OS === 'web') window.removeEventListener('pagehide', flush);
            flush();
        };
    }, []);

    // Web 没有拖动结束事件，停滚后合并保存；刷新或换篇时立即保存。
    const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        const room = contentSize.height - layoutMeasurement.height;
        progressRef.current = room > 0 ? Math.min(1, Math.max(0, contentOffset.y / room)) : 1;
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => saveRef.current(progressRef.current), 250);
    };
    const onScrollEnd = () => save(progressRef.current);

    // 恢复上次位置：视口高度和正文高度都量到后按比例滚过去，只做一次
    const contentHeight = useRef(0);
    const tryRestore = () => {
        const room = contentHeight.current - viewHeight.current;
        if (restoreRef.current <= 0 || viewHeight.current <= 0 || room <= 0) return;
        const y = restoreRef.current * room;
        restoreRef.current = 0;
        setTimeout(() => scrollRef.current?.scrollTo({ y, animated: false }), 0);
    };

    const openChapter = (target: number) => {
        if (!book || target < 0 || target >= book.chapters.length) return;
        save(progressRef.current);
        restoreRef.current = 0;
        setTocOpen(false);
        setChapterId(book.chapters[target].id);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    };

    const cycleFont = () => {
        const next = (fontSize + 1) % SIZES.length;
        setFontSize(next);
        save(progressRef.current, next);
    };

    if (!book || !chapter) {
        return (
            <View style={styles.container}>
                <StatusBarDecor />
                <View style={styles.topBar}>
                    <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="返回">
                        <BackIcon size={22} color={palette.ink} />
                    </Pressable>
                    {book ? <Text style={styles.bookTitle} numberOfLines={1}>{book.title}</Text> : null}
                    {book ? <View style={styles.iconBtn} /> : null}
                </View>
                <Text style={styles.missing}>{!book ? '没有找到这本书' : loadFailed ? '这部书没能打开，返回后再试一次' : '正在展开…'}</Text>
            </View>
        );
    }

    const prev = index > 0 ? book.chapters[index - 1].title : '';
    const next = index < book.chapters.length - 1 ? book.chapters[index + 1].title : '';
    const font = SIZES[fontSize] || SIZES[1];

    return (
        <View style={styles.container}>
            <StatusBarDecor />
            <View style={styles.topBar}>
                <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="返回">
                    <BackIcon size={22} color={palette.ink} />
                </Pressable>
                <View style={styles.titleWrap}>
                    <Text style={styles.bookTitleInline} numberOfLines={1}>{book.title}</Text>
                    {preview ? <Text style={styles.previewTag}>查典</Text> : null}
                </View>
                <Pressable onPress={cycleFont} style={({ pressed }) => [styles.iconBtn, styles.fontBtn, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`字号：${font.label}，点按切换`}>
                    <Text style={styles.fontSmall}>A</Text>
                    <Text style={styles.fontBig}>a</Text>
                </Pressable>
                <Pressable onPress={() => setTocOpen(true)} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="目录">
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                        <Path d="M8 6h12M8 12h12M8 18h12" stroke={palette.ink} strokeWidth={1.8} strokeLinecap="round" />
                        <Circle cx={4} cy={6} r={1.2} fill={palette.ink} />
                        <Circle cx={4} cy={12} r={1.2} fill={palette.ink} />
                        <Circle cx={4} cy={18} r={1.2} fill={palette.ink} />
                    </Svg>
                </Pressable>
            </View>

            {preview ? (
                <View style={styles.previewStrip}>
                    <Text style={styles.previewStripText}>查典模式 · 不计入案头续读</Text>
                    <Pressable onPress={() => router.back()} style={styles.previewBack} accessibilityRole="button" accessibilityLabel="返回原页">
                        <Text style={styles.previewBackText}>返回</Text>
                    </Pressable>
                </View>
            ) : null}

            <ScrollView
                ref={scrollRef}
                style={styles.flex}
                contentContainerStyle={styles.page}
                onLayout={(event) => { viewHeight.current = event.nativeEvent.layout.height; tryRestore(); }}
                onContentSizeChange={(_, height) => { contentHeight.current = height; tryRestore(); }}
                onScroll={onScroll}
                onScrollEndDrag={onScrollEnd}
                onMomentumScrollEnd={onScrollEnd}
                scrollEventThrottle={64}
            >
                <Text style={styles.chapterMeta}>{book.dynasty} · {book.author} · 第 {index + 1} 篇 / {book.chapters.length}{chapter.volume ? ` · ${chapter.volume}` : ''}</Text>
                <Text style={styles.chapterTitle}>{chapter.title}</Text>
                <View style={styles.ornament}>
                    <View style={styles.ornamentLine} />
                    <View style={styles.ornamentDiamond} />
                    <View style={styles.ornamentLine} />
                </View>
                {blocks.map((block, blockIndex) => {
                    if (block.kind === 'quote') {
                        return (
                            <View key={block.key} onLayout={(event) => scrollToQuote(event.nativeEvent.layout.y)}>
                                <Text style={styles.quoteCaption}>{params.from ? `「${params.from}」释义所引` : '释义所引'}</Text>
                                <View style={styles.quoteBox}>
                                    {block.paragraphs.map((text, offset) => (
                                        <Text
                                            key={block.start + offset}
                                            style={[
                                                styles.paragraph,
                                                offset === block.paragraphs.length - 1 && styles.quoteParagraphLast,
                                                { fontSize: font.size, lineHeight: font.lineHeight },
                                            ]}
                                        >
                                            {'　　'}{text}
                                        </Text>
                                    ))}
                                </View>
                            </View>
                        );
                    }
                    if (block.kind === 'subheading') {
                        return (
                            <View key={block.key} style={[styles.subheadingRow, blockIndex === 0 && styles.subheadingFirst]}>
                                <View style={styles.subheadingBar} />
                                <Text
                                    style={[
                                        styles.subheadingText,
                                        { fontSize: font.size, lineHeight: Math.round(font.size * 1.55) },
                                    ]}
                                >
                                    {block.title}
                                </Text>
                            </View>
                        );
                    }
                    if (block.kind === 'baihua') {
                        return (
                            <View key={block.key} style={styles.baihuaBox}>
                                <View style={styles.baihuaTag}>
                                    <Text style={styles.baihuaTagText}>白话</Text>
                                </View>
                                {block.paragraphs.map((body, idx) => (
                                    <Text
                                        key={idx}
                                        style={[
                                            styles.baihuaText,
                                            idx < block.paragraphs.length - 1 && styles.baihuaTextGap,
                                            { fontSize: font.baihuaSize, lineHeight: font.baihuaLineHeight },
                                        ]}
                                    >
                                        {body}
                                    </Text>
                                ))}
                            </View>
                        );
                    }
                    if (block.kind === 'table') {
                        return <ReaderTable key={block.key} rows={block.rows} font={font} styles={styles} />;
                    }
                    const figure = FIGURE_RE.exec(block.text);
                    const diagram = figure && chapter.diagrams?.[figure[2]];
                    if (figure && diagram) {
                        return <ClassicDiagramView key={block.key} diagram={diagram} title={figure[1]} palette={palette} large={fontSize === 2} />;
                    }
                    return (
                        <Text key={block.key} style={[styles.paragraph, { fontSize: font.size, lineHeight: font.lineHeight }]}>
                            {'　　'}{block.text}
                        </Text>
                    );
                })}
            </ScrollView>

            <View style={[styles.pager, { paddingBottom: Math.max(insets.bottom, 8) }]}>
                <Pressable disabled={!prev} onPress={() => openChapter(index - 1)} style={({ pressed }) => [styles.pageBtn, !prev && styles.hidden, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`上一篇 ${prev}`}>
                    <View style={styles.flip}><ChevronRightIcon size={16} color={palette.body} /></View>
                    <Text style={styles.pageBtnText} numberOfLines={1}>{prev}</Text>
                </Pressable>
                <View style={styles.pagerMid}>
                    <Text style={styles.pagerCount}>{index + 1} / {book.chapters.length} 篇</Text>
                    <View style={styles.bar}><View style={[styles.barFill, { width: `${((index + 1) / book.chapters.length) * 100}%` }]} /></View>
                </View>
                <Pressable disabled={!next} onPress={() => openChapter(index + 1)} style={({ pressed }) => [styles.pageBtn, styles.pageBtnRight, !next && styles.hidden, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`下一篇 ${next}`}>
                    <Text style={styles.pageBtnText} numberOfLines={1}>{next}</Text>
                    <ChevronRightIcon size={16} color={palette.body} />
                </Pressable>
            </View>

            <SheetModal visible={tocOpen} onRequestClose={() => setTocOpen(false)}>
                <View style={styles.sheetWrap}>
                    <Pressable style={styles.backdrop} onPress={() => setTocOpen(false)} accessibilityRole="button" accessibilityLabel="关闭目录" />
                    <View style={[styles.sheet, { paddingBottom: insets.bottom }]}>
                        <View style={styles.grabber} />
                        <View style={styles.sheetHead}>
                            <Text style={styles.sheetTitle}>目录</Text>
                            <Text style={styles.sheetMeta}>{book.chapters.length} 篇 · 约 {(book.charCount / 10000).toFixed(1)} 万字</Text>
                        </View>
                        <Text style={styles.sheetSource}>底本：{book.source.kind}{book.source.note ? ` · ${book.source.note}` : ''}</Text>
                        <FlatList
                            data={book.chapters}
                            keyExtractor={(item) => item.id}
                            initialScrollIndex={Math.max(0, index - 3)}
                            getItemLayout={(_, i) => ({ length: TOC_ROW, offset: TOC_ROW * i, index: i })}
                            contentContainerStyle={styles.tocList}
                            renderItem={({ item, index: i }) => {
                                const on = i === index;
                                return (
                                    <Pressable onPress={() => openChapter(i)} style={({ pressed }) => [styles.tocRow, on && styles.tocRowOn, pressed && styles.pressed]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                                        <Text style={styles.tocNo}>{i + 1}</Text>
                                        <Text style={[styles.tocTitle, on && styles.tocTitleOn]} numberOfLines={1}>{item.title}</Text>
                                        {item.volume ? <Text style={styles.tocVolume} numberOfLines={1}>{item.volume}</Text> : null}
                                        {on ? <View style={styles.tocTag}><Text style={styles.tocTagText}>在读</Text></View> : null}
                                        <Text style={styles.tocChars}>{item.charCount} 字</Text>
                                    </Pressable>
                                );
                            }}
                        />
                    </View>
                </View>
            </SheetModal>
        </View>
    );
}

type Styles = ReturnType<typeof makeStyles>;

const makeStyles = (palette: ResultPalette) => {
    const goldAccent = palette.isLight ? '#8a6312' : palette.gold;
    const tableBorder = palette.isLight ? 'rgba(138, 99, 18, 0.28)' : 'rgba(207, 181, 59, 0.28)';
    const tableGrid = palette.isLight ? 'rgba(138, 99, 18, 0.16)' : 'rgba(255, 255, 255, 0.09)';
    const tableHeadBg = palette.isLight ? 'rgba(243, 232, 208, 0.85)' : 'rgba(207, 181, 59, 0.12)';
    const tableHeadRule = palette.isLight ? 'rgba(138, 99, 18, 0.34)' : 'rgba(207, 181, 59, 0.32)';
    const tableBg = palette.isLight ? 'rgba(255, 252, 245, 0.82)' : 'rgba(26, 25, 22, 0.72)';
    const tableStripeBg = palette.isLight ? 'rgba(138, 99, 18, 0.04)' : 'rgba(255, 255, 255, 0.028)';
    const baihuaBar = palette.isLight ? 'rgba(168, 119, 24, 0.72)' : 'rgba(207, 181, 59, 0.56)';
    const baihuaBg = palette.isLight ? 'rgba(243, 234, 214, 0.52)' : 'rgba(255, 255, 255, 0.036)';
    const baihuaTagBg = palette.isLight ? 'rgba(255, 251, 243, 0.88)' : 'rgba(207, 181, 59, 0.09)';
    const baihuaTagBorder = palette.isLight ? 'rgba(138, 99, 18, 0.28)' : 'rgba(207, 181, 59, 0.30)';
    const baihuaInk = palette.isLight ? '#5a4d3c' : '#C2BCB0';
    const bodyInk = palette.isLight ? '#3a3127' : '#E6E0D2';

    return StyleSheet.create({
    container: { flex: 1, backgroundColor: 'transparent' },
    flex: { flex: 1 },
    pressed: { opacity: 0.7 },
    hidden: { opacity: 0 },
    topBar: {
        height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4,
        backgroundColor: palette.card, borderBottomWidth: 1, borderBottomColor: palette.hairline,
    },
    iconBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
    bookTitle: { flex: 1, textAlign: 'center', fontFamily: SERIF, fontSize: 16, fontWeight: '700', letterSpacing: 2, color: palette.heading },
    titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    bookTitleInline: { flexShrink: 1, fontFamily: SERIF, fontSize: 16, fontWeight: '700', letterSpacing: 2, color: palette.heading },
    previewTag: { paddingHorizontal: 6, borderRadius: 4, overflow: 'hidden', fontSize: 11, lineHeight: 17, letterSpacing: 1, color: palette.gold, backgroundColor: palette.goldSoft },
    previewStrip: {
        minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16,
        backgroundColor: palette.isLight ? palette.raised : palette.surface, borderBottomWidth: 1, borderBottomColor: palette.hairline,
    },
    previewStripText: { flex: 1, fontSize: 12, lineHeight: 17, color: palette.muted },
    previewBack: { minHeight: 36, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
    previewBackText: { fontSize: 12, color: palette.gold },
    quoteCaption: { marginBottom: 6, fontSize: 11.5, lineHeight: 16, letterSpacing: 1, color: palette.gold },
    quoteBox: { marginHorizontal: -10, marginBottom: 16, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, overflow: 'hidden', backgroundColor: palette.dayTint },
    quoteParagraphLast: { marginBottom: 0 },
    fontBtn: { flexDirection: 'row', alignItems: 'baseline', paddingTop: 10 },
    fontSmall: { fontFamily: SERIF, fontSize: 12, color: palette.ink },
    fontBig: { fontFamily: SERIF, fontSize: 17, fontWeight: '700', color: palette.ink },
    missing: { padding: 24, textAlign: 'center', fontSize: 14, color: palette.muted },
    page: { paddingHorizontal: 22, paddingTop: 22, paddingBottom: 32 },
    chapterMeta: { fontSize: 12, lineHeight: 16, letterSpacing: 1, color: palette.muted, textAlign: 'center' },
    chapterTitle: { marginTop: 8, fontFamily: SERIF, fontSize: 25, lineHeight: 34, fontWeight: '700', letterSpacing: 3, color: palette.heading, textAlign: 'center' },
    ornament: { width: 160, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginBottom: 20 },
    ornamentLine: { flex: 1, height: 1, backgroundColor: palette.rule },
    ornamentDiamond: { width: 6, height: 6, backgroundColor: palette.vermilion, transform: [{ rotate: '45deg' }] },
    paragraph: { marginBottom: 16, fontFamily: SERIF, letterSpacing: 0.5, color: bodyInk, textAlign: 'justify' },
    subheadingRow: { marginTop: 20, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 9 },
    subheadingFirst: { marginTop: 4 },
    subheadingBar: { width: 3, height: 15, borderRadius: 1.5, backgroundColor: palette.isLight ? palette.vermilion : palette.gold },
    subheadingText: { flex: 1, fontFamily: SERIF, fontWeight: '700', letterSpacing: 1.2, color: palette.heading },
    baihuaBox: {
        marginTop: 2, marginBottom: 18, paddingLeft: 13, paddingRight: 12, paddingVertical: 10,
        borderLeftWidth: 2.5, borderLeftColor: baihuaBar,
        borderTopRightRadius: 8, borderBottomRightRadius: 8,
        backgroundColor: baihuaBg,
    },
    baihuaTag: {
        alignSelf: 'flex-start', marginBottom: 6, paddingHorizontal: 6, paddingVertical: 1,
        borderRadius: 3, borderWidth: 1, borderColor: baihuaTagBorder, backgroundColor: baihuaTagBg,
    },
    baihuaTagText: { fontFamily: SERIF, fontSize: 11, lineHeight: 15, fontWeight: '600', letterSpacing: 2, color: goldAccent },
    baihuaText: { fontFamily: SERIF, letterSpacing: 0.35, color: baihuaInk, textAlign: 'justify' },
    baihuaTextGap: { marginBottom: 8 },
    tableCard: {
        marginTop: 4, marginBottom: 18, borderRadius: 6, overflow: 'hidden',
        borderWidth: 1, borderColor: tableBorder, backgroundColor: tableBg,
    },
    tableScrollContent: { flexGrow: 1 },
    tableInner: { minWidth: '100%' },
    tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: tableGrid },
    tableRowLast: { borderBottomWidth: 0 },
    tableHeadRow: { backgroundColor: tableHeadBg, borderBottomColor: tableHeadRule },
    tableStripeRow: { backgroundColor: tableStripeBg },
    tableCell: { paddingHorizontal: 10, paddingVertical: 7, justifyContent: 'center' },
    tableCellBorder: { borderLeftWidth: 1, borderLeftColor: tableGrid },
    tableHeadText: { fontFamily: SERIF, fontWeight: '700', letterSpacing: 0.5, color: palette.heading },
    tableCellText: { fontFamily: SERIF, letterSpacing: 0.3, color: bodyInk },
    tableCellLead: { fontWeight: '600', color: palette.heading },
    tableCellCenter: { textAlign: 'center' },
    pager: {
        flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, paddingHorizontal: 12,
        backgroundColor: palette.card, borderTopWidth: 1, borderTopColor: palette.hairline,
    },
    pageBtn: { width: 104, height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
    pageBtnRight: { justifyContent: 'flex-end' },
    pageBtnText: { flexShrink: 1, fontSize: 13, color: palette.body },
    flip: { transform: [{ rotate: '180deg' }] },
    pagerMid: { flex: 1, alignItems: 'center', gap: 5 },
    pagerCount: { fontSize: 12, lineHeight: 16, color: palette.muted, fontVariant: ['tabular-nums'] },
    bar: { alignSelf: 'stretch', height: 3, borderRadius: 2, backgroundColor: palette.barTrack, overflow: 'hidden' },
    barFill: { height: '100%', backgroundColor: palette.gold },
    sheetWrap: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    sheet: { height: '68%', borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: palette.card, borderTopWidth: 1, borderColor: palette.cardBorder },
    grabber: { width: 36, height: 4, marginTop: 8, alignSelf: 'center', borderRadius: 2, backgroundColor: palette.rule },
    sheetHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10 },
    sheetTitle: { fontFamily: SERIF, fontSize: 17, lineHeight: 24, fontWeight: '700', color: palette.heading },
    sheetMeta: { fontSize: 12, color: palette.muted },
    sheetSource: { marginTop: -4, marginBottom: 8, paddingHorizontal: 18, fontSize: 11.5, lineHeight: 16, color: palette.muted },
    tocList: { paddingHorizontal: 12, paddingBottom: 24 },
    tocRow: { height: TOC_ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, borderRadius: 10 },
    tocRowOn: { backgroundColor: palette.goldSoft },
    tocNo: { width: 22, fontSize: 12, color: palette.muted, textAlign: 'right', fontVariant: ['tabular-nums'] },
    tocTitle: { flexShrink: 1, fontSize: 14.5, color: palette.ink },
    tocTitleOn: { fontWeight: '700', color: palette.gold },
    tocVolume: { fontSize: 11, color: palette.muted },
    tocTag: { paddingHorizontal: 5, borderRadius: 4, backgroundColor: palette.goldSoft },
    tocTagText: { fontSize: 10.5, lineHeight: 15, color: palette.gold },
    tocChars: { marginLeft: 'auto', fontSize: 11.5, color: palette.muted, fontVariant: ['tabular-nums'] },
    });
};
