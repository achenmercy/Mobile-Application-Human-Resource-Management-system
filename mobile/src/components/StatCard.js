/**
 * Republic of Uganda - Local Government HRIS
 * Metric / StatCard Component (Professional Corporate Design)
 * High-clarity civil service KPI card without emojis
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLOR_MAP = {
    blue: {
        bg: '#FFFFFF',
        border: '#E2E8F0',
        accentBar: '#2563EB',
        tagBg: '#EFF6FF',
        tagText: '#1D4ED8',
        valueText: '#0F172A',
        icon: 'people-outline'
    },
    emerald: {
        bg: '#FFFFFF',
        border: '#E2E8F0',
        accentBar: '#059669',
        tagBg: '#ECFDF5',
        tagText: '#047857',
        valueText: '#047857',
        icon: 'cash-outline'
    },
    amber: {
        bg: '#FFFFFF',
        border: '#E2E8F0',
        accentBar: '#D97706',
        tagBg: '#FFFBEB',
        tagText: '#B45309',
        valueText: '#B45309',
        icon: 'calendar-outline'
    },
    purple: {
        bg: '#FFFFFF',
        border: '#E2E8F0',
        accentBar: '#7C3AED',
        tagBg: '#F5F3FF',
        tagText: '#6D28D9',
        valueText: '#0F172A',
        icon: 'business-outline'
    }
};

export default function StatCard({
    title,
    value,
    subtitle,
    categoryTag,
    colorScheme = 'blue',
    badgeText,
    icon,
    onPress
}) {
    const theme = COLOR_MAP[colorScheme] || COLOR_MAP.blue;
    const CardWrapper = onPress ? TouchableOpacity : View;
    const iconName = icon || theme.icon;

    return (
        <CardWrapper
            style={[styles.card, { borderColor: theme.border }]}
            onPress={onPress}
            activeOpacity={0.75}
        >
            <View style={[styles.topAccentBar, { backgroundColor: theme.accentBar }]} />

            <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                    <View style={[styles.iconBox, { backgroundColor: theme.tagBg }]}>
                        <Ionicons name={iconName} size={13} color={theme.accentBar} />
                    </View>
                    {categoryTag && (
                        <View style={[styles.categoryPill, { backgroundColor: theme.tagBg }]}>
                            <Text style={[styles.categoryText, { color: theme.tagText }]}>{categoryTag}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.headerRight}>
                    {badgeText && (
                        <View style={[styles.badge, { backgroundColor: theme.accentBar }]}>
                            <Text style={styles.badgeText}>{badgeText}</Text>
                        </View>
                    )}
                    {onPress && (
                        <Ionicons name="chevron-forward" size={13} color="#94A3B8" style={{ marginLeft: 3 }} />
                    )}
                </View>
            </View>

            <View style={styles.content}>
                <Text style={styles.title} numberOfLines={1}>{title}</Text>
                <Text style={[styles.value, { color: theme.valueText }]} numberOfLines={1}>{value}</Text>
                {subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
            </View>
        </CardWrapper>
    );
}

const styles = StyleSheet.create({
    card: {
        flex: 1,
        minWidth: 145,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        paddingTop: 10,
        margin: 5,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 2,
        position: 'relative',
        overflow: 'hidden',
    },
    topAccentBar: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
        marginTop: 2,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconBox: {
        width: 22,
        height: 22,
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 6,
    },
    categoryPill: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    categoryText: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    badge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    content: {
        marginTop: 2,
    },
    title: {
        fontSize: 11,
        fontWeight: '700',
        color: '#64748B',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    value: {
        fontSize: 18,
        fontWeight: '800',
        marginTop: 3,
        letterSpacing: -0.3,
    },
    subtitle: {
        fontSize: 10.5,
        color: '#94A3B8',
        marginTop: 2,
        fontWeight: '500',
    },
});
