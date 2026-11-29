import React from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, SvgXml, Text as SvgText } from 'react-native-svg';
import type { ClassicDiagram } from '../data/classics';
import { ZIWEI_BOARD_SLOTS } from '../features/ziwei/board/layout';
import type { ResultPalette } from '../theme/result-palette';

const CELL = 108;
const WIDTH = 4 * CELL;
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';

function cellLines(value: string): string[] {
    const lines: string[] = [];
    let current = '';
    const words = value.split(/\s+|(?=（)/u).flatMap(term => term.match(/.{1,6}/gu) ?? []);
    for (const word of words) {
        if (current && (current + ' ' + word).length > 6) {
            lines.push(current);
            current = '';
        }
        current = current ? current + ' ' + word : word;
    }
    if (current) lines.push(current);
    return lines;
}

export default function ClassicDiagramView({ diagram, title, palette, large }: {
    diagram: ClassicDiagram;
    title: string;
    palette: ResultPalette;
    large: boolean;
}) {
    const { width: windowWidth } = useWindowDimensions();
    if (diagram.kind === 'drawing') {
        return (
            <View style={[styles.figure, { maxWidth: 480, aspectRatio: diagram.width / diagram.height }]}
                accessible accessibilityRole="image" accessibilityLabel={title}>
                <SvgXml xml={diagram.xml} width="100%" height="100%" color={palette.ink} />
            </View>
        );
    }

    const cells = ZIWEI_BOARD_SLOTS.map(({ row, col, branchSlotIndex }) => {
        const branch = BRANCHES[branchSlotIndex];
        const mark = diagram.smallPrint?.[branch];
        const markScale = mark ? Math.min(2.2, (CELL - 16) / mark.width, 38 / mark.height) : 0;
        return { row, col, branch, lines: cellLines(diagram.cells[branch] ?? ''), mark, markScale };
    });
    const rowHeight = Math.max(82, ...cells.map(c => 38 + c.lines.length * 18 + (c.mark?.height ?? 0) * c.markScale));
    const height = rowHeight * 4;
    // 连线贴近中宫，给外围格内的星名和干支留出空间。
    const anchors = new Map(cells.map(c => [c.branch, {
        x: c.col === 0 ? CELL - 5 : c.col === 3 ? 3 * CELL + 5 : (c.col + 0.5) * CELL,
        y: c.row === 0 ? rowHeight - 5 : c.row === 3 ? 3 * rowHeight + 5 : (c.row + 0.5) * rowHeight,
    }]));
    const notes = (diagram.center ?? '').split('\n').filter(Boolean);
    const description = Object.entries(diagram.cells).map(([b, v]) => b + '宫，' + v).join('。');
    const connections = diagram.links?.map(([a, b, kind]) =>
        a + (kind.includes('arrow') ? '指向' : '连接') + b + (kind.startsWith('dash') ? '（虚线）' : '')
    ).join('，') ?? '';

    const expand = large && windowWidth < 600;
    const board = (
        <View style={{ width: expand ? 560 : '100%', aspectRatio: WIDTH / height }} accessible accessibilityRole="image"
            accessibilityLabel={[title, ...notes, description, connections].filter(Boolean).join('。')}>
            <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${height}`}>
                <Rect x={1} y={1} width={WIDTH - 2} height={height - 2} fill={palette.card} stroke={palette.rule} />
                {cells.map(c => <Rect key={c.branch} x={c.col * CELL + 1} y={c.row * rowHeight + 1}
                    width={CELL - 2} height={rowHeight - 2} fill={palette.card} stroke={palette.rule} />)}
                {diagram.links?.map(([a, b, kind]) => {
                    const from = anchors.get(a);
                    const to = anchors.get(b);
                    if (!from || !to) return null;
                    const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
                    return (
                        <G key={a + b}>
                            <Line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={palette.vermilion}
                                strokeWidth={1.8} strokeDasharray={kind.startsWith('dash') ? '5 4' : undefined} />
                            <Circle cx={from.x} cy={from.y} r={2.7} fill={palette.vermilion} />
                            {kind.includes('arrow') ? (
                                <Polygon points="0,0 -8,-3.5 -8,3.5" fill={palette.vermilion}
                                    transform={`translate(${to.x} ${to.y}) rotate(${angle})`} />
                            ) : <Circle cx={to.x} cy={to.y} r={2.7} fill={palette.vermilion} />}
                        </G>
                    );
                })}
                {cells.map(c => (
                    <G key={c.branch}>
                        {c.lines.map((line, i) => <SvgText key={i} x={c.col * CELL + 8} y={c.row * rowHeight + 21 + i * 18}
                            fontSize={15} fill={palette.ink}>{line}</SvgText>)}
                        {c.mark && <Path d={c.mark.path} fill={palette.ink} fillRule="evenodd"
                            transform={`translate(${c.col * CELL + 8} ${c.row * rowHeight + 9 + c.lines.length * 18}) scale(${c.markScale})`} />}
                        <SvgText x={(c.col + 1) * CELL - 8} y={(c.row + 1) * rowHeight - 8} textAnchor="end"
                            fill={palette.gold} fontWeight="bold" fontSize={14}>{c.branch}</SvgText>
                    </G>
                ))}
                {notes.map((line, i) => (
                    <SvgText key={i} x={WIDTH / 2} y={height / 2 + (i - (notes.length - 1) / 2) * 21 + 5}
                        textAnchor="middle" fill={palette.heading} fontSize={13}>{line}</SvgText>
                ))}
            </Svg>
        </View>
    );
    return (
        <View style={styles.figure}>
            <Text style={[styles.caption, { color: palette.heading }]}>{title}</Text>
            {expand ? <ScrollView horizontal nestedScrollEnabled>{board}</ScrollView> : board}
        </View>
    );
}

const styles = StyleSheet.create({
    figure: { alignSelf: 'center', width: '100%', maxWidth: 640, marginBottom: 20 },
    caption: { fontSize: 15, lineHeight: 22, fontWeight: '600', marginBottom: 8 },
});
