import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import { formatAmount, formatDate, formatTime } from '@/lib/mpesa';
import type { Payment } from '@/types';

interface PaymentCardProps {
    payment: Payment;
    onPress?: (payment: Payment) => void;
    compact?: boolean;
}

export function PaymentCard({ payment, onPress, compact }: PaymentCardProps) {
    return (
        <TouchableOpacity
            style={[styles.card, compact && styles.cardCompact]}
            onPress={() => onPress?.(payment)}
            activeOpacity={0.85}
        >
            {/* Left: Avatar */}
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                    {payment.payerName.charAt(0).toUpperCase()}
                </Text>
            </View>

            {/* Middle: Info */}
            <View style={styles.info}>
                <Text style={styles.payerName} numberOfLines={1}>
                    {payment.payerName}
                </Text>
                <Text style={styles.transactionId} numberOfLines={1}>
                    {payment.transactionId}
                </Text>
                {!compact && (
                    <Text style={styles.phone} numberOfLines={1}>
                        {payment.payerPhone}
                    </Text>
                )}
                <View style={styles.timeRow}>
                    <Ionicons name="time-outline" size={12} color={colors.textTertiary} />
                    <Text style={styles.time}>
                        {formatDate(payment.timestamp)} · {formatTime(payment.timestamp)}
                    </Text>
                </View>
            </View>

            {/* Right: Amount */}
            <View style={styles.amountContainer}>
                <Text style={styles.amount}>{formatAmount(payment.amount)}</Text>
                <View
                    style={[
                        styles.statusBadge,
                        payment.status === 'completed' ? styles.statusSuccess : styles.statusPending,
                    ]}
                >
                    <Text style={styles.statusText}>
                        {payment.status === 'completed' ? 'Paid' : payment.status}
                    </Text>
                </View>
                {Number(payment.synced) > 0 && (
                    <Ionicons
                        name="cloud-done-outline"
                        size={12}
                        color={colors.success}
                        style={{ marginTop: 4 }}
                    />
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginHorizontal: spacing.md,
        marginVertical: spacing.xs,
        ...shadows.sm,
        gap: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardCompact: {
        padding: spacing.sm,
        marginVertical: 2,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#E0F2F1',
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
    },
    avatarText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#00695C',
    },
    info: {
        flex: 1,
        gap: 2,
    },
    payerName: {
        ...typography.captionBold,
        color: colors.text,
    },
    transactionId: {
        ...typography.small,
        color: colors.textSecondary,
        fontFamily: 'monospace',
    },
    phone: {
        ...typography.small,
        color: colors.textTertiary,
    },
    timeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    time: {
        ...typography.tiny,
        color: colors.textTertiary,
    },
    amountContainer: {
        alignItems: 'flex-end',
        flexShrink: 0,
    },
    amount: {
        fontSize: 15,
        fontWeight: '700',
        color: '#00695C',
    },
    statusBadge: {
        borderRadius: borderRadius.sm,
        paddingHorizontal: spacing.xs,
        paddingVertical: 2,
        marginTop: 4,
    },
    statusSuccess: {
        backgroundColor: colors.successTint,
    },
    statusPending: {
        backgroundColor: colors.warningTint,
    },
    statusText: {
        ...typography.tiny,
        fontWeight: '600',
        color: colors.success,
    },
});
