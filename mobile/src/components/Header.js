/**
 * Republic of Uganda - Local Government HRIS
 * Civic Header Component (Professional Government Standard)
 * Displays Uganda Local Government authority, title, user profile, directorate, and actions (No Emojis)
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

export default function Header({ title, subtitle, rightAction, onRightActionPress }) {
    const { user, logout } = useAuth();

    const getInitials = (name) => {
        if (!name) return 'LG';
        const parts = name.split(' ').filter(Boolean);
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const getActionIcon = (actionText) => {
        if (!actionText) return 'add-circle-outline';
        if (actionText.includes('Enrol')) return 'person-add-outline';
        if (actionText.includes('Leave')) return 'calendar-outline';
        if (actionText.includes('Payroll') || actionText.includes('Run')) return 'flash-outline';
        return 'add-circle-outline';
    };

    return (
        <View style={styles.container}>
            <View style={styles.topRow}>
                <View style={styles.brandingRow}>
                    <View style={styles.emblemBadge}>
                        <Ionicons name="shield-checkmark" size={18} color="#D4AF37" />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.systemTag}>REPUBLIC OF UGANDA • LOCAL GOVT</Text>
                        <Text style={styles.title}>{title || 'HRIS Portal'}</Text>
                        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                    </View>
                </View>

                {user && (
                    <View style={styles.userActions}>
                        {rightAction ? (
                            <TouchableOpacity style={styles.actionBtn} onPress={onRightActionPress} activeOpacity={0.8}>
                                <Ionicons name={getActionIcon(rightAction)} size={13} color="#FFFFFF" style={styles.actionBtnIcon} />
                                <Text style={styles.actionBtnText}>{rightAction}</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.profileBadge} onPress={logout} activeOpacity={0.8}>
                                <View style={styles.avatar}>
                                    <Text style={styles.avatarText}>{getInitials(user.full_name)}</Text>
                                </View>
                                <View style={styles.userInfoCol}>
                                    <Text style={styles.roleTag}>
                                        {user.role === 'hr_admin' ? 'HR ADMIN' : user.role === 'dept_head' ? 'DEPT HEAD' : 'OFFICER'}
                                    </Text>
                                    <View style={styles.logoutRow}>
                                        <Ionicons name="log-out-outline" size={11} color="#EF4444" style={{ marginRight: 2 }} />
                                        <Text style={styles.logoutHint}>Sign Out</Text>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>

            {user && (
                <View style={styles.bannerRow}>
                    <View style={styles.bannerOfficeCol}>
                        <Ionicons name="business-outline" size={12} color="#CBD5E1" style={{ marginRight: 4 }} />
                        <Text style={styles.bannerOffice} numberOfLines={1}>
                            {user.department_name} ({user.department_code})
                        </Text>
                    </View>
                    <View style={styles.bannerEmpCol}>
                        <Ionicons name="id-card-outline" size={12} color="#D4AF37" style={{ marginRight: 4 }} />
                        <Text style={styles.bannerEmpNo}>ID: {user.employee_no}</Text>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#0B2545', // Deep Civic Navy
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 12 : 14,
        paddingBottom: 12,
        borderBottomWidth: 2,
        borderBottomColor: '#D97706', // Civic Gold Accent
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 5,
        elevation: 5,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    brandingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    emblemBadge: {
        width: 38,
        height: 38,
        borderRadius: 6,
        backgroundColor: '#133E6E',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
        borderWidth: 1.2,
        borderColor: '#D4AF37',
    },
    emblemText: {
        fontSize: 14,
        fontWeight: '900',
        color: '#D4AF37',
        letterSpacing: 0.5,
    },
    textContainer: {
        flex: 1,
    },
    systemTag: {
        fontSize: 9,
        fontWeight: '800',
        color: '#D4AF37',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    title: {
        fontSize: 16,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: -0.2,
        marginTop: 1,
    },
    subtitle: {
        fontSize: 10.5,
        color: '#94A3B8',
        marginTop: 1,
    },
    userActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        paddingHorizontal: 7,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 4,
        backgroundColor: '#D97706',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
    },
    userInfoCol: {
        marginLeft: 7,
        marginRight: 2,
    },
    roleTag: {
        fontSize: 8.5,
        fontWeight: '800',
        color: '#F8FAFC',
        letterSpacing: 0.5,
    },
    logoutRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoutHint: {
        fontSize: 9.5,
        color: '#EF4444',
        fontWeight: '600',
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#D97706',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 4,
    },
    actionBtnIcon: {
        marginRight: 4,
    },
    actionBtnText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    bannerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.08)',
    },
    bannerOfficeCol: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 8,
    },
    bannerOffice: {
        color: '#CBD5E1',
        fontSize: 10.5,
        fontWeight: '500',
        flex: 1,
    },
    bannerEmpCol: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    bannerEmpNo: {
        color: '#D4AF37',
        fontSize: 10.5,
        fontWeight: '700',
    },
});
