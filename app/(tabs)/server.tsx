import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    Platform,
    FlatList,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { blink } from '@/lib/blink';
import { useAuth } from '@/context/AuthContext';
import { useAppContext } from '@/context/AppContext';
import { parseMpesaSms, formatAmount } from '@/lib/mpesa';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import type { ParsedMpesaPayment } from '@/types';

export default function ServerScreen() {
    const { user } = useAuth();
    const { isServerMode, updateMode, recipients } = useAppContext();
    const queryClient = useQueryClient();

    const [manualSms, setManualSms] = useState('');
    const [parsedPreview, setParsedPreview] = useState<ParsedMpesaPayment | null>(null);
    const [parseError, setParseError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [recentParsed, setRecentParsed] = useState<{ sms: string; result: ParsedMpesaPayment | null }[]>([]);
    const [smsMonitorActive, setSmsMonitorActive] = useState(false);

    // Mock SMS list for demonstration (on real Android device, would use SMS library)
    const [mockSmsInbox] = useState([
        'RLB71H2OP2 confirmed. on 15/3/26 at 10:26 AM Ksh80,000.00 received from JOHN KAMAU 0712345678 on behalf of account SHOP001. New M-PESA balance is Ksh100,000.00.',
        'QGH83K5LM1 confirmed. Ksh1,500.00 received from MARY WANJIKU 0723456789 on 16/3/26 at 2:30 PM New M-PESA balance is Ksh101,500.00.',
        'PFJ94N7KO2 confirmed. Ksh500.00 received from JAMES MWANGI 0734567890 on 17/3/26 at 9:15 AM New M-PESA balance is Ksh102,000.00.',
        'TWX12B8QR3 confirmed. Ksh25,000.00 received from ALICE NJERI 0745678901 on 18/3/26 at 4:45 PM New M-PESA balance is Ksh127,000.00.',
        'NKS56C3VT4 confirmed. Ksh750.00 received from PETER OCHIENG 0756789012 on 19/3/26 at 7:00 AM New M-PESA balance is Ksh127,750.00.',
    ]);

    const handleParsePreview = useCallback((text: string) => {
        setManualSms(text);
        if (!text.trim()) {
            setParsedPreview(null);
            setParseError('');
            return;
        }
        const parsed = parseMpesaSms(text);
        if (parsed) {
            setParsedPreview(parsed);
            setParseError('');
        } else {
            setParsedPreview(null);
            setParseError('Could not parse as M-Pesa SMS. Check the format.');
        }
    }, []);

    const savePayment = useCallback(
        async (parsed: ParsedMpesaPayment) => {
            if (!user) return;
            setIsSaving(true);
            try {
                // Check if already exists
                const existing = await blink.db.payments.list({
                    where: { transactionId: parsed.transactionId },
                    limit: 1,
                });

                if (existing.length > 0) {
                    Alert.alert('Duplicate', `Transaction ${parsed.transactionId} already saved.`);
                    return;
                }

                const payment = await blink.db.payments.create({
                    id: `pay_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                    userId: user.id,
                    transactionId: parsed.transactionId,
                    amount: parsed.amount,
                    payerName: parsed.payerName,
                    payerPhone: parsed.payerPhone,
                    accountReference: parsed.accountReference || '',
                    timestamp: parsed.timestamp,
                    rawSms: parsed.rawSms,
                    status: 'completed',
                    synced: 1,
                });

                queryClient.invalidateQueries({ queryKey: ['payments'] });
                setManualSms('');
                setParsedPreview(null);
                Alert.alert(
                    'Saved!',
                    `Payment of ${formatAmount(parsed.amount)} from ${parsed.payerName} saved.`
                );
            } catch (e: any) {
                Alert.alert('Error', e.message || 'Failed to save payment');
            } finally {
                setIsSaving(false);
            }
        },
        [user, queryClient]
    );

    const processSmsFromInbox = useCallback(
        async (smsBody: string) => {
            const parsed = parseMpesaSms(smsBody);
            if (parsed) {
                await savePayment(parsed);
            }
            setRecentParsed((prev) => [{ sms: smsBody, result: parsed }, ...prev].slice(0, 10));
        },
        [savePayment]
    );

    const toggleSmsMonitor = useCallback(() => {
        if (Platform.OS === 'web') {
            Alert.alert('Native Only', 'SMS monitoring requires a physical Android device.');
            return;
        }
        setSmsMonitorActive((prev) => !prev);
        if (!smsMonitorActive) {
            Alert.alert(
                'SMS Monitor',
                'In a production build, the app will automatically read new M-Pesa SMS messages. Demo mode: use the inbox scan below.',
                [{ text: 'OK' }]
            );
        }
    }, [smsMonitorActive]);

    const scanMockInbox = useCallback(async () => {
        Alert.alert(
            'Scan Inbox',
            `Found ${mockSmsInbox.length} M-Pesa SMS messages. Process all?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Process All',
                    onPress: async () => {
                        for (const sms of mockSmsInbox) {
                            await processSmsFromInbox(sms);
                        }
                        Alert.alert('Done', 'Inbox scan complete!');
                    },
                },
            ]
        );
    }, [mockSmsInbox, processSmsFromInbox]);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Server Mode</Text>
                    <Text style={styles.headerSubtitle}>Read & broadcast M-Pesa payments</Text>
                </View>
                <View style={[styles.statusBadge, isServerMode ? styles.statusActive : styles.statusInactive]}>
                    <Ionicons
                        name={isServerMode ? 'radio' : 'radio-outline'}
                        size={14}
                        color={isServerMode ? '#fff' : colors.textSecondary}
                    />
                    <Text style={[styles.statusText, isServerMode && styles.statusTextActive]}>
                        {isServerMode ? 'ACTIVE' : 'INACTIVE'}
                    </Text>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Mode Toggle Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="server-outline" size={20} color="#00695C" />
                        <Text style={styles.cardTitle}>Device Role</Text>
                    </View>
                    <Text style={styles.cardDesc}>
                        {isServerMode
                            ? 'This device reads incoming M-Pesa SMS and broadcasts payment notifications to configured clients.'
                            : 'This device is in Client Mode. Switch to Server Mode to start reading SMS.'}
                    </Text>
                    <TouchableOpacity
                        style={[styles.toggleButton, isServerMode ? styles.toggleButtonDeactivate : styles.toggleButtonActivate]}
                        onPress={() => updateMode(isServerMode ? 'client' : 'server')}
                    >
                        <Ionicons
                            name={isServerMode ? 'stop-circle-outline' : 'play-circle-outline'}
                            size={18}
                            color="#fff"
                        />
                        <Text style={styles.toggleButtonText}>
                            {isServerMode ? 'Deactivate Server Mode' : 'Activate Server Mode'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* SMS Monitor Card */}
                {isServerMode && (
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <Ionicons name="chatbubbles-outline" size={20} color="#00695C" />
                            <Text style={styles.cardTitle}>SMS Monitor</Text>
                            <View
                                style={[
                                    styles.monitorBadge,
                                    smsMonitorActive ? styles.monitorBadgeActive : styles.monitorBadgeInactive,
                                ]}
                            >
                                <Text style={styles.monitorBadgeText}>{smsMonitorActive ? 'ON' : 'OFF'}</Text>
                            </View>
                        </View>
                        <Text style={styles.cardDesc}>
                            Automatically detect and process incoming M-Pesa SMS messages in real-time.
                        </Text>
                        <View style={styles.actionRow}>
                            <TouchableOpacity
                                style={[styles.actionButton, smsMonitorActive && styles.actionButtonActive]}
                                onPress={toggleSmsMonitor}
                            >
                                <Ionicons
                                    name={smsMonitorActive ? 'pause' : 'play'}
                                    size={16}
                                    color={smsMonitorActive ? '#fff' : '#00695C'}
                                />
                                <Text style={[styles.actionButtonText, smsMonitorActive && styles.actionButtonTextActive]}>
                                    {smsMonitorActive ? 'Stop Monitor' : 'Start Monitor'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionButtonSecondary} onPress={scanMockInbox}>
                                <Ionicons name="scan-outline" size={16} color="#00695C" />
                                <Text style={styles.actionButtonTextSecondary}>Scan Inbox</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* Manual SMS Parser */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="create-outline" size={20} color="#00695C" />
                        <Text style={styles.cardTitle}>Manual SMS Parser</Text>
                    </View>
                    <Text style={styles.cardDesc}>Paste an M-Pesa SMS to parse and save the payment.</Text>

                    <TextInput
                        style={styles.smsInput}
                        value={manualSms}
                        onChangeText={handleParsePreview}
                        placeholder="Paste M-Pesa confirmation SMS here..."
                        placeholderTextColor={colors.textTertiary}
                        multiline
                        numberOfLines={4}
                    />

                    {parseError ? (
                        <View style={styles.parseError}>
                            <Ionicons name="alert-circle-outline" size={14} color={colors.error} />
                            <Text style={styles.parseErrorText}>{parseError}</Text>
                        </View>
                    ) : null}

                    {parsedPreview && (
                        <View style={styles.parsedPreview}>
                            <Text style={styles.parsedTitle}>Parsed Successfully</Text>
                            {[
                                ['Transaction ID', parsedPreview.transactionId],
                                ['Amount', formatAmount(parsedPreview.amount)],
                                ['Payer', parsedPreview.payerName],
                                ['Phone', parsedPreview.payerPhone],
                            ].map(([k, v]) => (
                                <View key={k} style={styles.parsedRow}>
                                    <Text style={styles.parsedLabel}>{k}</Text>
                                    <Text style={styles.parsedValue}>{v}</Text>
                                </View>
                            ))}
                            <TouchableOpacity
                                style={styles.saveButton}
                                onPress={() => savePayment(parsedPreview)}
                                disabled={isSaving}
                            >
                                {isSaving ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <>
                                        <Ionicons name="cloud-upload-outline" size={16} color="#fff" />
                                        <Text style={styles.saveButtonText}>Save Payment</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Notification Recipients Summary */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="people-outline" size={20} color="#00695C" />
                        <Text style={styles.cardTitle}>Notify</Text>
                        <View style={styles.recipientCount}>
                            <Text style={styles.recipientCountText}>{recipients.filter((r) => Number(r.isActive) > 0).length} active</Text>
                        </View>
                    </View>
                    {recipients.length === 0 ? (
                        <Text style={styles.cardDesc}>
                            No notification recipients configured. Go to Settings to add phone numbers.
                        </Text>
                    ) : (
                        recipients.slice(0, 3).map((r) => (
                            <View key={r.id} style={styles.recipientRow}>
                                <View
                                    style={[
                                        styles.recipientDot,
                                        Number(r.isActive) > 0 ? styles.recipientDotActive : styles.recipientDotInactive,
                                    ]}
                                />
                                <Text style={styles.recipientName}>{r.name || r.phoneNumber}</Text>
                                <Text style={styles.recipientPhone}>{r.phoneNumber}</Text>
                            </View>
                        ))
                    )}
                    {recipients.length > 3 && (
                        <Text style={styles.moreText}>+{recipients.length - 3} more in Settings</Text>
                    )}
                </View>

                {/* Recent Parsed */}
                {recentParsed.length > 0 && (
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <Ionicons name="list-outline" size={20} color="#00695C" />
                            <Text style={styles.cardTitle}>Recent Parse Log</Text>
                        </View>
                        {recentParsed.slice(0, 5).map((item, i) => (
                            <View key={i} style={styles.logRow}>
                                <Ionicons
                                    name={item.result ? 'checkmark-circle' : 'close-circle'}
                                    size={16}
                                    color={item.result ? colors.success : colors.error}
                                />
                                <Text style={styles.logText} numberOfLines={1}>
                                    {item.result
                                        ? `${item.result.transactionId} · ${formatAmount(item.result.amount)}`
                                        : 'Parse failed'}
                                </Text>
                            </View>
                        ))}
                    </View>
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: borderRadius.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        gap: 4,
    },
    statusActive: {
        backgroundColor: '#00695C',
    },
    statusInactive: {
        backgroundColor: colors.backgroundSecondary,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statusText: {
        ...typography.tiny,
        fontWeight: '700',
        color: colors.textSecondary,
    },
    statusTextActive: {
        color: '#fff',
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: borderRadius.lg,
        margin: spacing.md,
        marginBottom: spacing.xs,
        padding: spacing.lg,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    cardTitle: {
        ...typography.h4,
        color: colors.text,
        flex: 1,
    },
    cardDesc: {
        ...typography.caption,
        color: colors.textSecondary,
        marginBottom: spacing.md,
        lineHeight: 20,
    },
    toggleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: borderRadius.lg,
        paddingVertical: 12,
        gap: spacing.sm,
    },
    toggleButtonActivate: {
        backgroundColor: '#00695C',
    },
    toggleButtonDeactivate: {
        backgroundColor: colors.error,
    },
    toggleButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
    monitorBadge: {
        borderRadius: borderRadius.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
    },
    monitorBadgeActive: {
        backgroundColor: colors.success,
    },
    monitorBadgeInactive: {
        backgroundColor: colors.backgroundSecondary,
        borderWidth: 1,
        borderColor: colors.border,
    },
    monitorBadgeText: {
        ...typography.tiny,
        fontWeight: '700',
        color: colors.textSecondary,
    },
    actionRow: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: borderRadius.md,
        paddingVertical: 10,
        gap: spacing.xs,
        borderWidth: 1.5,
        borderColor: '#00695C',
    },
    actionButtonActive: {
        backgroundColor: '#00695C',
        borderColor: '#00695C',
    },
    actionButtonText: {
        fontWeight: '600',
        fontSize: 14,
        color: '#00695C',
    },
    actionButtonTextActive: {
        color: '#fff',
    },
    actionButtonSecondary: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: borderRadius.md,
        paddingVertical: 10,
        gap: spacing.xs,
        backgroundColor: '#E0F2F1',
    },
    actionButtonTextSecondary: {
        fontWeight: '600',
        fontSize: 14,
        color: '#00695C',
    },
    smsInput: {
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: borderRadius.md,
        padding: spacing.md,
        ...typography.caption,
        color: colors.text,
        minHeight: 100,
        textAlignVertical: 'top',
        marginBottom: spacing.sm,
        backgroundColor: colors.backgroundSecondary,
    },
    parseError: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.errorTint,
        borderRadius: borderRadius.md,
        padding: spacing.sm,
        marginBottom: spacing.sm,
    },
    parseErrorText: {
        ...typography.small,
        color: colors.error,
    },
    parsedPreview: {
        backgroundColor: '#E8F5E9',
        borderRadius: borderRadius.md,
        padding: spacing.md,
    },
    parsedTitle: {
        ...typography.captionBold,
        color: '#1B5E20',
        marginBottom: spacing.sm,
    },
    parsedRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 4,
    },
    parsedLabel: {
        ...typography.small,
        color: '#2E7D32',
    },
    parsedValue: {
        ...typography.smallBold,
        color: '#1B5E20',
    },
    saveButton: {
        backgroundColor: '#1B5E20',
        borderRadius: borderRadius.md,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        marginTop: spacing.md,
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    recipientCount: {
        backgroundColor: '#E0F2F1',
        borderRadius: borderRadius.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
    },
    recipientCountText: {
        ...typography.tiny,
        fontWeight: '600',
        color: '#00695C',
    },
    recipientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    recipientDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    recipientDotActive: {
        backgroundColor: colors.success,
    },
    recipientDotInactive: {
        backgroundColor: colors.textTertiary,
    },
    recipientName: {
        ...typography.captionBold,
        color: colors.text,
        flex: 1,
    },
    recipientPhone: {
        ...typography.small,
        color: colors.textSecondary,
    },
    moreText: {
        ...typography.small,
        color: colors.textTertiary,
        marginTop: spacing.xs,
        textAlign: 'center',
    },
    logRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: 4,
    },
    logText: {
        ...typography.small,
        color: colors.textSecondary,
        flex: 1,
    },
});
