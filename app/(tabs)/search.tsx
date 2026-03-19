import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { blink } from '@/lib/blink';
import { useAuth } from '@/context/AuthContext';
import { PaymentCard } from '@/components/PaymentCard';
import { EmptyState } from '@/components/EmptyState';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import type { Payment } from '@/types';

type SearchMode = 'name' | 'txid' | 'phone';

export default function SearchScreen() {
    const { user } = useAuth();
    const [query, setQuery] = useState('');
    const [searchMode, setSearchMode] = useState<SearchMode>('name');
    const [hasSearched, setHasSearched] = useState(false);

    const { data: allPayments = [], isLoading } = useQuery({
        queryKey: ['payments', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const results = await blink.db.payments.list({
                where: { userId: user.id },
                orderBy: { timestamp: 'desc' },
                limit: 500,
            });
            return results as unknown as Payment[];
        },
        enabled: !!user,
    });

    const filteredPayments = useMemo(() => {
        if (!query.trim()) return [];
        const q = query.trim().toLowerCase();
        return allPayments.filter((p) => {
            if (searchMode === 'name') return p.payerName.toLowerCase().includes(q);
            if (searchMode === 'txid') return p.transactionId.toLowerCase().includes(q);
            if (searchMode === 'phone') return p.payerPhone.includes(q);
            return false;
        });
    }, [query, searchMode, allPayments]);

    const totalAmount = useMemo(
        () => filteredPayments.reduce((sum, p) => sum + p.amount, 0),
        [filteredPayments]
    );

    const modes: { key: SearchMode; label: string; icon: string; placeholder: string }[] = [
        { key: 'name', label: 'Name', icon: 'person-outline', placeholder: 'Search by payer name...' },
        { key: 'txid', label: 'Transaction', icon: 'code-outline', placeholder: 'Enter transaction ID...' },
        { key: 'phone', label: 'Phone', icon: 'call-outline', placeholder: 'Search by phone number...' },
    ];

    const currentMode = modes.find((m) => m.key === searchMode)!;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Search Payments</Text>
            </View>

            {/* Search Mode Tabs */}
            <View style={styles.modeTabs}>
                {modes.map((m) => (
                    <TouchableOpacity
                        key={m.key}
                        style={[styles.modeTab, searchMode === m.key && styles.modeTabActive]}
                        onPress={() => {
                            setSearchMode(m.key);
                            setQuery('');
                        }}
                    >
                        <Ionicons
                            name={m.icon as any}
                            size={14}
                            color={searchMode === m.key ? '#fff' : colors.textSecondary}
                        />
                        <Text style={[styles.modeTabText, searchMode === m.key && styles.modeTabTextActive]}>
                            {m.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Search Bar */}
            <View style={styles.searchBarContainer}>
                <View style={styles.searchBar}>
                    <Ionicons name="search-outline" size={20} color={colors.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        value={query}
                        onChangeText={(t) => {
                            setQuery(t);
                            setHasSearched(true);
                        }}
                        placeholder={currentMode.placeholder}
                        placeholderTextColor={colors.textTertiary}
                        autoCapitalize={searchMode === 'txid' ? 'characters' : 'words'}
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={() => setQuery('')}>
                            <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Results summary */}
            {query.trim().length > 0 && (
                <View style={styles.resultsSummary}>
                    <Text style={styles.resultsCount}>
                        {filteredPayments.length} result{filteredPayments.length !== 1 ? 's' : ''}
                    </Text>
                    {filteredPayments.length > 0 && (
                        <Text style={styles.resultsTotal}>
                            Total:{' '}
                            <Text style={styles.resultsTotalAmount}>
                                KSh {totalAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                            </Text>
                        </Text>
                    )}
                </View>
            )}

            {/* Loading */}
            {isLoading && (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color="#00695C" size="large" />
                </View>
            )}

            {/* Results */}
            {!isLoading && (
                <FlatList
                    data={filteredPayments}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => <PaymentCard payment={item} />}
                    ListEmptyComponent={
                        query.trim().length > 0 ? (
                            <EmptyState
                                icon="search-outline"
                                title="No results"
                                subtitle={`No payments found matching "${query}"`}
                            />
                        ) : !hasSearched ? (
                            <View style={styles.searchHint}>
                                <Ionicons name="information-circle-outline" size={48} color={colors.textTertiary} />
                                <Text style={styles.searchHintTitle}>Search Payments</Text>
                                <Text style={styles.searchHintText}>
                                    Search across {allPayments.length} payment{allPayments.length !== 1 ? 's' : ''} by payer
                                    name, transaction ID, or phone number.
                                </Text>
                            </View>
                        ) : null
                    }
                    contentContainerStyle={filteredPayments.length === 0 ? { flex: 1 } : { paddingBottom: spacing.xl }}
                    showsVerticalScrollIndicator={false}
                />
            )}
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
    modeTabs: {
        flexDirection: 'row',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        backgroundColor: colors.background,
    },
    modeTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.md,
        backgroundColor: colors.backgroundSecondary,
        borderWidth: 1,
        borderColor: colors.border,
    },
    modeTabActive: {
        backgroundColor: '#00695C',
        borderColor: '#00695C',
    },
    modeTabText: {
        ...typography.small,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    modeTabTextActive: {
        color: '#fff',
    },
    searchBarContainer: {
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.sm,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundSecondary,
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        gap: spacing.sm,
        borderWidth: 1.5,
        borderColor: colors.border,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        ...typography.body,
        color: colors.text,
    },
    resultsSummary: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    resultsCount: {
        ...typography.captionBold,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    resultsTotal: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    resultsTotalAmount: {
        fontWeight: '700',
        color: '#00695C',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    searchHint: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xxxl,
        gap: spacing.md,
    },
    searchHintTitle: {
        ...typography.h4,
        color: colors.text,
        textAlign: 'center',
    },
    searchHintText: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
});
