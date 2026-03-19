import React, { useCallback, useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    TouchableOpacity,
    Modal,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { blink } from '@/lib/blink';
import { useAuth } from '@/context/AuthContext';
import { useAppContext } from '@/context/AppContext';
import { PaymentCard } from '@/components/PaymentCard';
import { EmptyState } from '@/components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import { formatAmount } from '@/lib/mpesa';
import type { Payment } from '@/types';

export default function PaymentsScreen() {
    const { user } = useAuth();
    const { isServerMode, settings } = useAppContext();
    const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

    const {
        data: payments = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ['payments', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const results = await blink.db.payments.list({
                where: { userId: user.id },
                orderBy: { timestamp: 'desc' },
                limit: 100,
            });
            return results as unknown as Payment[];
        },
        enabled: !!user,
        refetchInterval: 10000, // poll every 10s for new payments
    });

    // Summary stats
    const todayTotal = payments
        .filter((p) => {
            const today = new Date();
            const pDate = new Date(p.timestamp);
            return (
                pDate.getDate() === today.getDate() &&
                pDate.getMonth() === today.getMonth() &&
                pDate.getFullYear() === today.getFullYear()
            );
        })
        .reduce((sum, p) => sum + p.amount, 0);

    const totalAll = payments.reduce((sum, p) => sum + p.amount, 0);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>
                        {isServerMode ? '📡 Server Mode' : '📱 Client Mode'}
                    </Text>
                    <Text style={styles.headerTitle}>M-Pesa Payments</Text>
                </View>
                <View style={styles.modeBadge}>
                    <View
                        style={[
                            styles.modeIndicator,
                            isServerMode ? styles.modeIndicatorServer : styles.modeIndicatorClient,
                        ]}
                    />
                    <Text style={styles.modeText}>{isServerMode ? 'SERVER' : 'CLIENT'}</Text>
                </View>
            </View>

            {/* Stats Cards */}
            <View style={styles.statsRow}>
                <View style={[styles.statCard, styles.statCardPrimary]}>
                    <Text style={styles.statLabel}>Today</Text>
                    <Text style={styles.statValue}>{formatAmount(todayTotal)}</Text>
                    <Text style={styles.statCount}>
                        {payments.filter((p) => {
                            const today = new Date();
                            const pDate = new Date(p.timestamp);
                            return (
                                pDate.getDate() === today.getDate() &&
                                pDate.getMonth() === today.getMonth() &&
                                pDate.getFullYear() === today.getFullYear()
                            );
                        }).length}{' '}
                        txns
                    </Text>
                </View>
                <View style={[styles.statCard, styles.statCardSecondary]}>
                    <Text style={styles.statLabelLight}>All Time</Text>
                    <Text style={styles.statValueLight}>{formatAmount(totalAll)}</Text>
                    <Text style={styles.statCountLight}>{payments.length} txns</Text>
                </View>
            </View>

            {/* Payments List */}
            <View style={styles.listHeader}>
                <Text style={styles.listTitle}>Recent Payments</Text>
                <TouchableOpacity onPress={() => refetch()}>
                    <Ionicons name="refresh-outline" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
            </View>

            <FlatList
                data={payments}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <PaymentCard payment={item} onPress={setSelectedPayment} />
                )}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading}
                        onRefresh={refetch}
                        colors={['#00695C']}
                        tintColor="#00695C"
                    />
                }
                ListEmptyComponent={
                    !isLoading ? (
                        <EmptyState
                            icon="cash-outline"
                            title="No payments yet"
                            subtitle={
                                isServerMode
                                    ? 'Switch to Server tab to start reading M-Pesa SMS'
                                    : 'Payments received from server will appear here'
                            }
                        />
                    ) : null
                }
                contentContainerStyle={payments.length === 0 ? { flex: 1 } : { paddingBottom: spacing.xl }}
                showsVerticalScrollIndicator={false}
            />

            {/* Payment Detail Modal */}
            <PaymentDetailModal
                payment={selectedPayment}
                onClose={() => setSelectedPayment(null)}
            />
        </SafeAreaView>
    );
}

function PaymentDetailModal({
    payment,
    onClose,
}: {
    payment: Payment | null;
    onClose: () => void;
}) {
    if (!payment) return null;
    return (
        <Modal visible={!!payment} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Payment Details</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close-circle" size={28} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Amount Hero */}
                    <View style={styles.amountHero}>
                        <Text style={styles.amountHeroLabel}>Amount Received</Text>
                        <Text style={styles.amountHeroValue}>{formatAmount(payment.amount)}</Text>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {[
                            { label: 'Transaction ID', value: payment.transactionId, mono: true },
                            { label: 'Payer Name', value: payment.payerName },
                            { label: 'Phone', value: payment.payerPhone },
                            {
                                label: 'Account Ref',
                                value: payment.accountReference || 'N/A',
                            },
                            { label: 'Date', value: new Date(payment.timestamp).toLocaleString('en-KE') },
                            { label: 'Status', value: payment.status.toUpperCase() },
                        ].map((row, i) => (
                            <View key={i} style={styles.detailRow}>
                                <Text style={styles.detailLabel}>{row.label}</Text>
                                <Text style={[styles.detailValue, row.mono && styles.mono]}>{row.value}</Text>
                            </View>
                        ))}

                        {payment.rawSms && (
                            <View style={styles.rawSmsContainer}>
                                <Text style={styles.rawSmsLabel}>Raw SMS</Text>
                                <Text style={styles.rawSmsText}>{payment.rawSms}</Text>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.backgroundSecondary,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    greeting: {
        ...typography.caption,
        color: colors.textSecondary,
        marginBottom: 2,
    },
    headerTitle: {
        ...typography.h3,
        color: colors.text,
    },
    modeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundSecondary,
        borderRadius: borderRadius.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        gap: 6,
        borderWidth: 1,
        borderColor: colors.border,
    },
    modeIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    modeIndicatorServer: {
        backgroundColor: '#FF5722',
    },
    modeIndicatorClient: {
        backgroundColor: '#00695C',
    },
    modeText: {
        ...typography.tiny,
        fontWeight: '700',
        color: colors.textSecondary,
        letterSpacing: 0.5,
    },
    statsRow: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        gap: spacing.sm,
    },
    statCard: {
        flex: 1,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        ...shadows.sm,
    },
    statCardPrimary: {
        backgroundColor: '#00695C',
    },
    statCardSecondary: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.8)',
        marginBottom: 4,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#fff',
        marginBottom: 2,
    },
    statCount: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.7)',
    },
    statLabelLight: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textSecondary,
        marginBottom: 4,
    },
    statValueLight: {
        fontSize: 18,
        fontWeight: '800',
        color: '#00695C',
        marginBottom: 2,
    },
    statCountLight: {
        fontSize: 11,
        color: colors.textTertiary,
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    listTitle: {
        ...typography.captionBold,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.background,
        borderTopLeftRadius: borderRadius.xxl,
        borderTopRightRadius: borderRadius.xxl,
        padding: spacing.lg,
        maxHeight: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    modalTitle: {
        ...typography.h4,
        color: colors.text,
    },
    amountHero: {
        backgroundColor: '#E8F5E9',
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    amountHeroLabel: {
        ...typography.caption,
        color: '#388E3C',
        marginBottom: spacing.xs,
    },
    amountHeroValue: {
        fontSize: 32,
        fontWeight: '800',
        color: '#1B5E20',
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    detailLabel: {
        ...typography.caption,
        color: colors.textSecondary,
        flex: 1,
    },
    detailValue: {
        ...typography.captionBold,
        color: colors.text,
        flex: 2,
        textAlign: 'right',
    },
    mono: {
        fontFamily: 'monospace',
        fontSize: 12,
    },
    rawSmsContainer: {
        marginTop: spacing.md,
        backgroundColor: colors.backgroundSecondary,
        borderRadius: borderRadius.md,
        padding: spacing.md,
    },
    rawSmsLabel: {
        ...typography.small,
        color: colors.textSecondary,
        marginBottom: spacing.xs,
        fontWeight: '600',
    },
    rawSmsText: {
        ...typography.small,
        color: colors.textTertiary,
        lineHeight: 18,
    },
});
