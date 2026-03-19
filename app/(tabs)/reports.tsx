import React, { useState, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { blink } from '@/lib/blink';
import { useAuth } from '@/context/AuthContext';
import { EmptyState } from '@/components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import { formatAmount } from '@/lib/mpesa';
import type { Payment } from '@/types';

type Period = 'today' | 'week' | 'month' | 'custom';

const PERIODS: { key: Period; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'custom', label: 'Custom' },
];

function getDateRange(period: Period): { start: Date; end: Date } {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    let start = new Date(now);
    start.setHours(0, 0, 0, 0);

    switch (period) {
        case 'today':
            break;
        case 'week':
            start.setDate(start.getDate() - start.getDay()); // Sunday of this week
            break;
        case 'month':
            start.setDate(1);
            break;
        case 'custom':
            start.setDate(start.getDate() - 30); // default last 30 days
            break;
    }
    return { start, end };
}

export default function ReportsScreen() {
    const { user } = useAuth();
    const [period, setPeriod] = useState<Period>('month');

    const { data: allPayments = [], isLoading } = useQuery({
        queryKey: ['payments', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const results = await blink.db.payments.list({
                where: { userId: user.id },
                orderBy: { timestamp: 'desc' },
                limit: 1000,
            });
            return results as unknown as Payment[];
        },
        enabled: !!user,
    });

    const { start, end } = getDateRange(period);

    const filteredPayments = useMemo(
        () =>
            allPayments.filter((p) => {
                const d = new Date(p.timestamp);
                return d >= start && d <= end;
            }),
        [allPayments, start, end]
    );

    const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
    const avgAmount = filteredPayments.length > 0 ? totalAmount / filteredPayments.length : 0;
    const maxPayment = filteredPayments.reduce(
        (max, p) => (p.amount > max ? p.amount : max),
        0
    );

    // Group by payer
    const payerSummary = useMemo(() => {
        const map = new Map<
            string,
            { name: string; phone: string; total: number; count: number; lastDate: string }
        >();
        for (const p of filteredPayments) {
            const key = p.payerPhone;
            const existing = map.get(key);
            if (existing) {
                existing.total += p.amount;
                existing.count += 1;
                if (new Date(p.timestamp) > new Date(existing.lastDate)) {
                    existing.lastDate = p.timestamp;
                }
            } else {
                map.set(key, {
                    name: p.payerName,
                    phone: p.payerPhone,
                    total: p.amount,
                    count: 1,
                    lastDate: p.timestamp,
                });
            }
        }
        return Array.from(map.values()).sort((a, b) => b.total - a.total);
    }, [filteredPayments]);

    // Group by day
    const dailyTotals = useMemo(() => {
        const map = new Map<string, number>();
        for (const p of filteredPayments) {
            const day = new Date(p.timestamp).toLocaleDateString('en-KE', {
                day: 'numeric',
                month: 'short',
            });
            map.set(day, (map.get(day) || 0) + p.amount);
        }
        return Array.from(map.entries())
            .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
            .slice(0, 7);
    }, [filteredPayments]);

    const maxDaily = Math.max(...dailyTotals.map(([, v]) => v), 1);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Sales Reports</Text>
                <Text style={styles.headerSubtitle}>
                    {start.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })} –{' '}
                    {end.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Period Selector */}
                <View style={styles.periodRow}>
                    {PERIODS.map((p) => (
                        <TouchableOpacity
                            key={p.key}
                            style={[styles.periodTab, period === p.key && styles.periodTabActive]}
                            onPress={() => setPeriod(p.key)}
                        >
                            <Text style={[styles.periodTabText, period === p.key && styles.periodTabTextActive]}>
                                {p.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Summary Cards */}
                <View style={styles.summaryGrid}>
                    <View style={[styles.summaryCard, styles.summaryCardFull, { backgroundColor: '#00695C' }]}>
                        <Text style={styles.summaryLabelLight}>Total Revenue</Text>
                        <Text style={styles.summaryValueLarge}>{formatAmount(totalAmount)}</Text>
                        <Text style={styles.summarySubLight}>{filteredPayments.length} transactions</Text>
                    </View>

                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryLabel}>Average</Text>
                        <Text style={styles.summaryValue}>{formatAmount(avgAmount)}</Text>
                    </View>

                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryLabel}>Largest</Text>
                        <Text style={styles.summaryValue}>{formatAmount(maxPayment)}</Text>
                    </View>

                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryLabel}>Unique Payers</Text>
                        <Text style={styles.summaryValue}>{payerSummary.length}</Text>
                    </View>
                </View>

                {/* Daily Bar Chart */}
                {dailyTotals.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Daily Breakdown</Text>
                        <View style={styles.chartContainer}>
                            {dailyTotals.map(([day, amount], i) => (
                                <View key={i} style={styles.barGroup}>
                                    <Text style={styles.barAmount}>
                                        {(amount / 1000).toFixed(1)}K
                                    </Text>
                                    <View style={styles.barTrack}>
                                        <View
                                            style={[
                                                styles.bar,
                                                { height: Math.max(4, (amount / maxDaily) * 80) },
                                            ]}
                                        />
                                    </View>
                                    <Text style={styles.barLabel}>{day}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Top Payers */}
                {payerSummary.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Top Payers</Text>
                        {payerSummary.slice(0, 10).map((payer, i) => (
                            <View key={payer.phone} style={styles.payerRow}>
                                <View style={styles.payerRank}>
                                    <Text style={styles.payerRankText}>{i + 1}</Text>
                                </View>
                                <View style={styles.payerAvatar}>
                                    <Text style={styles.payerAvatarText}>
                                        {payer.name.charAt(0).toUpperCase()}
                                    </Text>
                                </View>
                                <View style={styles.payerInfo}>
                                    <Text style={styles.payerName} numberOfLines={1}>{payer.name}</Text>
                                    <Text style={styles.payerPhone}>{payer.phone}</Text>
                                </View>
                                <View style={styles.payerStats}>
                                    <Text style={styles.payerTotal}>{formatAmount(payer.total)}</Text>
                                    <Text style={styles.payerCount}>{payer.count} txn{payer.count !== 1 ? 's' : ''}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {/* Empty */}
                {!isLoading && filteredPayments.length === 0 && (
                    <EmptyState
                        icon="bar-chart-outline"
                        title="No data for this period"
                        subtitle="Try selecting a different time range or add some payments first."
                    />
                )}

                <View style={{ height: spacing.xl }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.backgroundSecondary,
    },
    header: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerTitle: {
        ...typography.h3,
        color: colors.text,
    },
    headerSubtitle: {
        ...typography.small,
        color: colors.textSecondary,
        marginTop: 2,
    },
    periodRow: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        gap: spacing.xs,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    periodTab: {
        flex: 1,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.md,
        alignItems: 'center',
        backgroundColor: colors.backgroundSecondary,
    },
    periodTabActive: {
        backgroundColor: '#00695C',
    },
    periodTabText: {
        ...typography.small,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    periodTabTextActive: {
        color: '#fff',
    },
    summaryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: spacing.md,
        gap: spacing.sm,
    },
    summaryCard: {
        flex: 1,
        minWidth: '45%',
        backgroundColor: colors.background,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    summaryCardFull: {
        minWidth: '100%',
        flexBasis: '100%',
    },
    summaryLabel: {
        ...typography.small,
        color: colors.textSecondary,
        marginBottom: spacing.xs,
    },
    summaryLabelLight: {
        ...typography.small,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: spacing.xs,
    },
    summaryValue: {
        fontSize: 18,
        fontWeight: '700',
        color: '#00695C',
    },
    summaryValueLarge: {
        fontSize: 28,
        fontWeight: '800',
        color: '#fff',
        marginBottom: 4,
    },
    summarySubLight: {
        ...typography.small,
        color: 'rgba(255,255,255,0.7)',
    },
    section: {
        backgroundColor: colors.background,
        marginHorizontal: spacing.md,
        marginBottom: spacing.md,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    sectionTitle: {
        ...typography.captionBold,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: spacing.md,
    },
    // Bar Chart
    chartContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: 120,
    },
    barGroup: {
        alignItems: 'center',
        flex: 1,
    },
    barAmount: {
        ...typography.tiny,
        color: colors.textTertiary,
        marginBottom: 4,
    },
    barTrack: {
        width: 20,
        height: 80,
        justifyContent: 'flex-end',
        backgroundColor: colors.backgroundSecondary,
        borderRadius: borderRadius.sm,
        overflow: 'hidden',
    },
    bar: {
        width: '100%',
        backgroundColor: '#00695C',
        borderRadius: borderRadius.sm,
    },
    barLabel: {
        ...typography.tiny,
        color: colors.textTertiary,
        marginTop: 4,
        textAlign: 'center',
    },
    // Payers
    payerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: spacing.sm,
    },
    payerRank: {
        width: 20,
        alignItems: 'center',
    },
    payerRankText: {
        ...typography.small,
        color: colors.textTertiary,
        fontWeight: '700',
    },
    payerAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#E0F2F1',
        justifyContent: 'center',
        alignItems: 'center',
    },
    payerAvatarText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#00695C',
    },
    payerInfo: {
        flex: 1,
    },
    payerName: {
        ...typography.captionBold,
        color: colors.text,
    },
    payerPhone: {
        ...typography.small,
        color: colors.textTertiary,
    },
    payerStats: {
        alignItems: 'flex-end',
    },
    payerTotal: {
        fontSize: 14,
        fontWeight: '700',
        color: '#00695C',
    },
    payerCount: {
        ...typography.tiny,
        color: colors.textTertiary,
    },
});
