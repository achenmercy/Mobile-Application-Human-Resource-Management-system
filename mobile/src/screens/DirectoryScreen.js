/**
 * Republic of Uganda - Local Government HRIS
 * Personnel Directory & 201 File Master Record Screen (Professional Government Standard)
 * Clean, modern interface without emojis
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    Modal,
    ScrollView,
    ActivityIndicator,
    Alert,
    RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { employeeApi } from '../api/apiConfig';

const UG_SALARY_SCALES = ['U1SE', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'];
const UG_BANKS = ['Stanbic Bank Uganda', 'Centenary Bank', 'DFCU Bank', 'Absa Bank Uganda', 'PostBank Uganda'];

export default function DirectoryScreen() {
    const { isHRAdmin } = useAuth();

    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [positions, setPositions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Filters
    const [search, setSearch] = useState('');
    const [selectedDept, setSelectedDept] = useState(null);
    const [selectedType, setSelectedType] = useState('All');

    // Detail Modal State
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);

    // Create Modal State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createSubmitting, setCreateSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        first_name: '',
        middle_name: '',
        last_name: '',
        suffix: '',
        gender: 'Male',
        birth_date: '1992-05-15',
        civil_status: 'Single',
        district_of_origin: 'Kampala',
        email: '',
        phone: '',
        address: 'Kampala, Uganda',
        department_id: '',
        position_id: '',
        employment_type: 'Permanent',
        salary_scale: 'U4',
        salary_grade: 4,
        salary_step: 1,
        basic_salary: 1500000,
        date_hired: new Date().toISOString().split('T')[0],
        nin: '',
        ipps_no: '',
        tin: '',
        nssf_no: '',
        bank_name: 'Stanbic Bank Uganda',
        bank_account_no: ''
    });

    const fetchEmployees = useCallback(async () => {
        try {
            const params = {};
            if (search.trim()) params.search = search.trim();
            if (selectedDept) params.department_id = selectedDept;
            if (selectedType !== 'All') params.employment_type = selectedType;

            const res = await employeeApi.getAll(params);
            if (res.success && res.data) {
                setEmployees(res.data.employees || []);
                if (res.data.departments) setDepartments(res.data.departments);
                if (res.data.positions) setPositions(res.data.positions);
            }
        } catch (err) {
            console.warn('Directory fetch error:', err.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [search, selectedDept, selectedType]);

    useEffect(() => {
        fetchEmployees();
    }, [fetchEmployees]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchEmployees();
    };

    // Open 201 File Modal
    const handleViewProfile = async (empId) => {
        setShowDetailModal(true);
        setDetailLoading(true);
        try {
            const res = await employeeApi.getById(empId);
            if (res.success && res.data) {
                setSelectedEmployee(res.data);
            }
        } catch (err) {
            Alert.alert('Profile Error', err.message || 'Could not fetch 201 file record.');
        } finally {
            setDetailLoading(false);
        }
    };

    // Auto-update position & salary scale when position selected
    const handleSelectPosition = (posId) => {
        const selPos = positions.find(p => String(p.id) === String(posId));
        if (selPos) {
            let baseRate = 1500000;
            const sc = selPos.salary_scale || 'U4';
            if (sc === 'U1SE') baseRate = 6500000;
            else if (sc === 'U1') baseRate = 4800000;
            else if (sc === 'U2') baseRate = 3400000;
            else if (sc === 'U3') baseRate = 2400000;
            else if (sc === 'U4') baseRate = 1500000;
            else if (sc === 'U5') baseRate = 950000;
            else if (sc === 'U6') baseRate = 650000;
            else if (sc === 'U7') baseRate = 450000;

            setFormData(prev => ({
                ...prev,
                position_id: posId,
                department_id: selPos.department_id ? String(selPos.department_id) : prev.department_id,
                salary_scale: sc,
                salary_grade: selPos.salary_grade || 4,
                basic_salary: baseRate
            }));
        } else {
            setFormData(prev => ({ ...prev, position_id: posId }));
        }
    };

    // Submit New Employee Form
    const handleCreateEmployee = async () => {
        if (!formData.first_name || !formData.last_name || !formData.email || !formData.phone || !formData.department_id || !formData.position_id) {
            Alert.alert('Required Fields', 'Please fill in Name, Email, Phone, Directorate, and Position.');
            return;
        }

        setCreateSubmitting(true);
        try {
            const res = await employeeApi.create(formData);
            if (res.success) {
                Alert.alert('Registration Complete', `Officer registered with ID: ${res.data.employee_no}`);
                setShowCreateModal(false);
                fetchEmployees();
                // Reset form
                setFormData({
                    first_name: '',
                    middle_name: '',
                    last_name: '',
                    suffix: '',
                    gender: 'Male',
                    birth_date: '1992-05-15',
                    civil_status: 'Single',
                    district_of_origin: 'Kampala',
                    email: '',
                    phone: '',
                    address: 'Kampala, Uganda',
                    department_id: '',
                    position_id: '',
                    employment_type: 'Permanent',
                    salary_scale: 'U4',
                    salary_grade: 4,
                    salary_step: 1,
                    basic_salary: 1500000,
                    date_hired: new Date().toISOString().split('T')[0],
                    nin: '',
                    ipps_no: '',
                    tin: '',
                    nssf_no: '',
                    bank_name: 'Stanbic Bank Uganda',
                    bank_account_no: ''
                });
            }
        } catch (err) {
            Alert.alert('Registration Failed', err.message || 'Error creating officer profile.');
        } finally {
            setCreateSubmitting(false);
        }
    };

    const renderEmployeeCard = ({ item }) => (
        <TouchableOpacity
            style={styles.empCard}
            onPress={() => handleViewProfile(item.id)}
            activeOpacity={0.7}
        >
            <View style={styles.cardHeaderRow}>
                <View style={styles.avatarCircle}>
                    <Text style={styles.avatarInitials}>
                        {item.first_name ? item.first_name[0] : ''}
                        {item.last_name ? item.last_name[0] : ''}
                    </Text>
                </View>
                <View style={styles.headerInfoCol}>
                    <Text style={styles.empName}>{item.full_name}</Text>
                    <Text style={styles.empPosition}>{item.position_title}</Text>
                    <Text style={styles.empDept}>
                        {item.department_name} ({item.department_code})
                    </Text>
                </View>
                <StatusBadge status={item.employment_type} size="small" />
            </View>

            <View style={styles.cardFooterRow}>
                <View style={styles.cardIdCol}>
                    <View style={styles.cardInlineId}>
                        <Ionicons name="id-card-outline" size={12} color="#64748B" style={{ marginRight: 3 }} />
                        <Text style={styles.cardEmpNo}>ID: {item.employee_no}</Text>
                    </View>
                    {item.nin ? (
                        <View style={styles.cardInlineId}>
                            <Ionicons name="finger-print-outline" size={11} color="#94A3B8" style={{ marginRight: 3 }} />
                            <Text style={styles.cardNin}>NIN: {item.nin}</Text>
                        </View>
                    ) : null}
                </View>
                <View style={styles.cardRightCol}>
                    <View style={styles.salaryChip}>
                        <Ionicons name="cash-outline" size={11} color="#059669" style={{ marginRight: 3 }} />
                        <Text style={styles.salaryChipText}>
                            {item.salary_scale || 'U' + item.salary_grade} • UGX {Number(item.basic_salary).toLocaleString()}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={15} color="#94A3B8" style={{ marginLeft: 6 }} />
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Header
                title="Personnel Directory"
                subtitle="Civil Service IPPS Master Records"
                rightAction={isHRAdmin ? 'Enrol Officer' : null}
                onRightActionPress={() => setShowCreateModal(true)}
            />

            {/* Search Input Bar */}
            <View style={styles.searchBarContainer}>
                <View style={styles.searchBox}>
                    <Ionicons name="search-outline" size={16} color="#0B2545" style={{ marginRight: 6 }} />
                    <TextInput
                        style={styles.searchInput}
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search by name, NIN, IPPS No, or title..."
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="none"
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')}>
                            <Ionicons name="close-circle" size={17} color="#94A3B8" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Department Filter Chips */}
            <View style={styles.filterChipScrollContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                    <TouchableOpacity
                        style={[styles.chip, !selectedDept && styles.chipActive]}
                        onPress={() => setSelectedDept(null)}
                    >
                        <View style={styles.chipInnerRow}>
                            <Ionicons name="apps-outline" size={11} color={!selectedDept ? "#FFFFFF" : "#E2E8F0"} style={{ marginRight: 4 }} />
                            <Text style={[styles.chipText, !selectedDept && styles.chipTextActive]}>
                                All Directorates
                            </Text>
                        </View>
                    </TouchableOpacity>
                    {departments.map((dept) => (
                        <TouchableOpacity
                            key={dept.id}
                            style={[styles.chip, selectedDept === dept.id && styles.chipActive]}
                            onPress={() => setSelectedDept(selectedDept === dept.id ? null : dept.id)}
                        >
                            <Text style={[styles.chipText, selectedDept === dept.id && styles.chipTextActive]}>
                                {dept.code}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Employee List */}
            {loading ? (
                <ActivityIndicator size="large" color="#0B2545" style={{ marginTop: 40 }} />
            ) : (
                <FlatList
                    data={employees}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderEmployeeCard}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D97706" />}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="people-outline" size={36} color="#CBD5E1" style={{ marginBottom: 8 }} />
                            <Text style={styles.emptyTitle}>No civil service records found</Text>
                            <Text style={styles.emptySubtitle}>Try adjusting your search query or directorate filters.</Text>
                        </View>
                    }
                />
            )}

            {/* 201 File Master Profile Modal */}
            <Modal visible={showDetailModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalHeaderTag}>IPPS 201 MASTER FILE</Text>
                                <Text style={styles.modalHeaderTitle}>Civil Service Personnel Record</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowDetailModal(false)} style={styles.closeBtn}>
                                <Ionicons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        {detailLoading || !selectedEmployee ? (
                            <ActivityIndicator size="large" color="#0B2545" style={{ marginVertical: 40 }} />
                        ) : (
                            <ScrollView style={styles.modalScroll}>
                                {/* Header Card */}
                                <View style={styles.profileHeaderBox}>
                                    <View style={styles.profileAvatar}>
                                        <Text style={styles.profileAvatarText}>
                                            {selectedEmployee.first_name ? selectedEmployee.first_name[0] : ''}
                                            {selectedEmployee.last_name ? selectedEmployee.last_name[0] : ''}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.profileName}>{selectedEmployee.full_name}</Text>
                                        <Text style={styles.profilePosition}>{selectedEmployee.position_title}</Text>
                                        <Text style={styles.profileDept}>{selectedEmployee.department_name}</Text>
                                        <View style={styles.profileBadgeRow}>
                                            <StatusBadge status={selectedEmployee.employment_type} size="small" />
                                            <View style={styles.profileScaleBadge}>
                                                <Ionicons name="ribbon-outline" size={10} color="#D4AF37" style={{ marginRight: 3 }} />
                                                <Text style={styles.profileScaleText}>
                                                    Scale {selectedEmployee.salary_scale || 'U4'}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>

                                {/* Uganda Statutory & Government Identifiers */}
                                <View style={styles.sectionHeaderLine}>
                                    <Ionicons name="shield-checkmark-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                    <Text style={styles.sectionLabel}>Civil Service Identifiers</Text>
                                </View>
                                <View style={styles.infoCard}>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Employee No (LG):</Text>
                                        <Text style={[styles.infoVal, { fontWeight: '800', color: '#0B2545' }]}>
                                            {selectedEmployee.employee_no}
                                        </Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>IPPS Number:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.ipps_no || 'Pending IPPS Entry'}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>National ID (NIN):</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.nin || 'Not Recorded'}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>URA Tax ID (TIN):</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.tin || 'Not Recorded'}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>NSSF Member No:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.nssf_no || 'Not Recorded'}</Text>
                                    </View>
                                </View>

                                {/* Compensation & Bank Details */}
                                <View style={styles.sectionHeaderLine}>
                                    <Ionicons name="cash-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                    <Text style={styles.sectionLabel}>Compensation & Payroll Disbursement</Text>
                                </View>
                                <View style={styles.infoCard}>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Salary Scale:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.salary_scale || 'U4'}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Monthly Basic Salary:</Text>
                                        <Text style={[styles.infoVal, { color: '#059669', fontWeight: '800' }]}>
                                            UGX {Number(selectedEmployee.basic_salary).toLocaleString()}
                                        </Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Disbursement Bank:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.bank_name || 'Stanbic Bank Uganda'}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Bank Account No:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.bank_account_no || 'Direct EFT Account'}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Date of First Appointment:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.date_hired}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>District of Origin:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.district_of_origin || 'Kampala'}</Text>
                                    </View>
                                </View>

                                {/* Contact Details */}
                                <View style={styles.sectionHeaderLine}>
                                    <Ionicons name="call-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                    <Text style={styles.sectionLabel}>Contact & Residential Information</Text>
                                </View>
                                <View style={styles.infoCard}>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Official Email:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.email}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Telephone:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.phone}</Text>
                                    </View>
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoKey}>Physical Address:</Text>
                                        <Text style={styles.infoVal}>{selectedEmployee.address}</Text>
                                    </View>
                                </View>

                                {/* Leave Balances */}
                                {selectedEmployee.leave_balances && selectedEmployee.leave_balances.length > 0 && (
                                    <>
                                        <View style={styles.sectionHeaderLine}>
                                            <Ionicons name="calendar-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                            <Text style={styles.sectionLabel}>Standing Orders Leave Entitlements (CY 2026)</Text>
                                        </View>
                                        <View style={styles.infoCard}>
                                            {selectedEmployee.leave_balances.map((b) => (
                                                <View key={b.id || b.leave_code} style={styles.leaveBalRow}>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.leaveBalName}>{b.leave_name}</Text>
                                                        <Text style={styles.leaveBalUsed}>
                                                            Used: {b.used_days}d • Pending: {b.pending_days}d
                                                        </Text>
                                                    </View>
                                                    <View style={styles.leaveBalRemainChip}>
                                                        <Text style={styles.leaveBalRemainText}>
                                                            {b.remaining_days} days left
                                                        </Text>
                                                    </View>
                                                </View>
                                            ))}
                                        </View>
                                    </>
                                )}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Enrol New Civil Service Officer Modal (HR Admin) */}
            <Modal visible={showCreateModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalHeaderTag}>PUBLIC SERVICE RECRUITMENT</Text>
                                <Text style={styles.modalHeaderTitle}>Enrol Civil Service Officer</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowCreateModal(false)} style={styles.closeBtn}>
                                <Ionicons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            <View style={styles.formSectionRow}>
                                <Ionicons name="person-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                <Text style={styles.formSectionTitle}>Personal Particulars</Text>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>First Name *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.first_name}
                                        onChangeText={(v) => setFormData({ ...formData, first_name: v })}
                                        placeholder="e.g. Brenda"
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Last Name *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.last_name}
                                        onChangeText={(v) => setFormData({ ...formData, last_name: v })}
                                        placeholder="e.g. Nakato"
                                    />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Gender</Text>
                                    <View style={styles.pillRow}>
                                        {['Male', 'Female'].map((g) => (
                                            <TouchableOpacity
                                                key={g}
                                                style={[styles.pillBtn, formData.gender === g && styles.pillBtnActive]}
                                                onPress={() => setFormData({ ...formData, gender: g })}
                                            >
                                                <Text style={[styles.pillBtnText, formData.gender === g && styles.pillBtnTextActive]}>
                                                    {g}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Date of Birth (YYYY-MM-DD)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.birth_date}
                                        onChangeText={(v) => setFormData({ ...formData, birth_date: v })}
                                    />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Official Email *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.email}
                                        onChangeText={(v) => setFormData({ ...formData, email: v })}
                                        placeholder="officer@localgov.go.ug"
                                        autoCapitalize="none"
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Phone Number *</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.phone}
                                        onChangeText={(v) => setFormData({ ...formData, phone: v })}
                                        placeholder="+256 772 000000"
                                    />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>District of Origin</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.district_of_origin}
                                        onChangeText={(v) => setFormData({ ...formData, district_of_origin: v })}
                                        placeholder="e.g. Kampala / Wakiso / Gulu"
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Home Address</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.address}
                                        onChangeText={(v) => setFormData({ ...formData, address: v })}
                                        placeholder="Plot/Village, Division"
                                    />
                                </View>
                            </View>

                            <View style={styles.formSectionRow}>
                                <Ionicons name="business-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                <Text style={styles.formSectionTitle}>Directorate & Position</Text>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Directorate / Department *</Text>
                                <View style={styles.selectBox}>
                                    {departments.map((d) => (
                                        <TouchableOpacity
                                            key={d.id}
                                            style={[styles.selectOption, String(formData.department_id) === String(d.id) && styles.selectOptionActive]}
                                            onPress={() => setFormData({ ...formData, department_id: String(d.id) })}
                                        >
                                            <Text style={[styles.selectOptionText, String(formData.department_id) === String(d.id) && styles.selectOptionTextActive]}>
                                                {d.code} - {d.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Position Title *</Text>
                                <View style={styles.selectBox}>
                                    {positions.map((p) => (
                                        <TouchableOpacity
                                            key={p.id}
                                            style={[styles.selectOption, String(formData.position_id) === String(p.id) && styles.selectOptionActive]}
                                            onPress={() => handleSelectPosition(p.id)}
                                        >
                                            <Text style={[styles.selectOptionText, String(formData.position_id) === String(p.id) && styles.selectOptionTextActive]}>
                                                {p.title} ({p.salary_scale || 'U4'})
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Salary Scale</Text>
                                    <View style={styles.scaleSelectorRow}>
                                        {UG_SALARY_SCALES.map((sc) => (
                                            <TouchableOpacity
                                                key={sc}
                                                style={[styles.scalePill, formData.salary_scale === sc && styles.scalePillActive]}
                                                onPress={() => {
                                                    let rate = 1500000;
                                                    if (sc === 'U1SE') rate = 6500000;
                                                    else if (sc === 'U1') rate = 4800000;
                                                    else if (sc === 'U2') rate = 3400000;
                                                    else if (sc === 'U3') rate = 2400000;
                                                    else if (sc === 'U4') rate = 1500000;
                                                    else if (sc === 'U5') rate = 950000;
                                                    else if (sc === 'U6') rate = 650000;
                                                    else if (sc === 'U7') rate = 450000;
                                                    setFormData({ ...formData, salary_scale: sc, basic_salary: rate });
                                                }}
                                            >
                                                <Text style={[styles.scalePillText, formData.salary_scale === sc && styles.scalePillTextActive]}>
                                                    {sc}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Monthly Basic Salary (UGX)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={String(formData.basic_salary)}
                                        keyboardType="numeric"
                                        onChangeText={(v) => setFormData({ ...formData, basic_salary: parseFloat(v) || 0 })}
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Employment Terms</Text>
                                    <View style={styles.pillRow}>
                                        {['Permanent', 'Contract'].map((t) => (
                                            <TouchableOpacity
                                                key={t}
                                                style={[styles.pillBtn, formData.employment_type === t && styles.pillBtnActive]}
                                                onPress={() => setFormData({ ...formData, employment_type: t })}
                                            >
                                                <Text style={[styles.pillBtnText, formData.employment_type === t && styles.pillBtnTextActive]}>
                                                    {t}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            </View>

                            <View style={styles.formSectionRow}>
                                <Ionicons name="card-outline" size={14} color="#0B2545" style={{ marginRight: 5 }} />
                                <Text style={styles.formSectionTitle}>Identifiers & Bank Details</Text>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>NIN (National ID)</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.nin}
                                        onChangeText={(v) => setFormData({ ...formData, nin: v })}
                                        placeholder="e.g. CM8001234567AB"
                                        autoCapitalize="characters"
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>IPPS Number</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.ipps_no}
                                        onChangeText={(v) => setFormData({ ...formData, ipps_no: v })}
                                        placeholder="e.g. IPPS-100234"
                                    />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>NSSF Number</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.nssf_no}
                                        onChangeText={(v) => setFormData({ ...formData, nssf_no: v })}
                                        placeholder="e.g. NSSF-10023456"
                                    />
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>URA TIN</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.tin}
                                        onChangeText={(v) => setFormData({ ...formData, tin: v })}
                                        placeholder="e.g. 1001234567"
                                    />
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Disbursement Bank</Text>
                                    <View style={styles.selectBox}>
                                        {UG_BANKS.map((b) => (
                                            <TouchableOpacity
                                                key={b}
                                                style={[styles.selectOption, formData.bank_name === b && styles.selectOptionActive]}
                                                onPress={() => setFormData({ ...formData, bank_name: b })}
                                            >
                                                <Text style={[styles.selectOptionText, formData.bank_name === b && styles.selectOptionTextActive]}>
                                                    {b}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                                <View style={styles.formCol}>
                                    <Text style={styles.formLabel}>Bank Account No.</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={formData.bank_account_no}
                                        onChangeText={(v) => setFormData({ ...formData, bank_account_no: v })}
                                        placeholder="e.g. 9030012345678"
                                    />
                                </View>
                            </View>

                            <TouchableOpacity
                                style={[styles.submitFormBtn, createSubmitting && { opacity: 0.7 }]}
                                onPress={handleCreateEmployee}
                                disabled={createSubmitting}
                                activeOpacity={0.8}
                            >
                                {createSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <View style={styles.submitBtnContent}>
                                        <Ionicons name="person-add-outline" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                                        <Text style={styles.submitFormBtnText}>Enrol Officer in IPPS System</Text>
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
    searchBarContainer: {
        backgroundColor: '#0B2545',
        paddingHorizontal: 14,
        paddingBottom: 10,
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 6,
        paddingHorizontal: 10,
        height: 38,
    },
    searchLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: '#64748B',
        marginRight: 6,
    },
    searchInput: {
        flex: 1,
        fontSize: 12.5,
        color: '#0F172A',
    },
    clearSearch: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '700',
        paddingHorizontal: 4,
    },
    filterChipScrollContainer: {
        backgroundColor: '#0B2545',
        paddingBottom: 8,
    },
    chipScroll: {
        paddingHorizontal: 14,
    },
    chip: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        marginRight: 6,
    },
    chipActive: {
        backgroundColor: '#D97706',
    },
    chipInnerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    chipText: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#E2E8F0',
    },
    chipTextActive: {
        color: '#FFFFFF',
    },
    listContent: {
        padding: 14,
        paddingBottom: 28,
    },
    empCard: {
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
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarCircle: {
        width: 38,
        height: 38,
        borderRadius: 4,
        backgroundColor: '#0B2545',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    avatarInitials: {
        color: '#D4AF37',
        fontSize: 14,
        fontWeight: '800',
    },
    headerInfoCol: {
        flex: 1,
    },
    empName: {
        fontSize: 13.5,
        fontWeight: '800',
        color: '#0F172A',
    },
    empPosition: {
        fontSize: 11,
        color: '#475569',
        marginTop: 1,
    },
    empDept: {
        fontSize: 10,
        color: '#64748B',
        marginTop: 1,
    },
    cardFooterRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
    },
    cardIdCol: {
        flex: 1,
    },
    cardInlineId: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 1,
    },
    cardRightCol: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardEmpNo: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#64748B',
    },
    cardNin: {
        fontSize: 9.5,
        color: '#94A3B8',
    },
    salaryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    salaryChipText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#334155',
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
        fontSize: 9.5,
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
    profileHeaderBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: 6,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    profileAvatar: {
        width: 48,
        height: 48,
        borderRadius: 6,
        backgroundColor: '#0B2545',
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileAvatarText: {
        color: '#D4AF37',
        fontSize: 18,
        fontWeight: '900',
    },
    profileName: {
        fontSize: 15,
        fontWeight: '800',
        color: '#0F172A',
    },
    profilePosition: {
        fontSize: 11.5,
        color: '#475569',
        marginTop: 1,
    },
    profileDept: {
        fontSize: 10.5,
        color: '#64748B',
        marginTop: 1,
    },
    profileBadgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 5,
    },
    profileScaleBadge: {
        backgroundColor: '#0B2545',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 3,
        marginLeft: 6,
    },
    profileScaleText: {
        color: '#D4AF37',
        fontSize: 9,
        fontWeight: '800',
    },
    sectionHeaderLine: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 5,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#475569',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    infoCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 6,
        padding: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 8,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 5,
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
    },
    infoKey: {
        fontSize: 11.5,
        color: '#64748B',
        fontWeight: '500',
    },
    infoVal: {
        fontSize: 11.5,
        color: '#0F172A',
        fontWeight: '700',
    },
    leaveBalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 5,
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
    },
    leaveBalName: {
        fontSize: 11.5,
        fontWeight: '700',
        color: '#1E293B',
    },
    leaveBalUsed: {
        fontSize: 9.5,
        color: '#64748B',
        marginTop: 1,
    },
    leaveBalRemainChip: {
        backgroundColor: '#ECFDF5',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 4,
    },
    leaveBalRemainText: {
        fontSize: 10.5,
        fontWeight: '800',
        color: '#059669',
    },
    formSectionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 6,
    },
    formSectionTitle: {
        fontSize: 11.5,
        fontWeight: '800',
        color: '#0B2545',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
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
    pillRow: {
        flexDirection: 'row',
    },
    pillBtn: {
        flex: 1,
        paddingVertical: 5,
        alignItems: 'center',
        borderRadius: 4,
        backgroundColor: '#F1F5F9',
        marginRight: 4,
        borderWidth: 1,
        borderColor: '#CBD5E1',
    },
    pillBtnActive: {
        backgroundColor: '#0B2545',
        borderColor: '#0B2545',
    },
    pillBtnText: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#475569',
    },
    pillBtnTextActive: {
        color: '#FFFFFF',
    },
    scaleSelectorRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    scalePill: {
        paddingHorizontal: 7,
        paddingVertical: 4,
        borderRadius: 3,
        backgroundColor: '#F1F5F9',
        marginRight: 4,
        marginBottom: 4,
        borderWidth: 1,
        borderColor: '#CBD5E1',
    },
    scalePillActive: {
        backgroundColor: '#D97706',
        borderColor: '#D97706',
    },
    scalePillText: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#334155',
    },
    scalePillTextActive: {
        color: '#FFFFFF',
    },
    selectBox: {
        maxHeight: 110,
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
    submitBtnContent: {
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
