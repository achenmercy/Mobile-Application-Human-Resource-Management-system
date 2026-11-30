/**
 * Republic of Uganda - Local Government HRIS
 * Status Badge Component (Professional Minimalist Design)
 * Clean semantic indicators with colored dots and refined typography (No Emojis)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const STATUS_CONFIGS = {
    // Leave Statuses
    Pending: {
        bg: '#FEF3C7',
        border: '#FDE68A',
        text: '#B45309',
        dot: '#D97706',
        label: 'Pending'
    },
    Approved: {
        bg: '#ECFDF5',
        border: '#A7F3D0',
        text: '#047857',
        dot: '#059669',
        label: 'Approved'
    },
    Rejected: {
        bg: '#FEF2F2',
        border: '#FECACA',
        text: '#B91C1C',
        dot: '#DC2626',
        label: 'Rejected'
    },
    Cancelled: {
        bg: '#F1F5F9',
        border: '#E2E8F0',
        text: '#475569',
        dot: '#94A3B8',
        label: 'Cancelled'
    },

    // Employment Types
    Permanent: {
        bg: '#EFF6FF',
        border: '#BFDBFE',
        text: '#1D4ED8',
        dot: '#2563EB',
        label: 'Permanent'
    },
    Contract: {
        bg: '#F5F3FF',
        border: '#DDD6FE',
        text: '#6D28D9',
        dot: '#7C3AED',
        label: 'Contract'
    },
    Probationary: {
        bg: '#FFFBEB',
        border: '#FDE68A',
        text: '#B45309',
        dot: '#D97706',
        label: 'Probationary'
    },
    Temporary: {
        bg: '#F0FDFA',
        border: '#99F6E4',
        text: '#0F766E',
        dot: '#0D9488',
        label: 'Temporary'
    },
    Casual: {
        bg: '#FEF3C7',
        border: '#FDE68A',
        text: '#92400E',
        dot: '#D97706',
        label: 'Casual'
    },

    // Payroll Statuses
    Certified: {
        bg: '#ECFDF5',
        border: '#A7F3D0',
        text: '#047857',
        dot: '#059669',
        label: 'Certified'
    },
    Generated: {
        bg: '#FEF3C7',
        border: '#FDE68A',
        text: '#B45309',
        dot: '#D97706',
        label: 'Generated'
    },
    Released: {
        bg: '#F0FDF4',
        border: '#BBF7D0',
        text: '#15803D',
        dot: '#16A34A',
        label: 'Released'
    },

    // General
    Active: {
        bg: '#ECFDF5',
        border: '#A7F3D0',
        text: '#065F46',
        dot: '#10B981',
        label: 'Active'
    },
    Inactive: {
        bg: '#F1F5F9',
        border: '#E2E8F0',
        text: '#475569',
        dot: '#64748B',
        label: 'Inactive'
    }
};

export default function StatusBadge({ status, size = 'medium', customLabel }) {
    const config = STATUS_CONFIGS[status] || {
        bg: '#F1F5F9',
        border: '#CBD5E1',
        text: '#334155',
        dot: '#64748B',
        label: status || 'Unknown'
    };

    const isSmall = size === 'small';

    return (
        <View
            style={[
                styles.badge,
                { backgroundColor: config.bg, borderColor: config.border },
                isSmall && styles.badgeSmall
            ]}
        >
            <View style={[styles.dot, { backgroundColor: config.dot }, isSmall && styles.dotSmall]} />
            <Text
                style={[
                    styles.text,
                    { color: config.text },
                    isSmall && styles.textSmall
                ]}
            >
                {customLabel || config.label}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3.5,
        borderRadius: 6,
        borderWidth: 1,
        alignSelf: 'flex-start',
    },
    badgeSmall: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 5,
    },
    dotSmall: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        marginRight: 4,
    },
    text: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    textSmall: {
        fontSize: 9.5,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
});
