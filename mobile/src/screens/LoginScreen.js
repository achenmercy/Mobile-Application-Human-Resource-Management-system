/**
 * Republic of Uganda - Local Government HRIS
 * Civic Login Screen (Professional Civil Service Standard)
 * Clean, modern interface without emojis
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { API_BASE_PATH, getDetectedHost, getEffectiveBaseUrl, setApiBaseUrl, testConnection } from '../api/apiConfig';

export default function LoginScreen() {
    const { login, isLoading, authError } = useAuth();

    const [username, setUsername] = useState('admin_hr');
    const [password, setPassword] = useState('Admin@123');
    const [showPassword, setShowPassword] = useState(false);
    const [showServerConfig, setShowServerConfig] = useState(false);
    const [serverUrl, setServerUrl] = useState(getEffectiveBaseUrl());
    const [urlSaved, setUrlSaved] = useState(false);
    const [pingStatus, setPingStatus] = useState(null);
    const [pinging, setPinging] = useState(false);

    const handleLogin = async () => {
        if (!username.trim() || !password.trim()) {
            Alert.alert('Required Fields', 'Please enter your username/email and password.');
            return;
        }
        const result = await login(username.trim(), password);
        if (!result.success && result.error) {
            Alert.alert('Authentication Failed', result.error);
        }
    };

    const handlePreset = (user, pass) => {
        setUsername(user);
        setPassword(pass);
    };

    const handleApplyServerUrl = (urlToSet) => {
        const target = urlToSet || serverUrl;
        setServerUrl(target);
        setApiBaseUrl(target);
        setUrlSaved(true);
        setTimeout(() => setUrlSaved(false), 2000);
    };

    const handlePingServer = async () => {
        setPinging(true);
        setPingStatus(null);
        try {
            const res = await testConnection(serverUrl.trim());
            setPingStatus(res);
        } catch (e) {
            setPingStatus({ success: false, message: e.message });
        } finally {
            setPinging(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}
        >
            <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
                {/* Authority Header Section */}
                <View style={styles.heroSection}>
                    <View style={styles.sealEmblem}>
                        <Ionicons name="shield-checkmark" size={28} color="#D4AF37" />
                    </View>
                    <Text style={styles.heroGovText}>REPUBLIC OF UGANDA</Text>
                    <Text style={styles.heroCityText}>MINISTRY OF LOCAL GOVERNMENT</Text>
                    <View style={styles.goldDivider} />
                    <Text style={styles.heroAppTitle}>Human Resource Information System</Text>
                    <Text style={styles.heroSubtitle}>Public Service Commission • District & City Administration</Text>
                </View>

                {/* Login Form Card */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Official Sign-In</Text>
                    <Text style={styles.cardSubtitle}>Enter your civil service credentials to access IPPS records</Text>

                    {authError && (
                        <View style={styles.errorBanner}>
                            <Ionicons name="alert-circle-outline" size={16} color="#B91C1C" style={{ marginRight: 6 }} />
                            <Text style={styles.errorText}>{authError}</Text>
                        </View>
                    )}

                    {/* Username Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Username or Official Email</Text>
                        <View style={styles.inputWithIcon}>
                            <Ionicons name="person-outline" size={17} color="#64748B" style={styles.inputLeadingIcon} />
                            <TextInput
                                style={styles.inputInner}
                                value={username}
                                onChangeText={setUsername}
                                placeholder="admin_hr or officer@localgov.go.ug"
                                placeholderTextColor="#94A3B8"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>
                    </View>

                    {/* Password Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Password</Text>
                        <View style={styles.inputWithIcon}>
                            <Ionicons name="lock-closed-outline" size={17} color="#64748B" style={styles.inputLeadingIcon} />
                            <TextInput
                                style={styles.inputInner}
                                value={password}
                                onChangeText={setPassword}
                                placeholder="Enter password"
                                placeholderTextColor="#94A3B8"
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeToggle}>
                                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color="#64748B" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                        onPress={handleLogin}
                        disabled={isLoading}
                        activeOpacity={0.8}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <View style={styles.submitBtnContent}>
                                <Ionicons name="log-in-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                                <Text style={styles.submitButtonText}>Log In to Portal</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Quick Demo Credentials Presets */}
                    <View style={styles.presetsSection}>
                        <Text style={styles.presetsTitle}>Quick Access Profiles</Text>
                        <View style={styles.presetButtonsRow}>
                            <TouchableOpacity
                                style={[styles.presetBtn, styles.presetAdmin]}
                                onPress={() => handlePreset('admin_hr', 'Admin@123')}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="shield-checkmark" size={15} color="#B45309" style={{ marginBottom: 2 }} />
                                <Text style={styles.presetBtnRole}>HR Admin</Text>
                                <Text style={styles.presetBtnName}>Dr. Namubiru</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.presetBtn, styles.presetDeptHead]}
                                onPress={() => handlePreset('depthead_treasury', 'DeptHead@123')}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="briefcase" size={15} color="#1D4ED8" style={{ marginBottom: 2 }} />
                                <Text style={styles.presetBtnRole}>Dept Head</Text>
                                <Text style={styles.presetBtnName}>Hon. Okello</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.presetBtn, styles.presetStaff]}
                                onPress={() => handlePreset('staff_maria', 'Staff@123')}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="person" size={15} color="#047857" style={{ marginBottom: 2 }} />
                                <Text style={styles.presetBtnRole}>Officer</Text>
                                <Text style={styles.presetBtnName}>B. Nakato</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Server Configuration Accordion */}
                    <TouchableOpacity
                        style={styles.serverConfigToggle}
                        onPress={() => setShowServerConfig(!showServerConfig)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.serverToggleRow}>
                            <Ionicons name="server-outline" size={13} color="#64748B" style={{ marginRight: 5 }} />
                            <Text style={styles.serverConfigToggleText} numberOfLines={1}>
                                Server: {serverUrl}
                            </Text>
                            <Ionicons name={showServerConfig ? "chevron-up" : "chevron-down"} size={13} color="#64748B" style={{ marginLeft: 4 }} />
                        </View>
                    </TouchableOpacity>

                    {showServerConfig && (
                        <View style={styles.serverConfigBox}>
                            <Text style={styles.serverConfigHint}>
                                Select active network endpoint or enter host IP:
                            </Text>

                            {/* Preset Host Buttons */}
                            <View style={styles.hostPresetRow}>
                                <TouchableOpacity
                                    style={styles.hostPresetBtn}
                                    onPress={() => handleApplyServerUrl(`http://${getDetectedHost()}${API_BASE_PATH}`)}
                                >
                                    <Ionicons name="wifi-outline" size={12} color="#334155" style={{ marginRight: 3 }} />
                                    <Text style={styles.hostPresetText}>Wi-Fi ({getDetectedHost()})</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.hostPresetBtn}
                                    onPress={() => handleApplyServerUrl(`http://localhost${API_BASE_PATH}`)}
                                >
                                    <Ionicons name="laptop-outline" size={12} color="#334155" style={{ marginRight: 3 }} />
                                    <Text style={styles.hostPresetText}>Localhost</Text>
                                </TouchableOpacity>
                            </View>

                            <TextInput
                                style={styles.inputSmall}
                                value={serverUrl}
                                onChangeText={setServerUrl}
                                autoCapitalize="none"
                                placeholder={`http://<server-ip>${API_BASE_PATH}`}
                            />

                            <View style={styles.serverActionRow}>
                                <TouchableOpacity
                                    style={styles.saveUrlBtn}
                                    onPress={() => handleApplyServerUrl()}
                                >
                                    <Ionicons name="checkmark-circle-outline" size={13} color="#FFFFFF" style={{ marginRight: 3 }} />
                                    <Text style={styles.saveUrlText}>
                                        {urlSaved ? 'Applied' : 'Apply URL'}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.pingBtn}
                                    onPress={handlePingServer}
                                    disabled={pinging}
                                >
                                    {pinging ? (
                                        <ActivityIndicator color="#0B2545" size="small" />
                                    ) : (
                                        <View style={styles.pingBtnContent}>
                                            <Ionicons name="pulse-outline" size={13} color="#0369A1" style={{ marginRight: 3 }} />
                                            <Text style={styles.pingBtnText}>Test Server</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            </View>

                            {pingStatus && (
                                <View style={[styles.pingResult, pingStatus.success ? styles.pingSuccess : styles.pingError]}>
                                    <Ionicons
                                        name={pingStatus.success ? "checkmark-circle" : "close-circle"}
                                        size={14}
                                        color={pingStatus.success ? "#166534" : "#991B1B"}
                                        style={{ marginRight: 4 }}
                                    />
                                    <Text style={pingStatus.success ? styles.pingSuccessText : styles.pingErrorText}>
                                        {pingStatus.message}
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>

                {/* Footer Note */}
                <View style={styles.footer}>
                    <View style={styles.footerSecurityRow}>
                        <Ionicons name="shield-checkmark" size={13} color="#D4AF37" style={{ marginRight: 4 }} />
                        <Text style={styles.footerSecurity}>Protected Civil Service System</Text>
                    </View>
                    <Text style={styles.footerCopy}>
                        Ministry of Local Government • Integrated Personnel & Payroll System (IPPS)
                    </Text>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    keyboardView: {
        flex: 1,
        backgroundColor: '#07162C',
    },
    scrollContainer: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 36,
        paddingBottom: 36,
        justifyContent: 'center',
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: 22,
    },
    sealEmblem: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: '#0F2F59',
        borderWidth: 1.5,
        borderColor: '#D4AF37',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    sealEmblemText: {
        fontSize: 22,
        fontWeight: '900',
        color: '#D4AF37',
        letterSpacing: 1,
    },
    heroGovText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#D4AF37',
        letterSpacing: 1.5,
        textAlign: 'center',
    },
    heroCityText: {
        fontSize: 13,
        fontWeight: '900',
        color: '#F8FAFC',
        letterSpacing: 0.5,
        marginTop: 2,
        textAlign: 'center',
    },
    goldDivider: {
        width: 40,
        height: 2,
        backgroundColor: '#D97706',
        borderRadius: 1,
        marginVertical: 10,
    },
    heroAppTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#FFFFFF',
        textAlign: 'center',
    },
    heroSubtitle: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 3,
        textAlign: 'center',
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0B2545',
    },
    cardSubtitle: {
        fontSize: 11.5,
        color: '#64748B',
        marginTop: 2,
        marginBottom: 14,
    },
    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        borderWidth: 1,
        borderColor: '#FECACA',
        borderRadius: 6,
        padding: 10,
        marginBottom: 12,
    },
    errorText: {
        color: '#B91C1C',
        fontSize: 11.5,
        fontWeight: '600',
        flex: 1,
    },
    inputGroup: {
        marginBottom: 12,
    },
    inputLabel: {
        fontSize: 11.5,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 5,
    },
    inputWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 6,
        paddingHorizontal: 10,
    },
    inputLeadingIcon: {
        marginRight: 8,
    },
    inputInner: {
        flex: 1,
        paddingVertical: 10,
        fontSize: 13.5,
        color: '#0F172A',
    },
    eyeToggle: {
        padding: 6,
    },
    inputSmall: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#94A3B8',
        borderRadius: 4,
        paddingHorizontal: 10,
        paddingVertical: 7,
        fontSize: 11.5,
        color: '#0F172A',
        marginTop: 6,
    },
    submitButton: {
        backgroundColor: '#0B2545',
        paddingVertical: 13,
        borderRadius: 6,
        alignItems: 'center',
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#D4AF37',
    },
    submitButtonDisabled: {
        opacity: 0.7,
    },
    submitBtnContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    presetsSection: {
        marginTop: 18,
        paddingTop: 14,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    presetsTitle: {
        fontSize: 10.5,
        fontWeight: '800',
        color: '#475569',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
        marginBottom: 8,
    },
    presetButtonsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    presetBtn: {
        flex: 1,
        paddingVertical: 7,
        paddingHorizontal: 6,
        borderRadius: 5,
        alignItems: 'center',
        marginHorizontal: 2,
        borderWidth: 1,
    },
    presetAdmin: {
        backgroundColor: '#FEF3C7',
        borderColor: '#FCD34D',
    },
    presetDeptHead: {
        backgroundColor: '#EFF6FF',
        borderColor: '#BFDBFE',
    },
    presetStaff: {
        backgroundColor: '#ECFDF5',
        borderColor: '#A7F3D0',
    },
    presetBtnRole: {
        fontSize: 9.5,
        fontWeight: '800',
        color: '#1E293B',
        textTransform: 'uppercase',
    },
    presetBtnName: {
        fontSize: 9,
        color: '#64748B',
        marginTop: 1,
    },
    serverConfigToggle: {
        marginTop: 16,
        alignItems: 'center',
    },
    serverToggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    serverConfigToggleText: {
        fontSize: 10.5,
        color: '#64748B',
        fontWeight: '600',
    },
    serverConfigBox: {
        marginTop: 8,
        padding: 10,
        backgroundColor: '#F1F5F9',
        borderRadius: 6,
    },
    serverConfigHint: {
        fontSize: 10.5,
        color: '#475569',
        lineHeight: 15,
        marginBottom: 6,
    },
    hostPresetRow: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    hostPresetBtn: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#E2E8F0',
        paddingVertical: 5,
        paddingHorizontal: 6,
        borderRadius: 4,
        marginHorizontal: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    hostPresetText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#334155',
    },
    serverActionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6,
    },
    saveUrlBtn: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#0284C7',
        paddingVertical: 7,
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 4,
    },
    saveUrlText: {
        color: '#FFFFFF',
        fontSize: 10.5,
        fontWeight: '700',
    },
    pingBtn: {
        flex: 1,
        backgroundColor: '#E0F2FE',
        borderWidth: 1,
        borderColor: '#7DD3FC',
        paddingVertical: 7,
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 4,
    },
    pingBtnContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    pingBtnText: {
        color: '#0369A1',
        fontSize: 10.5,
        fontWeight: '700',
    },
    pingResult: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        padding: 6,
        borderRadius: 4,
    },
    pingSuccess: {
        backgroundColor: '#DCFCE7',
    },
    pingError: {
        backgroundColor: '#FEE2E2',
    },
    pingSuccessText: {
        fontSize: 10.5,
        color: '#166534',
        fontWeight: '600',
        flex: 1,
    },
    pingErrorText: {
        fontSize: 10.5,
        color: '#991B1B',
        fontWeight: '600',
        flex: 1,
    },
    footer: {
        alignItems: 'center',
        marginTop: 20,
    },
    footerSecurityRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    footerSecurity: {
        fontSize: 10.5,
        fontWeight: '700',
        color: '#D4AF37',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    footerCopy: {
        fontSize: 9.5,
        color: '#64748B',
        textAlign: 'center',
        marginTop: 3,
        lineHeight: 13,
    },
});
