/**
 * Republic of Uganda - Local Government HRIS
 * Payroll & Payslip Breakdown Screen (Professional Government Standard)
 * Detailed civil service earnings, statutory deductions (NSSF 5%, Local Service Tax, Welfare, URA PAYE), and batch payroll processing (No Emojis)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Modal,
    ScrollView,
    TextInput,
    ActivityIndicator,
    Alert,
    RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { payrollApi } from '../api/apiConfig';

export default function PayrollPayslipScreen() {
    const { user, isHRAdmin } = useAuth();

    const [periods, setPeriods] = useState([]);
    const [selectedPeriodId, setSelectedPeriodId] = useState(null);
    const [payslips, setPayslips] = useState([]);
    const [totals, setTotals] = useState({ total_gross: 0, total_deductions: 0, total_net: 0, count: 0, currency: 'UGX' });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Payslip Breakdown Modal
    const [activePayslip, setActivePayslip] = useState(null);
    const [showSlipModal, setShowSlipModal] = useState(false);

    // Batch Process Modal (HR Admin)
    const [showProcessModal, setShowProcessModal] = useState(false);
    const [processSubmitting, setProcessSubmitting] = useState(false);
    const [processForm, setProcessForm] = useState({
        name: 'October 2026 Monthly Civil Service Payroll',
        start_date: '2026-10-01',
        end_date: '2026-10-31',
        payout_date: '2026-10-28'
    });

    const fetchPayrollData = useCallback(async () => {
        try {
            const params = {};
            if (selectedPeriodId) params.period_id = selectedPeriodId;
            if (!isHRAdmin && user?.employee_id) {
                params.employee_id = user.employee_id;
            }

            const res = await payrollApi.getList(params);
            if (res.success && res.data) {
                setPeriods(res.data.periods || []);
                setPayslips(res.data.payslips || []);
                if (res.data.totals) setTotals(res.data.totals);
                if (!selectedPeriodId && res.data.selected_period) {
                    setSelectedPeriodId(res.data.selected_period);
                }
            }
        } catch (err) {
            console.warn('Payroll fetch error:', err.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [selectedPeriodId, isHRAdmin, user?.employee_id]);

    useEffect(() => {
        fetchPayrollData();
    }, [fetchPayrollData]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchPayrollData();
    };

    // Open Payslip Modal
    const handleViewPayslip = async (slip) => {
        setActivePayslip(slip);
        setShowSlipModal(true);
        try {
            const res = await payrollApi.getById(slip.id);
            if (res.success && res.data) {
                setActivePayslip(res.data);
            }
        } catch (e) {
            // fallback to slip already passed
        }
    };

    // Submit Batch Payroll Processing
    const handleRunPayroll = async () => {
        if (!processForm.name || !processForm.start_date || !processForm.end_date) {
            Alert.alert('Required Fields', 'Please enter period description and start/end dates.');
            return;
        }

        setProcessSubmitting(true);
        try {
            const res = await payrollApi.process({
                ...processForm,
                processed_by: user?.employee_id || 1
            });
            if (res.success) {
                Alert.alert('Payroll Certified', res.message || 'Uganda Local Government payroll run completed successfully.');
                setShowProcessModal(false);
                setSelectedPeriodId(res.data.period_id);
                fetchPayrollData();
            }
        } catch (err) {
            Alert.alert('Processing Failed', err.message || 'Error executing payroll run.');
        } finally {
            setProcessSubmitting(false);
        }
    };

    const renderPayslipCard = ({ item }) => (
        <TouchableOpacity
            style={styles.slipCard}
            onPress={() => handleViewPayslip(item)}
            activeOpacity={0.7}
        >
            <View style={styles.slipCardHeader}>
                <View style={styles.slipAvatarInitials}>
                    <Text style={styles.slipAvatarText}>
                        {item.full_name ? item.full_name.split(' ').map(n => n[0]).slice(0, 2).join('') : 'PS'}
                    </Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.slipEmpName}>{item.full_name}</Text>
                    <Text style={styles.slipDept}>
                        {item.position_title} • {item.salary_scale || 'U' + item.salary_grade} • {item.department_code}
                    </Text>
                </View>
                <StatusBadge status={item.status} size="small" />
            </View>

            <View style={styles.slipNumbersRow}>
                <View style={styles.numCol}>
                    <View style={styles.numLabelRow}>
                        <Ionicons name="arrow-up-circle-outline" size={11} color="#059669" style={{ marginRight: 3 }} />
                        <Text style={styles.numLabel}>Gross</Text>
                    </View>
                    <Text style={styles.grossVal}>
                        UGX {Number(item.gross_compensation).toLocaleString('en-US')}
                    </Text>
                </View>
                <View style={styles.numCol}>
                    <View style={styles.numLabelRow}>
                        <Ionicons name="arrow-down-circle-outline" size={11} color="#DC2626" style={{ marginRight: 3 }} />
                        <Text style={styles.numLabel}>Deductions</Text>
                    </View>
                    <Text style={styles.deductVal}>
                        -UGX {Number(item.total_deductions).toLocaleString('en-US')}
                    </Text>
                </View>
                <View style={styles.numColRight}>
                    <View style={[styles.numLabelRow, { justifyContent: 'flex-end' }]}>
                        <Ionicons name="cash-outline" size={11} color="#0284C7" style={{ marginRight: 3 }} />
                        <Text style={styles.numLabel}>Net Take-Home</Text>
                    </View>
                    <Text style={styles.netVal}>
                        UGX {Number(item.net_pay).toLocaleString('en-US')}
                    </Text>
                </View>
            </View>

            <View style={styles.slipCardFooter}>
                <View style={styles.slipPeriodRow}>
                    <Ionicons name="calendar-outline" size={11} color="#64748B" style={{ marginRight: 4 }} />
                    <Text style={styles.slipFooterPeriod}>{item.period_name}</Text>
                </View>
                <View style={styles.viewSlipPromptRow}>
                    <Text style={styles.viewSlipPrompt}>View Digital Payslip</Text>
                    <Ionicons name="chevron-forward" size={13} color="#0284C7" style={{ marginLeft: 2 }} />
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Header
                title="Payroll & Payslips"
                subtitle="Civil Service Compensation & Statutory Returns (UGX)"
                rightAction={isHRAdmin ? 'Run Payroll' : null}
                onRightActionPress={() => setShowProcessModal(true)}
            />

            {/* Period Selector Tabs */}
            <View style={styles.periodBar}>
                <View style={styles.periodBarHeaderRow}>
                    <Ionicons name="calendar-outline" size={11} color="#D4AF37" style={{ marginRight: 5 }} />
                    <Text style={styles.periodBarLabel}>PAYROLL SCHEDULE:</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodScroll}>
                    {periods.map((p) => (
                        <TouchableOpacity
                            key={p.id}
                            style={[styles.periodChip, selectedPeriodId === p.id && styles.periodChipActive]}
                            onPress={() => setSelectedPeriodId(p.id)}
                        >
                            <Text style={[styles.periodChipText, selectedPeriodId === p.id && styles.periodChipTextActive]}>
                                {p.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Totals Summary Card */}
            <View style={styles.totalsCard}>
                <View style={styles.totalBlock}>
                    <View style={styles.totalHeaderRow}>
                        <Ionicons name="wallet-outline" size={16} color="#D4AF37" style={{ marginRight: 6 }} />
                        <Text style={styles.totalBlockLabel}>Total Net Wage Bill Disbursement</Text>
                    </View>
                    <Text style={styles.totalNetText}>
                        UGX {Number(totals.total_net).toLocaleString('en-US')}
                    </Text>
                </View>
                <View style={styles.totalsSubRow}>
                    <View style={styles.subStatItem}>
                        <Ionicons name="trending-up-outline" size={11} color="#059669" style={{ marginRight: 3 }} />
                        <Text style={styles.totalSubText}>
                            Gross: UGX {Number(totals.total_gross).toLocaleString('en-US')}
                        </Text>
                    </View>
                    <Text style={styles.totalSubDivider}>•</Text>
                    <View style={styles.subStatItem}>
                        <Ionicons name="trending-down-outline" size={11} color="#DC2626" style={{ marginRight: 3 }} />
                        <Text style={styles.totalSubText}>
                            Deductions: UGX {Number(totals.total_deductions).toLocaleString('en-US')}
                        </Text>
                    </View>
                    <Text style={styles.totalSubDivider}>•</Text>
                    <View style={styles.subStatItem}>
                        <Ionicons name="people-outline" size={11} color="#475569" style={{ marginRight: 3 }} />
                        <Text style={styles.totalSubText}>{totals.count} staff</Text>
                    </View>
                </View>
            </View>

            {/* Payslip List */}
            {loading ? (
                <ActivityIndicator size="large" color="#0B2545" style={{ marginTop: 40 }} />
            ) : (
                <FlatList
                    data={payslips}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderPayslipCard}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D97706" />}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="receipt-outline" size={36} color="#CBD5E1" style={{ marginBottom: 8 }} />
                            <Text style={styles.emptyTitle}>No payslips for this period</Text>
                            <Text style={styles.emptySubtitle}>Select another schedule or execute a payroll run.</Text>
                        </View>
                    }
                />
            )}

            {/* Digital Payslip Breakdown Modal */}
            <Modal visible={showSlipModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalHeaderTag}>OFFICIAL UGANDA CIVIL SERVICE PAYSLIP</Text>
                                <Text style={styles.modalHeaderTitle}>
                                    {activePayslip?.period_name || 'Monthly Pay Voucher'}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowSlipModal(false)} style={styles.closeBtn}>
                                <Ionicons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        {activePayslip && (
                            <ScrollView style={styles.modalScroll}>
                                {/* Uganda Official Banner */}
                                <View style={styles.payslipBanner}>
                                    <Ionicons name="shield-checkmark" size={24} color="#D4AF37" style={{ alignSelf: 'center', marginBottom: 4 }} />
                                    <Text style={styles.payslipGovHeader}>REPUBLIC OF UGANDA</Text>
                                    <Text style={styles.payslipCityHeader}>MINISTRY OF LOCAL GOVERNMENT • DISTRICT ADMINISTRATION</Text>
                                    <Text style={styles.payslipOfficeHeader}>DIRECTORATE OF FINANCE & LOCAL GOVERNMENT TREASURY</Text>
                                    <View style={styles.bannerDivider} />
                                    <View style={styles.slipEmployeeInfoRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.slipOwnerName}>{activePayslip.full_name}</Text>
                                            <Text style={styles.slipOwnerPosition}>{activePayslip.position_title}</Text>
                                            <Text style={styles.slipOwnerDept}>{activePayslip.department_name}</Text>
                                        </View>
                                        <View style={styles.slipMetaCol}>
                                            <Text style={styles.slipMetaTag}>ID: {activePayslip.employee_no}</Text>
                                            <Text style={styles.slipMetaTag}>Scale: {activePayslip.salary_scale || 'U4'}</Text>
                                            <StatusBadge status={activePayslip.status} size="small" />
                                        </View>
                                    </View>
                                </View>

                                {/* Uganda Statutory & Government Identifiers */}
                                <View style={styles.statIdsRow}>
                                    <View style={styles.statIdChip}>
                                        <Ionicons name="finger-print-outline" size={11} color="#0B2545" style={{ marginRight: 3 }} />
                                        <Text style={styles.statIdText}>NIN: {activePayslip.nin || 'CM8001234567AB'}</Text>
                                    </View>
                                    <View style={styles.statIdChip}>
                                        <Ionicons name="id-card-outline" size={11} color="#0B2545" style={{ marginRight: 3 }} />
                                        <Text style={styles.statIdText}>IPPS: {activePayslip.ipps_no || 'IPPS-100234'}</Text>
                                    </View>
                                    <View style={styles.statIdChip}>
                                        <Ionicons name="shield-outline" size={11} color="#0B2545" style={{ marginRight: 3 }} />
                                        <Text style={styles.statIdText}>NSSF: {activePayslip.nssf_no || 'NSSF-10023456'}</Text>
                                    </View>
                                    <View style={styles.statIdChip}>
                                        <Ionicons name="receipt-outline" size={11} color="#0B2545" style={{ marginRight: 3 }} />
                                        <Text style={styles.statIdText}>URA TIN: {activePayslip.tin || '1001234567'}</Text>
                                    </View>
                                </View>

                                {/* Two-Column Table: Earnings vs Deductions */}
                                <View style={styles.tablesContainer}>
                                    {/* Earnings Column */}
                                    <View style={styles.tableCol}>
                                        <View style={styles.tableColHeaderRow}>
                                            <Ionicons name="trending-up-outline" size={12} color="#059669" style={{ marginRight: 4 }} />
                                            <Text style={styles.tableColTitle}>GROSS EARNINGS</Text>
                                        </View>
                                        <View style={styles.tableItemRow}>
                                            <Text style={styles.itemLabel}>Basic Salary:</Text>
                                            <Text style={styles.itemVal}>
                                                {Number(activePayslip.basic_salary).toLocaleString()}
                                            </Text>
                                        </View>
                                        <View style={styles.tableItemRow}>
                                            <Text style={styles.itemLabel}>Transport Facilitation:</Text>
                                            <Text style={styles.itemVal}>
                                                {Number(activePayslip.pera_allowance).toLocaleString()}
                                            </Text>
                                        </View>
                                        {Number(activePayslip.rata_allowance) > 0 && (
                                            <View style={styles.tableItemRow}>
                                                <Text style={styles.itemLabel}>Responsibility Allw:</Text>
                                                <Text style={styles.itemVal}>
                                                    {Number(activePayslip.rata_allowance).toLocaleString()}
                                                </Text>
                                            </View>
                                        )}
                                        <View style={styles.totalSubRowItem}>
                                            <Text style={styles.totalSubItemLabel}>Total Gross:</Text>
                                            <Text style={styles.totalSubItemVal}>
                                                UGX {Number(activePayslip.gross_compensation).toLocaleString()}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Deductions Column */}
                                    <View style={styles.tableCol}>
                                        <View style={styles.tableColHeaderRow}>
                                            <Ionicons name="trending-down-outline" size={12} color="#B91C1C" style={{ marginRight: 4 }} />
                                            <Text style={[styles.tableColTitle, { color: '#B91C1C' }]}>DEDUCTIONS</Text>
                                        </View>
                                        <View style={styles.tableItemRow}>
                                            <Text style={styles.itemLabel}>NSSF (5% Employee):</Text>
                                            <Text style={styles.itemVal}>
                                                {Number(activePayslip.gsis_deduction).toLocaleString()}
                                            </Text>
                                        </View>
                                        <View style={styles.tableItemRow}>
                                            <Text style={styles.itemLabel}>Local Service Tax (LST):</Text>
                                            <Text style={styles.itemVal}>
                                                {Number(activePayslip.philhealth_deduction).toLocaleString()}
                                            </Text>
                                        </View>
                                        <View style={styles.tableItemRow}>
                                            <Text style={styles.itemLabel}>Welfare / Union Dues:</Text>
                                            <Text style={styles.itemVal}>
                                                {Number(activePayslip.pagibig_deduction).toLocaleString()}
                                            </Text>
                                        </View>
                                        <View style={styles.tableItemRow}>
                                            <Text style={styles.itemLabel}>URA PAYE Income Tax:</Text>
                                            <Text style={styles.itemVal}>
                                                {Number(activePayslip.tax_deduction).toLocaleString()}
                                            </Text>
                                        </View>
                                        <View style={styles.totalSubRowItem}>
                                            <Text style={styles.totalSubItemLabel}>Total Deductions:</Text>
                                            <Text style={[styles.totalSubItemVal, { color: '#B91C1C' }]}>
                                                UGX {Number(activePayslip.total_deductions).toLocaleString()}
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Net Pay Highlight Ribbon */}
                                <View style={styles.netPayCard}>
                                    <View style={styles.netHeaderRow}>
                                        <Ionicons name="cash-outline" size={16} color="#065F46" style={{ marginRight: 5 }} />
                                        <Text style={styles.netPayCardLabel}>NET TAKE-HOME COMPENSATION (UGX)</Text>
                                    </View>
                                    <Text style={styles.netPayCardAmount}>
                                        UGX {Number(activePayslip.net_pay).toLocaleString('en-US')}
                                    </Text>
                                    <View style={styles.netMethodRow}>
                                        <Ionicons name="card-outline" size={12} color="#065F46" style={{ marginRight: 4 }} />
                                        <Text style={styles.netPayMethod}>
                                            Disbursement: {activePayslip.payment_method || 'Stanbic Bank Uganda Direct EFT'}
                                        </Text>
                                    </View>
                                    {activePayslip.bank_account_no ? (
                                        <Text style={styles.netPayAccount}>
                                            Account: {activePayslip.bank_name || 'Stanbic Bank'} ({activePayslip.bank_account_no})
                                        </Text>
                                    ) : null}
                                </View>

                                {/* Official Civil Service Certification */}
                                <View style={styles.certificationBox}>
                                    <View style={styles.certHeaderRow}>
                                        <Ionicons name="ribbon-outline" size={14} color="#92400E" style={{ marginRight: 5 }} />
                                        <Text style={styles.certTitle}>CIVIL SERVICE & TREASURY CERTIFICATION</Text>
                                    </View>
                                    <Text style={styles.certBody}>
                                        I hereby certify that services have been rendered in accordance with Uganda Public Service Standing Orders, statutory NSSF (5%) and Local Service Tax (LST) have been deducted for statutory remittance, and the net salary is credited directly to the officer's designated Stanbic / Centenary Bank account.
                                    </Text>
                                    <View style={styles.certSignaturesRow}>
                                        <View style={styles.sigCol}>
                                            <Text style={styles.sigName}>Dr. Amina Namubiru</Text>
                                            <Text style={styles.sigRole}>Director, Administration & HRM</Text>
                                        </View>
                                        <View style={styles.sigCol}>
                                            <Text style={styles.sigName}>Hon. Patrick Okello</Text>
                                            <Text style={styles.sigRole}>Director of Finance (Treasurer)</Text>
                                        </View>
                                    </View>
                                </View>
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Run Batch Payroll Modal (HR Admin) */}
            <Modal visible={showProcessModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalHeaderTag}>EXECUTIVE PAYROLL ACTION</Text>
                                <Text style={styles.modalHeaderTitle}>Process Uganda LG Payroll</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowProcessModal(false)} style={styles.closeBtn}>
                                <Ionicons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            <View style={styles.hintCard}>
                                <Ionicons name="information-circle-outline" size={18} color="#0284C7" style={{ marginRight: 8, marginTop: 1 }} />
                                <Text style={styles.modalHint}>
                                    Executing this batch run calculates monthly compensation on Uganda Public Service U-Scales, applies Commuter Transport Allowance (UGX 200,000), Executive Responsibility Allowance, NSSF 5% employee deduction, Local Service Tax (UGX 25,000), and URA graduated PAYE income tax for all active civil service officers.
                                </Text>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Payroll Period Description *</Text>
                                <TextInput
                                    style={styles.formInput}
                                    value={processForm.name}
                                    onChangeText={(v) => setProcessForm({ ...processForm, name: v })}
                                    placeholder="e.g. October 2026 Monthly Payroll"
                                />
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Period Start (YYYY-MM-DD)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={processForm.start_date}
                                        onChangeText={(v) => setProcessForm({ ...processForm, start_date: v })}
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Period End (YYYY-MM-DD)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={processForm.end_date}
                                        onChangeText={(v) => setProcessForm({ ...processForm, end_date: v })}
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Disbursement / Payout Date</Text>
                                <TextInput
                                    style={styles.formInput}
                                    value={processForm.payout_date}
                                    onChangeText={(v) => setProcessForm({ ...processForm, payout_date: v })}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.submitFormBtn, processSubmitting && { opacity: 0.7 }]}
                                onPress={handleRunPayroll}
                                disabled={processSubmitting}
                                activeOpacity={0.8}
                            >
                                {processSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <View style={styles.btnContentRow}>
                                        <Ionicons name="flash-outline" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                                        <Text style={styles.submitFormBtnText}>Execute Batch Calculation & Disburse (UGX)</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    periodBar: {
        backgroundColor: '#0B2545',
        paddingHorizontal: 14,
        paddingBottom: 8,
    },
    periodBarHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
    },
    periodBarLabel: {
        fontSize: 9,
        fontWeight: '800',
        color: '#D4AF37',
        letterSpacing: 0.8,
    },
    periodScroll: {
        flexDirection: 'row',
    },
    periodChip: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        marginRight: 6,
    },
    periodChipActive: {
        backgroundColor: '#D97706',
    },
    periodChipText: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#E2E8F0',
    },
    periodChipTextActive: {
        color: '#FFFFFF',
    },
    totalsCard: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 14,
        marginTop: 10,
        marginBottom: 2,
        borderRadius: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
    },
    totalBlock: {
        alignItems: 'center',
    },
    totalHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    totalBlockLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#64748B',
        textTransform: 'uppercase',
    },
    totalNetText: {
        fontSize: 20,
        fontWeight: '900',
        color: '#059669',
        marginVertical: 3,
    },
    totalsSubRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 3,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    subStatItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    totalSubText: {
        fontSize: 10,
        color: '#475569',
        fontWeight: '600',
    },
    totalSubDivider: {
        marginHorizontal: 6,
        color: '#CBD5E1',
    },
    listContent: {
        padding: 14,
        paddingBottom: 28,
    },
    slipCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 3,
        elevation: 1,
    },
    slipCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
        paddingBottom: 7,
    },
    slipAvatarInitials: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#0B2545',
        alignItems: 'center',
        justifyContent: 'center',
    },
    slipAvatarText: {
        color: '#D4AF37',
        fontSize: 11,
        fontWeight: '800',
    },
    numLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    slipPeriodRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    viewSlipPromptRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    slipEmpName: {
        fontSize: 13.5,
        fontWeight: '800',
        color: '#0F172A',
    },
    slipDept: {
        fontSize: 10.5,
        color: '#64748B',
        marginTop: 1,
    },
    slipNumbersRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    numCol: {
        flex: 1,
    },
    numColRight: {
        flex: 1,
        alignItems: 'flex-end',
    },
    numLabel: {
        fontSize: 9,
        color: '#64748B',
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    grossVal: {
        fontSize: 11,
        fontWeight: '700',
        color: '#1E293B',
        marginTop: 1,
    },
    deductVal: {
        fontSize: 11,
        fontWeight: '700',
        color: '#B91C1C',
        marginTop: 1,
    },
    netVal: {
        fontSize: 12.5,
        fontWeight: '900',
        color: '#059669',
        marginTop: 1,
    },
    slipCardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
    },
    slipFooterPeriod: {
        fontSize: 10,
        color: '#64748B',
        fontWeight: '500',
    },
    viewSlipPrompt: {
        fontSize: 10.5,
        color: '#0284C7',
        fontWeight: '700',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 50,
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#334155',
    },
    emptySubtitle: {
        fontSize: 11.5,
        color: '#94A3B8',
        marginTop: 3,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        maxHeight: '92%',
        paddingBottom: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    modalHeaderTag: {
        fontSize: 9,
        fontWeight: '800',
        color: '#D97706',
        letterSpacing: 0.5,
    },
    modalHeaderTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#0B2545',
        marginTop: 2,
    },
    closeBtn: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 4,
        backgroundColor: '#F1F5F9',
    },
    closeBtnText: {
        fontSize: 11,
        color: '#475569',
        fontWeight: '700',
    },
    modalScroll: {
        padding: 14,
    },
    payslipBanner: {
        backgroundColor: '#0B2545',
        borderRadius: 6,
        padding: 12,
        marginBottom: 8,
    },
    payslipGovHeader: {
        color: '#D4AF37',
        fontSize: 10,
        fontWeight: '900',
        textAlign: 'center',
        letterSpacing: 1,
    },
    payslipCityHeader: {
        color: '#FFFFFF',
        fontSize: 11.5,
        fontWeight: '800',
        textAlign: 'center',
        marginTop: 1,
    },
    payslipOfficeHeader: {
        color: '#94A3B8',
        fontSize: 9,
        textAlign: 'center',
        marginTop: 1,
    },
    bannerDivider: {
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        marginVertical: 8,
    },
    slipEmployeeInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    slipOwnerName: {
        color: '#FFFFFF',
        fontSize: 13.5,
        fontWeight: '800',
    },
    slipOwnerPosition: {
        color: '#CBD5E1',
        fontSize: 10.5,
        marginTop: 1,
    },
    slipOwnerDept: {
        color: '#94A3B8',
        fontSize: 9.5,
        marginTop: 1,
    },
    slipMetaCol: {
        alignItems: 'flex-end',
    },
    slipMetaTag: {
        color: '#D4AF37',
        fontSize: 10,
        fontWeight: '800',
        marginBottom: 3,
    },
    statIdsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        backgroundColor: '#F1F5F9',
        borderRadius: 6,
        padding: 6,
        marginBottom: 10,
    },
    statIdChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 4,
        marginHorizontal: 2,
        marginVertical: 2,
        borderWidth: 1,
        borderColor: '#CBD5E1',
    },
    statIdText: {
        fontSize: 9.5,
        fontWeight: '700',
        color: '#334155',
    },
    tablesContainer: {
        flexDirection: 'row',
        marginHorizontal: -4,
        marginBottom: 10,
    },
    tableCol: {
        flex: 1,
        marginHorizontal: 4,
        backgroundColor: '#F8FAFC',
        borderRadius: 6,
        padding: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    tableColHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        paddingBottom: 3,
    },
    tableColTitle: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#059669',
        letterSpacing: 0.3,
    },
    tableItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 2.5,
    },
    itemLabel: {
        fontSize: 9.5,
        color: '#64748B',
    },
    itemVal: {
        fontSize: 10,
        color: '#0F172A',
        fontWeight: '700',
    },
    totalSubRowItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 5,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#CBD5E1',
    },
    totalSubItemLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#1E293B',
    },
    totalSubItemVal: {
        fontSize: 10.5,
        fontWeight: '900',
        color: '#0F172A',
    },
    netPayCard: {
        backgroundColor: '#ECFDF5',
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#6EE7B7',
        marginBottom: 12,
    },
    netHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    netPayCardLabel: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#065F46',
        letterSpacing: 0.5,
    },
    netPayCardAmount: {
        fontSize: 20,
        fontWeight: '900',
        color: '#047857',
        marginVertical: 3,
    },
    netMethodRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    netPayMethod: {
        fontSize: 10,
        color: '#065F46',
        fontWeight: '600',
    },
    netPayAccount: {
        fontSize: 9.5,
        color: '#047857',
        marginTop: 1,
    },
    certificationBox: {
        backgroundColor: '#FFFBEB',
        borderRadius: 6,
        padding: 10,
        borderWidth: 1,
        borderColor: '#FDE68A',
        marginBottom: 24,
    },
    certHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 3,
    },
    certTitle: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#92400E',
    },
    certBody: {
        fontSize: 9.5,
        color: '#78350F',
        lineHeight: 13,
    },
    certSignaturesRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: '#FDE68A',
    },
    sigCol: {
        flex: 1,
    },
    sigName: {
        fontSize: 10,
        fontWeight: '800',
        color: '#78350F',
    },
    sigRole: {
        fontSize: 8.5,
        color: '#92400E',
    },
    hintCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#F0F9FF',
        padding: 10,
        borderRadius: 6,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#BAE6FD',
    },
    modalHint: {
        flex: 1,
        fontSize: 11,
        color: '#0369A1',
        lineHeight: 15,
    },
    formRow: {
        flexDirection: 'row',
        marginHorizontal: -4,
        marginBottom: 6,
    },
    formCol: {
        flex: 1,
        marginHorizontal: 4,
    },
    formGroup: {
        marginBottom: 8,
    },
    formLabel: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 3,
    },
    formInput: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 4,
        paddingHorizontal: 8,
        paddingVertical: 6,
        fontSize: 12,
        color: '#0F172A',
    },
    btnContentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitFormBtn: {
        backgroundColor: '#0B2545',
        paddingVertical: 10,
        borderRadius: 4,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#D4AF37',
    },
    submitFormBtnText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
});
