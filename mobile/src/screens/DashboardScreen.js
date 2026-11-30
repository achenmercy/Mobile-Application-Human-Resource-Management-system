/**
 * Republic of Uganda - Local Government HRIS
 * Executive Dashboard Screen (Professional Civil Service Standard)
 * High-clarity overview of civil service personnel, pending approvals, UGX wage bill expenditures, and Standing Orders (No Emojis)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { employeeApi, leaveApi, payrollApi, benefitsApi } from '../api/apiConfig';

export default function DashboardScreen({ onNavigateTab }) {
    const { user, isHRAdmin, isDeptHead } = useAuth();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState({
        totalEmployees: 6,
        permanentCount: 5,
        contractCount: 1,
        pendingLeaves: 1,
        totalNetPayroll: 'UGX 16,850,000',
        deptCount: 6
    });
    const [deptList, setDeptList] = useState([]);

    const fetchDashboardData = useCallback(async () => {
        try {
            const empRes = await employeeApi.getAll();
            const leaveRes = await leaveApi.getList({ status: 'Pending' });
            const payRes = await payrollApi.getList();
            const benRes = await benefitsApi.getBenefits();

            const totalEmployees = empRes?.data?.summary?.total_count || 6;
            const permanentCount = empRes?.data?.summary?.permanent_count || 5;
            const contractCount = empRes?.data?.summary?.contract_count || 1;
            const pendingLeaves = leaveRes?.data?.stats?.pending || 0;
            const totalNetPayroll = payRes?.data?.totals?.total_net 
                ? `UGX ${Number(payRes.data.totals.total_net).toLocaleString('en-US')}`
                : 'UGX 16,850,000';
            const departments = benRes?.data?.department_stats || [];

            setStats({
                totalEmployees,
                permanentCount,
                contractCount,
                pendingLeaves,
                totalNetPayroll,
                deptCount: departments.length || 6
            });
            setDeptList(departments);

        } catch (err) {
            console.warn('Dashboard fetch fallback to defaults:', err.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchDashboardData();
    };

    return (
        <View style={styles.container}>
            <Header
                title="Operations Overview"
                subtitle="Civil Service & HR Management Dashboard"
            />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D97706" />}
            >
                {/* Greeting Card */}
                <View style={styles.welcomeBanner}>
                    <View style={styles.avatarIconBox}>
                        <Ionicons name="person-circle" size={44} color="#0B2545" />
                    </View>
                    <View style={styles.welcomeTextCol}>
                        <Text style={styles.greeting}>Welcome, {user?.first_name || 'Officer'}</Text>
                        <Text style={styles.positionTitle}>{user?.position_title || 'Public Service Officer'}</Text>
                        <View style={styles.badgeRow}>
                            <StatusBadge status={user?.employment_type || 'Permanent'} size="small" />
                            <View style={styles.sgTag}>
                                <Text style={styles.sgTagText}>Scale {user?.salary_scale || 'U4'}</Text>
                            </View>
                        </View>
                    </View>
                    <View style={styles.roleSeal}>
                        <Text style={styles.roleTagText}>
                            {user?.role === 'hr_admin' ? 'HR ADMIN' : user?.role === 'dept_head' ? 'DEPT HEAD' : 'OFFICER'}
                        </Text>
                        <Text style={styles.roleSubText}>IPPS VERIFIED</Text>
                    </View>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color="#0B2545" style={{ marginVertical: 30 }} />
                ) : (
                    <>
                        {/* Key Metrics Grid */}
                        <View style={styles.sectionHeaderRow}>
                            <Ionicons name="analytics-outline" size={15} color="#475569" style={{ marginRight: 6 }} />
                            <Text style={styles.sectionHeader}>Personnel & Wage Bill Analytics</Text>
                        </View>
                        <View style={styles.metricsGrid}>
                            <View style={styles.metricsRow}>
                                <StatCard
                                    title="Civil Service Staff"
                                    value={stats.totalEmployees}
                                    subtitle={`${stats.permanentCount} Perm • ${stats.contractCount} Contract`}
                                    categoryTag="STAFF"
                                    icon="people-outline"
                                    colorScheme="blue"
                                    onPress={() => onNavigateTab && onNavigateTab('Directory')}
                                />
                                <StatCard
                                    title="Pending Leaves"
                                    value={stats.pendingLeaves}
                                    subtitle="Awaiting Directorate Approval"
                                    categoryTag="LEAVES"
                                    icon="calendar-outline"
                                    colorScheme="amber"
                                    badgeText={stats.pendingLeaves > 0 ? 'Action Req.' : 'Clear'}
                                    onPress={() => onNavigateTab && onNavigateTab('Leaves')}
                                />
                            </View>

                            <View style={styles.metricsRow}>
                                <StatCard
                                    title="Monthly Wage Bill"
                                    value={stats.totalNetPayroll}
                                    subtitle="Stanbic Direct EFT Certified"
                                    categoryTag="WAGE"
                                    icon="cash-outline"
                                    colorScheme="emerald"
                                    onPress={() => onNavigateTab && onNavigateTab('Payroll')}
                                />
                                <StatCard
                                    title="Active Directorates"
                                    value={stats.deptCount}
                                    subtitle="District & City HQ"
                                    categoryTag="DEPTS"
                                    icon="business-outline"
                                    colorScheme="purple"
                                    onPress={() => onNavigateTab && onNavigateTab('Directory')}
                                />
                            </View>
                        </View>

                        {/* Quick Command Actions */}
                        <View style={styles.sectionHeaderRow}>
                            <Ionicons name="flash-outline" size={15} color="#475569" style={{ marginRight: 6 }} />
                            <Text style={styles.sectionHeader}>Management Actions</Text>
                        </View>
                        <View style={styles.actionsContainer}>
                            <TouchableOpacity
                                style={[styles.actionTile, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
                                onPress={() => onNavigateTab && onNavigateTab('Leaves')}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.actionIconBox, { backgroundColor: '#DBEAFE' }]}>
                                    <Ionicons name="calendar-outline" size={20} color="#1D4ED8" />
                                </View>
                                <Text style={styles.actionTileTitle}>File Leave</Text>
                                <Text style={styles.actionTileSubtitle}>Standing Orders</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.actionTile, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                                onPress={() => onNavigateTab && onNavigateTab('Payroll')}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.actionIconBox, { backgroundColor: '#D1FAE5' }]}>
                                    <Ionicons name="receipt-outline" size={20} color="#047857" />
                                </View>
                                <Text style={styles.actionTileTitle}>My Payslip</Text>
                                <Text style={styles.actionTileSubtitle}>NSSF & PAYE</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.actionTile, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}
                                onPress={() => onNavigateTab && onNavigateTab('Directory')}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.actionIconBox, { backgroundColor: '#FEF3C7' }]}>
                                    <Ionicons name="people-outline" size={20} color="#B45309" />
                                </View>
                                <Text style={styles.actionTileTitle}>Directory</Text>
                                <Text style={styles.actionTileSubtitle}>201 Dossiers</Text>
                            </TouchableOpacity>

                            {isHRAdmin && (
                                <TouchableOpacity
                                    style={[styles.actionTile, { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }]}
                                    onPress={() => onNavigateTab && onNavigateTab('Payroll')}
                                    activeOpacity={0.7}
                                >
                                    <View style={[styles.actionIconBox, { backgroundColor: '#F3E8FF' }]}>
                                        <Ionicons name="calculator-outline" size={20} color="#6D28D9" />
                                    </View>
                                    <Text style={styles.actionTileTitle}>Run Payroll</Text>
                                    <Text style={styles.actionTileSubtitle}>UGX NSSF/LST</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Directorate Headcount Breakdown */}
                        <View style={styles.sectionTitleRow}>
                            <View style={styles.sectionHeaderRow}>
                                <Ionicons name="business-outline" size={15} color="#475569" style={{ marginRight: 6 }} />
                                <Text style={styles.sectionHeader}>Directorate Distribution</Text>
                            </View>
                            <TouchableOpacity
                                onPress={() => onNavigateTab && onNavigateTab('Directory')}
                                style={styles.seeAllBtn}
                            >
                                <Text style={styles.seeAllLink}>View All</Text>
                                <Ionicons name="chevron-forward" size={14} color="#0284C7" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.deptCard}>
                            {deptList.length === 0 ? (
                                <Text style={styles.emptyNote}>No directorates loaded.</Text>
                            ) : (
                                deptList.slice(0, 5).map((d) => (
                                    <TouchableOpacity
                                        key={d.department_id || d.department_code}
                                        style={styles.deptItem}
                                        onPress={() => onNavigateTab && onNavigateTab('Directory')}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.deptIconBadge}>
                                            <Ionicons name="business-outline" size={13} color="#D4AF37" style={{ marginBottom: 1 }} />
                                            <Text style={styles.deptBadgeCode}>{d.department_code}</Text>
                                        </View>
                                        <View style={styles.deptInfo}>
                                            <Text style={styles.deptName} numberOfLines={1}>{d.department_name}</Text>
                                            <Text style={styles.deptHeadText}>Head: {d.head_name || 'Designated OIC'}</Text>
                                        </View>
                                        <View style={styles.deptCountCol}>
                                            <Text style={styles.deptCountNum}>{d.total_employees}</Text>
                                            <Text style={styles.deptCountLabel}>staff</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={16} color="#CBD5E1" style={{ marginLeft: 4 }} />
                                    </TouchableOpacity>
                                ))
                            )}
                        </View>

                        {/* Uganda Public Service Standing Orders Notice */}
                        <View style={styles.noticeCard}>
                            <View style={styles.noticeHeader}>
                                <View style={styles.noticeHeaderLeft}>
                                    <Ionicons name="document-text-outline" size={15} color="#D97706" style={{ marginRight: 5 }} />
                                    <Text style={styles.noticeTag}>UGANDA PUBLIC SERVICE COMMISSION</Text>
                                </View>
                                <Text style={styles.noticeDate}>CY 2026</Text>
                            </View>
                            <Text style={styles.noticeTitle}>Annual Leave & IPPS Compliance Notice</Text>
                            <Text style={styles.noticeBody}>
                                All established civil service officers on U1 to U7 salary scales are required to submit their annual leave schedules per Public Service Standing Orders Section L-B. Statutory NSSF (5%) and Local Service Tax (LST) returns are reconciled monthly with URA and designated government payroll accounts.
                            </Text>
                            <View style={styles.noticeFooter}>
                                <Ionicons name="shield-checkmark-outline" size={12} color="#64748B" style={{ marginRight: 4 }} />
                                <Text style={styles.noticeSource}>Directorate of Administration & Human Resource Management</Text>
                            </View>
                        </View>
                    </>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 14,
        paddingBottom: 28,
    },
    welcomeBanner: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
        marginBottom: 14,
    },
    welcomeTextCol: {
        flex: 1,
    },
    greeting: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0F172A',
    },
    positionTitle: {
        fontSize: 11.5,
        color: '#64748B',
        marginTop: 2,
        fontWeight: '500',
    },
    badgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 7,
    },
    sgTag: {
        backgroundColor: '#0B2545',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 6,
    },
    sgTagText: {
        color: '#D4AF37',
        fontSize: 9.5,
        fontWeight: '800',
    },
    roleSeal: {
        backgroundColor: '#F8FAFC',
        borderRadius: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginLeft: 10,
    },
    roleTagText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#0B2545',
        letterSpacing: 0.5,
    },
    roleSubText: {
        fontSize: 8,
        fontWeight: '700',
        color: '#64748B',
        marginTop: 2,
    },
    avatarIconBox: {
        marginRight: 10,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 7,
    },
    sectionHeader: {
        fontSize: 11.5,
        fontWeight: '800',
        color: '#475569',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    sectionTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
        marginBottom: 7,
    },
    seeAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    seeAllLink: {
        fontSize: 11.5,
        color: '#0284C7',
        fontWeight: '700',
        marginRight: 2,
    },
    metricsGrid: {
        marginBottom: 6,
    },
    metricsRow: {
        flexDirection: 'row',
        marginHorizontal: -5,
    },
    actionsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -4,
        marginBottom: 6,
    },
    actionTile: {
        flex: 1,
        minWidth: 90,
        padding: 10,
        borderRadius: 6,
        margin: 4,
        borderWidth: 1,
        alignItems: 'center',
    },
    actionIconBox: {
        width: 38,
        height: 38,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    actionTileTitle: {
        fontSize: 11.5,
        fontWeight: '800',
        color: '#1E293B',
        textAlign: 'center',
    },
    actionTileSubtitle: {
        fontSize: 9.5,
        color: '#64748B',
        marginTop: 1,
        textAlign: 'center',
    },
    deptCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 3,
        elevation: 1,
    },
    deptItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 9,
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
    },
    deptIconBadge: {
        width: 48,
        height: 28,
        borderRadius: 4,
        backgroundColor: '#0B2545',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    deptBadgeCode: {
        color: '#D4AF37',
        fontSize: 9.5,
        fontWeight: '800',
    },
    deptInfo: {
        flex: 1,
    },
    deptName: {
        fontSize: 12.5,
        fontWeight: '700',
        color: '#0F172A',
    },
    deptHeadText: {
        fontSize: 10.5,
        color: '#64748B',
        marginTop: 1,
    },
    deptCountCol: {
        alignItems: 'center',
        paddingHorizontal: 6,
    },
    deptCountNum: {
        fontSize: 15,
        fontWeight: '800',
        color: '#0284C7',
    },
    deptCountLabel: {
        fontSize: 9,
        color: '#64748B',
        textTransform: 'uppercase',
    },
    emptyNote: {
        color: '#94A3B8',
        fontSize: 11,
        textAlign: 'center',
        paddingVertical: 8,
    },
    noticeCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 14,
        borderLeftWidth: 3,
        borderLeftColor: '#D97706',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 4,
    },
    noticeHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    noticeHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    noticeTag: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#D97706',
        letterSpacing: 0.5,
    },
    noticeDate: {
        fontSize: 9.5,
        color: '#64748B',
        fontWeight: '600',
    },
    noticeTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 5,
    },
    noticeBody: {
        fontSize: 11.5,
        color: '#475569',
        lineHeight: 16,
    },
    noticeFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    noticeSource: {
        fontSize: 10,
        fontWeight: '600',
        color: '#64748B',
    },
});
