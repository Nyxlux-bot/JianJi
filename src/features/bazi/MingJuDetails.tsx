import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRightIcon } from '../../components/Icons';
import { TermInline, TermPress } from '../../components/TermDetailModal';
import WuXingIcon from '../../components/WuXingIcon';
import { NORMAL_STRENGTH_GRADES } from '../../core/bazi-analysis-profile';
import { resolveDecisiveOuterPattern } from '../../core/bazi-outer-patterns';
import type { BaziShufangDetail } from '../../core/bazi-types';
import { resolveBaziTerm, type BaziTermCategory } from '../../core/glossary';
import type { ResultPalette } from '../../theme/result-palette';
import { getGanZhiElement, isWuXingElement } from './wuxing';

export type MingJuTab = '旺衰' | '格局' | '用神' | '调候';
const bands = [...NORMAL_STRENGTH_GRADES].reverse();
const xiangNames: Record<string, string> = { 食: '食神', 官: '正官', 煞: '七杀', 印: '印星', 财: '财星', 煞印: '杀印' };

type Styles = ReturnType<typeof makeStyles>;

function DefinitionLink({ term, category, context, styles }: {
    term: string; category: BaziTermCategory; context: string; styles: Styles;
}) {
    const entry = resolveBaziTerm(term, category);
    if (!entry) return null;
    return (
        <TermPress entry={entry} context={context} innerStyle={styles.link}>
            <Text style={styles.linkText}>{term} · 释义</Text>
            <ChevronRightIcon size={12} color={styles.linkText.color} />
        </TermPress>
    );
}

function StrengthSection({ detail, palette, styles }: { detail: BaziShufangDetail; palette: ResultPalette; styles: Styles }) {
    const [expanded, setExpanded] = useState(true);
    const { strengthGrade, strengthBasis, samePartyPercent } = detail;
    if (!strengthGrade) return <Text style={styles.body}>日主或月令资料不足，暂无法判定旺衰。</Text>;
    const selected = bands.findIndex((band) => band.grade === strengthGrade);
    const band = bands[selected];
    // 百分比已取整，档位由引擎用原始比例判定，指针须留在实际档内。
    const nextRatio = bands[selected + 1]?.minRatio ?? 1;
    const within = band ? Math.max(0, Math.min(1, (samePartyPercent / 100 - band.minRatio) / (nextRatio - band.minRatio))) : 0;
    return (
        <>
            <View style={styles.headingRow}>
                <Text style={styles.label}>旺衰依据</Text>
                <DefinitionLink term={strengthGrade} category="bazi-strength" context={`本盘 · 同党 ${samePartyPercent}%`} styles={styles} />
            </View>
            <View style={styles.strengthRow}>
                <Text style={styles.label}>同党 <Text style={styles.value}>{samePartyPercent}%</Text></Text>
                {band ? (
                    <View style={styles.scale}>
                        {bands.map(({ grade }, i) => (
                            <View key={grade} style={styles.column}>
                                <View style={[styles.band, { backgroundColor: i === selected ? palette.partySame : palette.partyDiff }]}>
                                    {i === selected ? <View style={[styles.pointer, { left: `${within * 100}%` }]} /> : null}
                                </View>
                                <Text style={[styles.tick, i === selected && styles.activeTick]}>{grade}</Text>
                            </View>
                        ))}
                    </View>
                ) : <Text style={styles.value}>{strengthGrade}</Text>}
            </View>
            {expanded && strengthBasis.length > 0 && (
                <View style={styles.basis}>
                    {strengthBasis.map((line) => (
                        <View key={line} style={styles.bulletRow}>
                            <View style={styles.dot} /><Text style={[styles.body, styles.flex]}>{line}</Text>
                        </View>
                    ))}
                </View>
            )}
            {strengthBasis.length > 0 && (
                <Pressable onPress={() => setExpanded(!expanded)} accessibilityRole="button" accessibilityState={{ expanded }} aria-expanded={expanded} hitSlop={4} style={styles.toggle}>
                    <Text style={styles.linkText}>{expanded ? '收起依据' : `展开依据（${strengthBasis.length} 条）`}</Text>
                    <View style={{ transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}><ChevronRightIcon size={12} color={palette.gold} /></View>
                </Pressable>
            )}
        </>
    );
}

function GodValue({ value, palette, styles }: { value: string; palette: ResultPalette; styles: Styles }) {
    const match = /^(.+)（([木火土金水、]+)）$/.exec(value);
    if (!match) return <Text style={styles.body}>{value}</Text>;
    return (
        <View style={styles.tokens}>
            {match[2].split('、').filter(isWuXingElement).map((element) => (
                <View key={element} style={styles.token}>
                    <WuXingIcon element={element} size={16} />
                    <Text style={[styles.tokenName, { color: palette.element[element] }]}>{element}</Text>
                </View>
            ))}
            <Text style={styles.note}>{match[1]}</Text>
        </View>
    );
}

export default function MingJuDetails({ tab, detail, monthBranch, palette }: {
    tab: MingJuTab; detail: BaziShufangDetail; monthBranch: string; palette: ResultPalette;
}) {
    const styles = useMemo(() => makeStyles(palette), [palette]);
    const { mainPattern, combinedPattern, usefulGods, tiaoHou, outerPatterns } = detail;
    const decisive = resolveDecisiveOuterPattern(outerPatterns, detail.strengthGrade);
    const hasNamedOuter = Boolean(decisive) || outerPatterns.some((p) => p.name === '五行俱足格');
    const stateColor = mainPattern.state === '成格' ? palette.positive : mainPattern.state === '败格' ? palette.negative : palette.gold;
    const xiang = mainPattern.xiangShen.map((name) => xiangNames[name] ?? name).join('、');
    return (
        <>
            <View style={[styles.section, tab === '格局' && styles.patternSpacing]}>
                {tab === '旺衰' && <StrengthSection detail={detail} palette={palette} styles={styles} />}
                {tab === '格局' && (
                    <>
                        <View style={styles.headingRow}>
                            <Text style={styles.label}>格局成败</Text>
                            <DefinitionLink term={mainPattern.state} category="bazi-pattern" context={xiang ? `${mainPattern.name} · 相神 ${xiang}` : mainPattern.name} styles={styles} />
                        </View>
                        <View style={styles.tokens}>
                            <Text style={[styles.value, { color: stateColor }]}>{mainPattern.state}</Text>
                            {xiang ? (
                                <Text style={styles.note}><TermInline entry={resolveBaziTerm('相神', 'bazi-pattern')} context={mainPattern.name}>相神</TermInline>
                                    {' '}{xiang}
                                </Text>
                            ) : null}
                        </View>
                        {combinedPattern ? (
                            <Text style={styles.note}><TermInline entry={resolveBaziTerm('会局兼格', 'bazi-pattern')} context={combinedPattern}>会局兼格</TermInline>
                                {' '}<TermInline entry={resolveBaziTerm(combinedPattern, 'bazi-pattern')} context="本盘 · 月支入局">{combinedPattern}</TermInline>
                            </Text>
                        ) : null}
                        <Text style={styles.body}>{mainPattern.reason}</Text>
                    </>
                )}
                {tab === '用神' && (
                    <>
                        <View style={[styles.tokens, styles.methodHeading]}><Text style={styles.label}>用神喜忌</Text><Text style={styles.chip}>{usefulGods.method}</Text></View>
                        <View style={styles.godsRow}>
                            {[
                                { label: '用神', values: usefulGods.useful ? [usefulGods.useful] : [], color: palette.muted },
                                { label: '喜', values: usefulGods.favorable, color: palette.positive },
                                { label: '忌', values: usefulGods.unfavorable, color: palette.negative },
                            ].map(({ label, values, color }) => (
                                <View key={label} style={[styles.column, styles.godColumn]}>
                                    <Text style={[styles.note, { color }]}>{label}</Text>
                                    {values.length ? values.map((value) => <GodValue key={value} value={value} palette={palette} styles={styles} />) : <Text style={styles.note}>—</Text>}
                                </View>
                            ))}
                        </View>
                        <Text style={styles.note}>{usefulGods.reason}</Text>
                    </>
                )}
                {tab === '调候' && (
                    <>
                        <View style={styles.headingRow}>
                            <View style={styles.tokens}>
                                <Text style={styles.label}>调候</Text>
                                {tiaoHou?.urgent && <Text style={[styles.chip, styles.urgent]}>{'亥子丑'.includes(monthBranch) ? '冬月' : '夏月'} · 调候为急</Text>}
                            </View>
                            <DefinitionLink term="调候" category="bazi-yongshen" context={monthBranch ? `本盘 · ${monthBranch}月` : '本盘'} styles={styles} />
                        </View>
                        {tiaoHou ? (
                            <>
                                <View style={styles.tokens}>
                                    {tiaoHou.stems.map((stem) => {
                                        const element = getGanZhiElement(stem);
                                        return (
                                            <View key={stem} style={styles.token}>
                                                <WuXingIcon element={stem} size={16} />
                                                <Text style={[styles.value, { color: element ? palette.element[element] : palette.ink }]}>{stem}</Text>
                                            </View>
                                        );
                                    })}
                                </View>
                                <View style={styles.quote}>
                                    <Text style={styles.quoteText}>{tiaoHou.source}</Text>
                                    <Text style={styles.note}>《穷通宝鉴》</Text>
                                </View>
                                <Text style={styles.note}>结合本盘格局与用神喜忌参看。</Text>
                            </>
                        ) : <Text style={styles.body}>本盘缺少日干或月令资料，暂无调候条目。</Text>}
                    </>
                )}
            </View>
            {outerPatterns.length > 0 && (
                <View style={[styles.section, styles.basis]}>
                    <Text style={styles.label}>{hasNamedOuter ? '外格' : '外格 · 古法参考'}</Text>
                    {outerPatterns.map(({ name, source }) => {
                        const role = name === decisive?.name ? (mainPattern.state === '依外格论' ? '定格依据' : '取用依据') : name === '五行俱足格' ? '纳音兼格' : '古法参考';
                        return (
                            <TermPress key={name} entry={resolveBaziTerm(name, 'bazi-pattern')} context={`本盘 · ${role}`} innerStyle={styles.outerRow}>
                                <Text style={styles.bookTag}>书</Text>
                                <View style={[styles.flex, styles.tokens]}>
                                    <Text style={styles.body}>{name}</Text>
                                    {hasNamedOuter && <Text style={styles.note}>{role}</Text>}
                                    <Text style={styles.note}>{source}</Text>
                                </View>
                                <ChevronRightIcon size={12} color={palette.gold} />
                            </TermPress>
                        );
                    })}
                    {!hasNamedOuter && <Text style={styles.note}>月令有用神时，以月令正格为主。</Text>}
                </View>
            )}
        </>
    );
}

const makeStyles = (p: ResultPalette) => StyleSheet.create({
    section: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: p.hairline, gap: 8 },
    patternSpacing: { gap: 4 },
    headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
    label: { fontSize: 11, lineHeight: 16, color: p.muted },
    body: { fontSize: 13, lineHeight: 20, color: p.body },
    note: { fontSize: 11, lineHeight: 16, color: p.muted },
    value: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: p.ink },
    linkText: { fontSize: 12, lineHeight: 17, color: p.gold },
    link: { minHeight: 28, alignItems: 'center', flexDirection: 'row', gap: 2 },
    toggle: { minHeight: 28, alignSelf: 'flex-start', alignItems: 'center', flexDirection: 'row', gap: 2 },
    chip: { fontSize: 11, lineHeight: 16, color: p.chipInk, backgroundColor: p.chipBg, paddingHorizontal: 6, borderRadius: 4 },
    urgent: { color: p.gold, borderWidth: 1, borderColor: p.goldBorder, backgroundColor: p.goldSoft },
    column: { flex: 1, minWidth: 0, gap: 3 },
    flex: { flex: 1, minWidth: 0 },
    strengthRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 3 },
    scale: { flex: 1, flexDirection: 'row', gap: 2, paddingTop: 6 },
    band: { height: 6, borderRadius: 3, marginBottom: 3 },
    pointer: { position: 'absolute', top: -4, width: 2, height: 14, marginLeft: -1, borderRadius: 1, backgroundColor: p.heading },
    tick: { textAlign: 'center', fontSize: 11, lineHeight: 16, color: p.muted },
    activeTick: { color: p.ink, fontWeight: '600' },
    basis: { gap: 2 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    dot: { width: 3, height: 3, borderRadius: 2, marginTop: 9, backgroundColor: p.muted },
    tokens: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 2 },
    token: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    tokenName: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
    godsRow: { flexDirection: 'row', gap: 12 },
    godColumn: { gap: 4 },
    methodHeading: { minHeight: 20 },
    quote: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, gap: 4, backgroundColor: p.quoteBg },
    quoteText: { fontFamily: Platform.OS === 'ios' ? 'Songti SC' : 'serif', fontSize: 14, lineHeight: 24, color: p.ink },
    outerRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6 },
    bookTag: { fontSize: 10, lineHeight: 14, width: 16, textAlign: 'center', color: p.muted, borderWidth: 1, borderColor: p.tagBorder, borderRadius: 3 },
});
