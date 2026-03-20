import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    Switch,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useAppContext } from '@/context/AppContext';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import { blink } from '@/lib/blink';

export default function SettingsScreen() {
    const { user, signOut } = useAuth();
    const { settings, recipients, updateMode, addRecipient, removeRecipient, toggleRecipient, isServerMode } =
        useAppContext();

    const [showAddRecipient, setShowAddRecipient] = useState(false);
    const [newPhone, setNewPhone] = useState('');
    const [newName, setNewName] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const handleAddRecipient = useCallback(async () => {
        if (!newPhone.trim()) {
            Alert.alert('Error', 'Please enter a phone number');
            return;
        }
        // Basic validation
        const cleaned = newPhone.replace(/\D/g, '');
        if (cleaned.length < 9) {
            Alert.alert('Error', 'Please enter a valid phone number');
            return;
        }
        setIsAdding(true);
        await addRecipient(newPhone.trim(), newName.trim());
        setNewPhone('');
        setNewName('');
        setShowAddRecipient(false);
        setIsAdding(false);
    }, [newPhone, newName, addRecipient]);

    const handleRemoveRecipient = useCallback(
        (id: string, name: string) => {
            Alert.alert('Remove Recipient', `Remove ${name || 'this number'} from notifications?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => removeRecipient(id) },
            ]);
        },
        [removeRecipient]
    );

    const handleSignOut = useCallback(() => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: signOut },
        ]);
    }, [signOut]);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Settings</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* User Profile Card */}
                <View style={styles.profileCard}>
                    <View style={styles.profileAvatar}>
                        <Text style={styles.profileAvatarText}>
                            {user?.name?.charAt(0)?.toUpperCase() || '?'}
                        </Text>
                    </View>
                    <View style={styles.profileInfo}>
                        <Text style={styles.profileName}>{user?.name || 'Unknown User'}</Text>
                        <Text style={styles.profileEmail}>{user?.email || ''}</Text>
                        <View style={styles.profileBadge}>
                            <Ionicons name="shield-checkmark-outline" size={12} color="#00695C" />
                            <Text style={styles.profileBadgeText}>Kinde Verified</Text>
                        </View>
                    </View>
                </View>

                {/* Mode Section */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionHeaderText}>APP MODE</Text>
                </View>

                <View style={styles.modeCard}>
                    <TouchableOpacity
                        style={[styles.modeOption, !isServerMode && styles.modeOptionActive]}
                        onPress={() => updateMode('client')}
                    >
                        <View style={styles.modeIconContainer}>
                            <Ionicons
                                name="phone-landscape-outline"
                                size={22}
                                color={!isServerMode ? '#00695C' : colors.textSecondary}
                            />
                        </View>
                        <View style={styles.modeTextContainer}>
                            <Text style={[styles.modeName, !isServerMode && styles.modeNameActive]}>
                                Client Mode
                            </Text>
                            <Text style={styles.modeDesc}>
                                Receive payment notifications from a server device
                            </Text>
                        </View>
                        {!isServerMode && (
                            <Ionicons name="checkmark-circle" size={20} color="#00695C" />
                        )}
                    </TouchableOpacity>

                    <View style={styles.modeDivider} />

                    <TouchableOpacity
                        style={[styles.modeOption, isServerMode && styles.modeOptionActive]}
                        onPress={() => updateMode('server')}
                    >
                        <View style={styles.modeIconContainer}>
                            <Ionicons
                                name="server-outline"
                                size={22}
                                color={isServerMode ? '#FF5722' : colors.textSecondary}
                            />
                        </View>
                        <View style={styles.modeTextContainer}>
                            <Text style={[styles.modeName, isServerMode && { color: '#FF5722' }]}>
                                Server Mode
                            </Text>
                            <Text style={styles.modeDesc}>
                                Read M-Pesa SMS and broadcast to client devices
                            </Text>
                        </View>
                        {isServerMode && (
                            <Ionicons name="checkmark-circle" size={20} color="#FF5722" />
                        )}
                    </TouchableOpacity>
                </View>

                {/* Notification Recipients */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionHeaderText}>NOTIFICATION RECIPIENTS</Text>
                    <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => setShowAddRecipient(true)}
                    >
                        <Ionicons name="add" size={16} color="#fff" />
                        <Text style={styles.addButtonText}>Add</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.card}>
                    {recipients.length === 0 ? (
                        <View style={styles.emptyRecipients}>
                            <Ionicons name="people-outline" size={32} color={colors.textTertiary} />
                            <Text style={styles.emptyRecipientsText}>
                                No recipients yet. Add phone numbers to notify when payments arrive.
                            </Text>
                        </View>
                    ) : (
                        recipients.map((r, i) => (
                            <View
                                key={r.id}
                                style={[styles.recipientItem, i < recipients.length - 1 && styles.recipientItemBorder]}
                            >
                                <View style={styles.recipientAvatar}>
                                    <Ionicons name="person" size={16} color="#00695C" />
                                </View>
                                <View style={styles.recipientInfo}>
                                    {r.name ? <Text style={styles.recipientName}>{r.name}</Text> : null}
                                    <Text style={styles.recipientPhone}>{r.phoneNumber}</Text>
                                </View>
                                <Switch
                                    value={Number(r.isActive) > 0}
                                    onValueChange={(val) => toggleRecipient(r.id, val)}
                                    trackColor={{ false: colors.border, true: '#A5D6A7' }}
                                    thumbColor={Number(r.isActive) > 0 ? '#00695C' : colors.textTertiary}
                                />
                                <TouchableOpacity
                                    onPress={() => handleRemoveRecipient(r.id, r.name || r.phoneNumber)}
                                    style={styles.deleteButton}
                                >
                                    <Ionicons name="trash-outline" size={16} color={colors.error} />
                                </TouchableOpacity>
                            </View>
                        ))
                    )}
                </View>

                {/* Notification Settings */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionHeaderText}>NOTIFICATIONS</Text>
                </View>

                <View style={styles.card}>
                    <View style={styles.settingRow}>
                        <View style={styles.settingIcon}>
                            <Ionicons name="chatbubble-outline" size={18} color="#00695C" />
                        </View>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingName}>SMS Notifications</Text>
                            <Text style={styles.settingDesc}>Send SMS to recipients on payment</Text>
                        </View>
                        <Switch
                            value={Number(settings?.notifyViaSms) > 0}
                            trackColor={{ false: colors.border, true: '#A5D6A7' }}
                            thumbColor={Number(settings?.notifyViaSms) > 0 ? '#00695C' : colors.textTertiary}
                        />
                    </View>
                    <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
                        <View style={styles.settingIcon}>
                            <Ionicons name="notifications-outline" size={18} color="#00695C" />
                        </View>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingName}>Push Notifications</Text>
                            <Text style={styles.settingDesc}>In-app push alerts on payment</Text>
                        </View>
                        <Switch
                            value={Number(settings?.notifyViaPush) > 0}
                            trackColor={{ false: colors.border, true: '#A5D6A7' }}
                            thumbColor={Number(settings?.notifyViaPush) > 0 ? '#00695C' : colors.textTertiary}
                        />
                    </View>
                </View>

                {/* M-Pesa SMS Formats */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionHeaderText}>SUPPORTED SMS FORMATS</Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.formatNote}>
                        The app automatically parses these M-Pesa SMS formats:
                    </Text>
                    {[
                        'Standard: "ABC123 confirmed. Ksh1,500 received from JOHN DOE..."',
                        'Paybill: "ABC123 confirmed. on 12/3/24 at 2:30 PM Ksh500..."',
                        'Buy Goods: "ABC123 confirmed on 12/3/24 at 2:30 PM Ksh500 received..."',
                    ].map((fmt, i) => (
                        <View key={i} style={styles.formatRow}>
                            <Ionicons name="checkmark-circle-outline" size={14} color={colors.success} />
                            <Text style={styles.formatText}>{fmt}</Text>
                        </View>
                    ))}
                </View>

                {/* Sign Out */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionHeaderText}>ACCOUNT</Text>
                </View>

                <View style={styles.card}>
                    <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
                        <Ionicons name="log-out-outline" size={20} color={colors.error} />
                        <Text style={styles.signOutText}>Sign Out</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.versionText}>Hakikisha Payment Notifier v1.0.0</Text>

                <View style={{ height: spacing.xl }} />
            </ScrollView>

            {/* Add Recipient Modal */}
            <Modal
                visible={showAddRecipient}
                transparent
                animationType="slide"
                onRequestClose={() => setShowAddRecipient(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Add Recipient</Text>
                            <TouchableOpacity onPress={() => setShowAddRecipient(false)}>
                                <Ionicons name="close-circle" size={28} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.modalDesc}>
                            Add a phone number to receive payment notifications when this device is in Server Mode.
                        </Text>

                        <TextInput
                            style={styles.modalInput}
                            value={newPhone}
                            onChangeText={setNewPhone}
                            placeholder="+254712345678 or 0712345678"
                            placeholderTextColor={colors.textTertiary}
                            keyboardType="phone-pad"
                            autoFocus
                        />
                        <TextInput
                            style={styles.modalInput}
                            value={newName}
                            onChangeText={setNewName}
                            placeholder="Name (optional)"
                            placeholderTextColor={colors.textTertiary}
                        />

                        <TouchableOpacity
                            style={[styles.modalButton, isAdding && { opacity: 0.7 }]}
                            onPress={handleAddRecipient}
                            disabled={isAdding}
                        >
                            <Ionicons name="add-circle-outline" size={18} color="#fff" />
                            <Text style={styles.modalButtonText}>
                                {isAdding ? 'Adding...' : 'Add Recipient'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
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
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        margin: spacing.md,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        gap: spacing.md,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    profileAvatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#00695C',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileAvatarText: {
        fontSize: 22,
        fontWeight: '800',
        color: '#fff',
    },
    profileInfo: {
        flex: 1,
    },
    profileName: {
        ...typography.h4,
        color: colors.text,
        marginBottom: 2,
    },
    profileEmail: {
        ...typography.caption,
        color: colors.textSecondary,
        marginBottom: spacing.xs,
    },
    profileBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#E0F2F1',
        alignSelf: 'flex-start',
        borderRadius: borderRadius.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
    },
    profileBadgeText: {
        ...typography.tiny,
        color: '#00695C',
        fontWeight: '600',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xs,
    },
    sectionHeaderText: {
        ...typography.tiny,
        color: colors.textTertiary,
        fontWeight: '700',
        letterSpacing: 1,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#00695C',
        borderRadius: borderRadius.full,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        gap: 4,
    },
    addButtonText: {
        ...typography.small,
        color: '#fff',
        fontWeight: '700',
    },
    card: {
        backgroundColor: colors.background,
        marginHorizontal: spacing.md,
        borderRadius: borderRadius.lg,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        marginBottom: spacing.xs,
    },
    modeCard: {
        backgroundColor: colors.background,
        marginHorizontal: spacing.md,
        borderRadius: borderRadius.lg,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        marginBottom: spacing.xs,
    },
    modeOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        gap: spacing.md,
    },
    modeOptionActive: {
        backgroundColor: '#F1F8E9',
    },
    modeIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.backgroundSecondary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modeTextContainer: {
        flex: 1,
    },
    modeName: {
        ...typography.captionBold,
        color: colors.text,
        marginBottom: 2,
    },
    modeNameActive: {
        color: '#00695C',
    },
    modeDesc: {
        ...typography.small,
        color: colors.textSecondary,
    },
    modeDivider: {
        height: 1,
        backgroundColor: colors.border,
        marginHorizontal: spacing.md,
    },
    emptyRecipients: {
        padding: spacing.lg,
        alignItems: 'center',
        gap: spacing.sm,
    },
    emptyRecipientsText: {
        ...typography.caption,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    recipientItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        gap: spacing.sm,
    },
    recipientItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    recipientAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#E0F2F1',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recipientInfo: {
        flex: 1,
    },
    recipientName: {
        ...typography.captionBold,
        color: colors.text,
    },
    recipientPhone: {
        ...typography.small,
        color: colors.textSecondary,
    },
    deleteButton: {
        padding: spacing.xs,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        gap: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    settingIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#E0F2F1',
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingInfo: {
        flex: 1,
    },
    settingName: {
        ...typography.captionBold,
        color: colors.text,
    },
    settingDesc: {
        ...typography.small,
        color: colors.textSecondary,
    },
    formatNote: {
        ...typography.caption,
        color: colors.textSecondary,
        padding: spacing.md,
        paddingBottom: spacing.sm,
    },
    formatRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
    },
    formatText: {
        ...typography.small,
        color: colors.textSecondary,
        flex: 1,
        lineHeight: 18,
    },
    signOutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
    },
    signOutText: {
        ...typography.body,
        color: colors.error,
        fontWeight: '600',
    },
    versionText: {
        ...typography.small,
        color: colors.textTertiary,
        textAlign: 'center',
        paddingVertical: spacing.md,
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
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    modalTitle: {
        ...typography.h4,
        color: colors.text,
    },
    modalDesc: {
        ...typography.caption,
        color: colors.textSecondary,
        marginBottom: spacing.lg,
    },
    modalInput: {
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: borderRadius.md,
        padding: spacing.md,
        ...typography.body,
        color: colors.text,
        marginBottom: spacing.sm,
        backgroundColor: colors.backgroundSecondary,
    },
    modalButton: {
        backgroundColor: '#00695C',
        borderRadius: borderRadius.lg,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        marginTop: spacing.sm,
    },
    modalButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
});
