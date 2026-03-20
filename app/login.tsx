import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    StatusBar,
    Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
    const { signIn, isLoading } = useAuth();

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#00695C" />
            <LinearGradient colors={['#00695C', '#00897B', '#26A69A']} style={styles.gradient}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Ionicons name="phone-portrait-outline" size={48} color="#fff" />
                        <View style={styles.mpesaBadge}>
                            <Text style={styles.mpesaBadgeText}>M</Text>
                        </View>
                    </View>
                    <Text style={styles.appName}>Hakikisha Payment Notifier</Text>
                    <Text style={styles.tagline}>Smart payment tracking & notifications</Text>
                </View>

                {/* Features */}
                <View style={styles.featuresContainer}>
                    {features.map((f, i) => (
                        <View key={i} style={styles.featureRow}>
                            <View style={styles.featureIcon}>
                                <Ionicons name={f.icon as any} size={20} color="#E0F2F1" />
                            </View>
                            <View style={styles.featureTextContainer}>
                                <Text style={styles.featureTitle}>{f.title}</Text>
                                <Text style={styles.featureDesc}>{f.desc}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                {/* Login Card */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Get Started</Text>
                    <Text style={styles.cardSubtitle}>
                        Sign in with Kinde to securely track your M-Pesa payments
                    </Text>

                    <TouchableOpacity
                        style={[styles.signInButton, isLoading && styles.signInButtonDisabled]}
                        onPress={signIn}
                        disabled={isLoading}
                        activeOpacity={0.85}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <>
                                <Ionicons name="shield-checkmark" size={20} color="#fff" style={styles.buttonIcon} />
                                <Text style={styles.signInText}>Sign in with Kinde</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <Text style={styles.disclaimer}>
                        Your data is encrypted and securely stored. We never access your banking credentials.
                    </Text>
                </View>

                {/* Footer */}
                <Text style={styles.footerText}>Powered by Kinde Authentication</Text>
            </LinearGradient>
        </View>
    );
}

const features = [
    {
        icon: 'server-outline',
        title: 'Server Mode',
        desc: 'Read M-Pesa SMS & broadcast to clients',
    },
    {
        icon: 'phone-landscape-outline',
        title: 'Client Mode',
        desc: 'Receive real-time payment notifications',
    },
    {
        icon: 'bar-chart-outline',
        title: 'Sales Reports',
        desc: 'Analyze payments by date range & payer',
    },
];

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    gradient: {
        flex: 1,
        paddingHorizontal: spacing.lg,
        paddingTop: 60,
        paddingBottom: spacing.xl,
        justifyContent: 'space-between',
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    logoContainer: {
        width: 80,
        height: 80,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: borderRadius.xxl,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
        position: 'relative',
    },
    mpesaBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#FF5722',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#00695C',
    },
    mpesaBadgeText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '800',
    },
    appName: {
        fontSize: 28,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: -0.5,
        marginBottom: spacing.xs,
    },
    tagline: {
        ...typography.caption,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
    },
    featuresContainer: {
        gap: spacing.md,
        marginBottom: spacing.xl,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    featureIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    featureTextContainer: {
        flex: 1,
    },
    featureTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 2,
    },
    featureDesc: {
        ...typography.small,
        color: 'rgba(255,255,255,0.75)',
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        ...shadows.lg,
    },
    cardTitle: {
        ...typography.h3,
        color: colors.text,
        marginBottom: spacing.xs,
    },
    cardSubtitle: {
        ...typography.caption,
        color: colors.textSecondary,
        marginBottom: spacing.lg,
    },
    signInButton: {
        backgroundColor: '#00695C',
        borderRadius: borderRadius.lg,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        marginBottom: spacing.md,
    },
    signInButtonDisabled: {
        opacity: 0.7,
    },
    buttonIcon: {
        marginRight: 4,
    },
    signInText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    disclaimer: {
        ...typography.tiny,
        color: colors.textTertiary,
        textAlign: 'center',
        lineHeight: 16,
    },
    footerText: {
        ...typography.small,
        color: 'rgba(255,255,255,0.6)',
        textAlign: 'center',
        marginTop: spacing.md,
    },
});
