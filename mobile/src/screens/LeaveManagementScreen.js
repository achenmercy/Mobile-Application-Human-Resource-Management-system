/**
 * Republic of Uganda - Local Government HRIS
 * Leave Management & Civil Service Vacation Portal (Professional Standard)
 * Public Service Standing Orders Section L-B (No Emojis)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Modal,
    TextInput,
    ScrollView,
    ActivityIndicator,
    Alert,
    RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { leaveApi } from '../api/apiConfig';

export default function LeaveManagementScreen() {
    const { user, isHRAdmin, isDeptHead } = useAuth();

    const [requests, setRequests] = useState([]);
    const [balances, setBalances] = useState([]);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [statusFilter, setStatusFilter] = useState('All');

    // Create Modal
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createSubmitting, setCreateSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        leave_type_id: 1,
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date().toISOString().split('T')[0],
        days_requested: '5',
        reason: ''
    });

    // Review / Action Modal
    const [actionModal, setActionModal] = useState({
        visible: false,
        request: null,
        targetStatus: 'Approved',
        remarks: ''
    });
    const [actionSubmitting, setActionSubmitting] = useState(false);

    const fetchLeaveData = useCallback(async () => {
        try {
            const params = {};
            if (statusFilter !== 'All') params.status = statusFilter;
            if (!isHRAdmin && !isDeptHead && user?.employee_id) {
                params.employee_id = user.employee_id;
            }

            const res = await leaveApi.getList({
                ...params,
                employee_id: user?.employee_id
            });

            if (res.success && res.data) {
                setRequests(res.data.leave_requests || []);
                setBalances(res.data.leave_balances || []);
                setLeaveTypes(res.data.leave_types || []);
            }
        } catch (err) {
            console.warn('Leave data fetch error:', err.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [statusFilter, user?.employee_id, isHRAdmin, isDeptHead]);

    useEffect(() => {
        fetchLeaveData();
    }, [fetchLeaveData]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchLeaveData();
    };

    // Submit New Leave Application
    const handleFileLeave = async () => {
        if (!formData.reason.trim()) {
            Alert.alert('Required Field', 'Please provide a clear justification / reason for your leave request.');
            return;
        }

        const days = parseFloat(formData.days_requested);
        if (isNaN(days) || days <= 0) {
            Alert.alert('Invalid Days', 'Please enter a valid number of days.');
            return;
        }

        setCreateSubmitting(true);
        try {
            const payload = {
                employee_id: user?.employee_id || 1,
                leave_type_id: formData.leave_type_id,
                start_date: formData.start_date,
                end_date: formData.end_date,
                days_requested: days,
                reason: formData.reason.trim()
            };

            const res = await leaveApi.create(payload);
            if (res.success) {
                Alert.alert('Application Submitted', `Public service leave voucher ${res.data.application_no} filed and submitted for Directorate review.`);
                setShowCreateModal(false);
                setFormData({
                    leave_type_id: 1,
                    start_date: new Date().toISOString().split('T')[0],
                    end_date: new Date().toISOString().split('T')[0],
                    days_requested: '5',
                    reason: ''
                });
                fetchLeaveData();
            }
        } catch (err) {
            Alert.alert('Filing Error', err.message || 'Could not file leave application.');
        } finally {
            setCreateSubmitting(false);
        }
    };

    // Open Approval / Rejection Modal
    const promptStatusAction = (req, targetStatus) => {
        setActionModal({
            visible: true,
            request: req,
            targetStatus,
            remarks: targetStatus === 'Approved' ? 'Approved per Directorate recommendation and Standing Orders.' : 'Staffing requirements for current administrative period.'
        });
    };

    // Confirm Approval / Rejection
    const handleConfirmStatus = async () => {
        if (!actionModal.request) return;
        setActionSubmitting(true);
        try {
            const res = await leaveApi.updateStatus({
                leave_request_id: actionModal.request.id,
                status: actionModal.targetStatus,
                reviewed_by: user?.employee_id || 1,
                review_remarks: actionModal.remarks.trim()
            });

            if (res.success) {
                Alert.alert('Status Updated', `Leave application ${actionModal.request.application_no} has been ${actionModal.targetStatus}.`);
                setActionModal({ visible: false, request: null, targetStatus: 'Approved', remarks: '' });
                fetchLeaveData();
            }
        } catch (err) {
            Alert.alert('Action Failed', err.message || 'Could not update leave status.');
        } finally {
            setActionSubmitting(false);
        }
    };

    const renderLeaveCard = ({ item }) => {
        const canReview = (isHRAdmin || isDeptHead) && item.status === 'Pending';

        return (
            <View style={styles.reqCard}>
                <View style={styles.reqHeaderRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                        <View style={styles.appNoRow}>
                            <Ionicons name="document-text-outline" size={13} color="#D97706" style={{ marginRight: 4 }} />
                            <Text style={styles.appNo}>{item.application_no}</Text>
                        </View>
                        <Text style={styles.empNameText}>{item.employee_name}</Text>
                        <View style={styles.deptSubRow}>
                            <Ionicons name="business-outline" size={11} color="#64748B" style={{ marginRight: 3 }} />
                            <Text style={styles.deptSubText}>
                                {item.department_name} ({item.department_code})
                            </Text>
                        </View>
                    </View>
                    <StatusBadge status={item.status} />
                </View>

                <View style={styles.leaveDetailsBox}>
                    <View style={styles.detailRow}>
                        <View style={styles.detailLabelRow}>
                            <Ionicons name="bookmark-outline" size={12} color="#64748B" style={{ marginRight: 4 }} />
                            <Text style={styles.detailLabel}>Leave Category:</Text>
                        </View>
                        <Text style={styles.detailVal}>
                            {item.leave_type_name} ({item.leave_code})
                        </Text>
                    </View>
                    <View style={styles.detailRow}>
                        <View style={styles.detailLabelRow}>
                            <Ionicons name="calendar-outline" size={12} color="#64748B" style={{ marginRight: 4 }} />
                            <Text style={styles.detailLabel}>Duration Dates:</Text>
                        </View>
                        <Text style={styles.detailVal}>
                            {item.start_date} to {item.end_date}
                        </Text>
                    </View>
                    <View style={styles.detailRow}>
                        <View style={styles.detailLabelRow}>
                            <Ionicons name="time-outline" size={12} color="#64748B" style={{ marginRight: 4 }} />
                            <Text style={styles.detailLabel}>Working Days:</Text>
                        </View>
                        <Text style={[styles.detailVal, { color: '#0284C7', fontWeight: '800' }]}>
                            {item.days_requested} day(s)
                        </Text>
                    </View>
                    <View style={styles.reasonRow}>
                        <View style={styles.detailLabelRow}>
                            <Ionicons name="chatbubble-ellipses-outline" size={12} color="#64748B" style={{ marginRight: 4 }} />
                            <Text style={styles.detailLabel}>Reason / Grounds:</Text>
                        </View>
                        <Text style={styles.reasonText}>{item.reason}</Text>
                    </View>
                    {item.review_remarks ? (
                        <View style={styles.remarksBox}>
                            <View style={styles.remarksHeaderRow}>
                                <Ionicons name="shield-checkmark-outline" size={12} color="#0284C7" style={{ marginRight: 4 }} />
                                <Text style={styles.remarksLabel}>Review Remarks:</Text>
                            </View>
                            <Text style={styles.remarksText}>
                                {item.review_remarks} (by {item.reviewer_name || 'HR Directorate'})
                            </Text>
                        </View>
                    ) : null}
                </View>

                {/* Supervisor Action Bar */}
                {canReview && (
                    <View style={styles.buttonBar}>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.approveBtn]}
                            onPress={() => promptStatusAction(item, 'Approved')}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="checkmark-circle-outline" size={14} color="#FFFFFF" style={{ marginRight: 5 }} />
                            <Text style={styles.actionBtnText}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.rejectBtn]}
                            onPress={() => promptStatusAction(item, 'Rejected')}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="close-circle-outline" size={14} color="#FFFFFF" style={{ marginRight: 5 }} />
                            <Text style={styles.actionBtnText}>Reject</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <Header
                title="Leave Administration"
                subtitle="Public Service Standing Orders Section L-B"
                rightAction="File Leave"
                onRightActionPress={() => setShowCreateModal(true)}
            />

            {/* Leave Balance Overview Cards */}
            {balances.length > 0 && (
                <View style={styles.balanceHeaderSection}>
                    <View style={styles.balanceTitleRow}>
                        <Ionicons name="calendar-outline" size={12} color="#D4AF37" style={{ marginRight: 5 }} />
                        <Text style={styles.balanceSectionTitle}>Statutory Leave Entitlements (CY 2026)</Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.balScroll}>
                        {balances.map((b) => (
                            <View key={b.id || b.leave_code} style={styles.balCard}>
                                <View style={styles.balCardHeaderRow}>
                                    <Ionicons name="ribbon-outline" size={11} color="#D4AF37" style={{ marginRight: 4 }} />
                                    <Text style={styles.balCardName} numberOfLines={1}>{b.leave_name}</Text>
                                </View>
                                <Text style={styles.balCardDays}>{b.remaining_days}</Text>
                                <Text style={styles.balCardSub}>
                                    days left • {b.used_days}d used
                                </Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}

            {/* Filter Bar */}
            <View style={styles.filterBar}>
                {[
                    { label: 'All', icon: 'layers-outline' },
                    { label: 'Pending', icon: 'hourglass-outline' },
                    { label: 'Approved', icon: 'checkmark-circle-outline' },
                    { label: 'Rejected', icon: 'close-circle-outline' }
                ].map((item) => (
                    <TouchableOpacity
                        key={item.label}
                        style={[styles.filterChip, statusFilter === item.label && styles.filterChipActive]}
                        onPress={() => setStatusFilter(item.label)}
                    >
                        <View style={styles.filterChipInner}>
                            <Ionicons
                                name={item.icon}
                                size={11}
                                color={statusFilter === item.label ? '#FFFFFF' : '#64748B'}
                                style={{ marginRight: 4 }}
                            />
                            <Text style={[styles.filterChipText, statusFilter === item.label && styles.filterChipTextActive]}>
                                {item.label}
                            </Text>
                        </View>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Requests List */}
            {loading ? (
                <ActivityIndicator size="large" color="#0B2545" style={{ marginTop: 40 }} />
            ) : (
                <FlatList
                    data={requests}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderLeaveCard}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D97706" />}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="calendar-outline" size={36} color="#CBD5E1" style={{ marginBottom: 8 }} />
                            <Text style={styles.emptyTitle}>No leave applications recorded</Text>
                            <Text style={styles.emptySubtitle}>Select "File Leave" above to submit an application under Standing Orders.</Text>
                        </View>
                    }
                />
            )}

            {/* File Leave Modal */}
            <Modal visible={showCreateModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalHeaderTag}>PUBLIC SERVICE STANDING ORDERS SECTION L-B</Text>
                                <Text style={styles.modalHeaderTitle}>Application for Leave of Absence</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowCreateModal(false)} style={styles.closeBtn}>
                                <Ionicons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Select Leave Category *</Text>
                                <View style={styles.selectBox}>
                                    {leaveTypes.map((lt) => (
                                        <TouchableOpacity
                                            key={lt.id}
                                            style={[styles.selectOption, formData.leave_type_id === lt.id && styles.selectOptionActive]}
                                            onPress={() => setFormData({ ...formData, leave_type_id: lt.id })}
                                        >
                                            <Text style={[styles.selectOptionText, formData.leave_type_id === lt.id && styles.selectOptionTextActive]}>
                                                {lt.name} ({lt.annual_days_credit} days standard quota)
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Start Date (YYYY-MM-DD) *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.start_date}
                                        onChangeText={(v) => setFormData({ ...formData, start_date: v })}
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>End Date (YYYY-MM-DD) *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.end_date}
                                        onChangeText={(v) => setFormData({ ...formData, end_date: v })}
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Working Days Requested *</Text>
                                <TextInput
                                    style={styles.formInput}
                                    value={formData.days_requested}
                                    keyboardType="numeric"
                                    onChangeText={(v) => setFormData({ ...formData, days_requested: v })}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Detailed Reason / Justification *</Text>
                                <TextInput
                                    style={[styles.formInput, { height: 75, textAlignVertical: 'top' }]}
                                    value={formData.reason}
                                    multiline
                                    numberOfLines={3}
                                    onChangeText={(v) => setFormData({ ...formData, reason: v })}
                                    placeholder="State grounds for leave (e.g. annual civil service leave, medical attention, family obligation)..."
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.submitFormBtn, createSubmitting && { opacity: 0.7 }]}
                                onPress={handleFileLeave}
                                disabled={createSubmitting}
                                activeOpacity={0.8}
                            >
                                {createSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <View style={styles.btnContentRow}>
                                        <Ionicons name="send-outline" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                                        <Text style={styles.submitFormBtnText}>Submit Leave Application</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Approval / Rejection Remarks Modal */}
            <Modal visible={actionModal.visible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { maxHeight: '60%' }]}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalHeaderTag}>SUPERVISOR DECISION</Text>
                                <Text style={styles.modalHeaderTitle}>
                                    {actionModal.targetStatus === 'Approved' ? 'Approve' : 'Reject'} Application
                                </Text>
                            </View>
                            <TouchableOpacity
                                onPress={() => setActionModal({ ...actionModal, visible: false })}
                                style={styles.closeBtn}
                            >
                                <Ionicons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            <View style={styles.promptCard}>
                                <Ionicons name="information-circle-outline" size={16} color="#0284C7" style={{ marginRight: 6, marginTop: 1 }} />
                                <Text style={styles.actionModalPrompt}>
                                    Application No: <Text style={{ fontWeight: '800' }}>{actionModal.request?.application_no}</Text> for {actionModal.request?.employee_name} ({actionModal.request?.days_requested} days {actionModal.request?.leave_type_name}).
                                </Text>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Official Review Remarks</Text>
                                <TextInput
                                    style={[styles.formInput, { height: 70, textAlignVertical: 'top' }]}
                                    value={actionModal.remarks}
                                    onChangeText={(v) => setActionModal({ ...actionModal, remarks: v })}
                                    placeholder="Enter supervisor directive or approval conditions..."
                                    multiline
                                />
                            </View>

                            <TouchableOpacity
                                style={[
                                    styles.submitFormBtn,
                                    actionModal.targetStatus === 'Rejected' && { backgroundColor: '#B91C1C', borderColor: '#DC2626' },
                                    actionSubmitting && { opacity: 0.7 }
                                ]}
                                onPress={handleConfirmStatus}
                                disabled={actionSubmitting}
                                activeOpacity={0.8}
                            >
                                {actionSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <View style={styles.btnContentRow}>
                                        <Ionicons
                                            name={actionModal.targetStatus === 'Approved' ? 'checkmark-circle-outline' : 'close-circle-outline'}
                                            size={15}
                                            color="#FFFFFF"
                                            style={{ marginRight: 6 }}
                                        />
                                        <Text style={styles.submitFormBtnText}>
                                            Confirm {actionModal.targetStatus}
                                        </Text>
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
    balanceHeaderSection: {
        backgroundColor: '#0B2545',
        paddingHorizontal: 14,
        paddingBottom: 12,
    },
    balanceTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 7,
    },
    balanceSectionTitle: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#D4AF37',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },
    balScroll: {
        flexDirection: 'row',
    },
    balCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 4,
        padding: 9,
        marginRight: 8,
        minWidth: 120,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    balCardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    balCardName: {
        fontSize: 10.5,
        color: '#CBD5E1',
        fontWeight: '700',
        flex: 1,
    },
    balCardDays: {
        fontSize: 18,
        fontWeight: '900',
        color: '#D4AF37',
        marginVertical: 2,
    },
    balCardSub: {
        fontSize: 8.5,
        color: '#94A3B8',
    },
    filterBar: {
        flexDirection: 'row',
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    filterChip: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 4,
        backgroundColor: '#F1F5F9',
        marginRight: 6,
    },
    filterChipActive: {
        backgroundColor: '#0B2545',
    },
    filterChipInner: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    filterChipText: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#475569',
    },
    filterChipTextActive: {
        color: '#FFFFFF',
    },
    listContent: {
        padding: 14,
        paddingBottom: 28,
    },
    reqCard: {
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
    reqHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
        paddingBottom: 8,
    },
    appNoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    appNo: {
        fontSize: 10.5,
        fontWeight: '800',
        color: '#D97706',
    },
    empNameText: {
        fontSize: 13.5,
        fontWeight: '800',
        color: '#0F172A',
        marginTop: 2,
    },
    deptSubRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 1,
    },
    deptSubText: {
        fontSize: 10.5,
        color: '#64748B',
    },
    leaveDetailsBox: {
        marginTop: 8,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 3.5,
    },
    detailLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    detailLabel: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '500',
    },
    detailVal: {
        fontSize: 11,
        color: '#0F172A',
        fontWeight: '700',
    },
    reasonRow: {
        marginTop: 5,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
    },
    reasonText: {
        fontSize: 11,
        color: '#334155',
        marginTop: 4,
        lineHeight: 15,
    },
    remarksBox: {
        marginTop: 6,
        backgroundColor: '#F8FAFC',
        padding: 7,
        borderRadius: 4,
        borderLeftWidth: 3,
        borderLeftColor: '#0284C7',
    },
    remarksHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    remarksLabel: {
        fontSize: 9.5,
        fontWeight: '700',
        color: '#0284C7',
    },
    remarksText: {
        fontSize: 10.5,
        color: '#334155',
        marginTop: 2,
    },
    buttonBar: {
        flexDirection: 'row',
        marginTop: 10,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    actionBtn: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    approveBtn: {
        backgroundColor: '#059669',
        marginRight: 5,
    },
    rejectBtn: {
        backgroundColor: '#DC2626',
        marginLeft: 5,
    },
    actionBtnText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.3,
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
        textAlign: 'center',
        paddingHorizontal: 20,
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
        maxHeight: '90%',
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
    formRow: {
        flexDirection: 'row',
        marginHorizontal: -4,
        marginBottom: 8,
    },
    formCol: {
        flex: 1,
        marginHorizontal: 4,
    },
    formGroup: {
        marginBottom: 10,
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
    selectBox: {
        maxHeight: 120,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 4,
        backgroundColor: '#F8FAFC',
    },
    selectOption: {
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    selectOptionActive: {
        backgroundColor: '#FEF3C7',
    },
    selectOptionText: {
        fontSize: 10.5,
        color: '#334155',
    },
    selectOptionTextActive: {
        fontWeight: '800',
        color: '#92400E',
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
        marginTop: 8,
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
    promptCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#F0F9FF',
        padding: 10,
        borderRadius: 6,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#BAE6FD',
    },
    actionModalPrompt: {
        flex: 1,
        fontSize: 12,
        color: '#0369A1',
        lineHeight: 16,
    },
});
