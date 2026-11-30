/**
 * Republic of Uganda - Local Government HRIS
 * Root Mobile Application (Professional Civil Service Standard)
 * Clean, modern interface with native vector icons - Built with Expo SDK 57
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    ActivityIndicator,
    Platform
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { registerRootComponent } from 'expo';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import DirectoryScreen from './src/screens/DirectoryScreen';
import LeaveManagementScreen from './src/screens/LeaveManagementScreen';
import PayrollPayslipScreen from './src/screens/PayrollPayslipScreen';

const TABS = [
    { key: 'Dashboard', label: 'Overview',  icon: 'grid-outline',       activeIcon: 'grid' },
    { key: 'Directory', label: 'Personnel', icon: 'people-outline',     activeIcon: 'people' },
    { key: 'Leaves',    label: 'Leaves',    icon: 'calendar-outline',   activeIcon: 'calendar' },
    { key: 'Payroll',   label: 'Payroll',   icon: 'wallet-outline',     activeIcon: 'wallet' },
];

function MainNavigator() {
    const { user, isLoading } = useAuth();
    const [activeTab, setActiveTab] = useState('Dashboard');

    if (isLoading) {
        return (
            <View style={styles.splashContainer}>
                <View style={styles.splashEmblem}>
                    <Ionicons name="shield-checkmark" size={32} color="#D4AF37" />
                    <Text style={styles.splashEmblemText}>UG</Text>
                </View>
                <Text style={styles.splashTag}>REPUBLIC OF UGANDA</Text>
                <Text style={styles.splashTitle}>LOCAL GOVERNMENT HRIS</Text>
                <Text style={styles.splashSub}>Ministry of Local Government • Public Service Commission</Text>
                <ActivityIndicator size="small" color="#D4AF37" style={{ marginTop: 22 }} />
            </View>
        );
    }

    if (!user) {
        return <LoginScreen />;
    }

    const renderActiveScreen = () => {
        switch (activeTab) {
            case 'Dashboard':
                return <DashboardScreen onNavigateTab={setActiveTab} />;
            case 'Directory':
                return <DirectoryScreen />;
            case 'Leaves':
                return <LeaveManagementScreen />;
            case 'Payroll':
                return <PayrollPayslipScreen />;
            default:
                return <DashboardScreen onNavigateTab={setActiveTab} />;
        }
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <StatusBar barStyle="light-content" backgroundColor="#0B2545" />

            <View style={styles.contentContainer}>
                {renderActiveScreen()}
            </View>

            {/* Bottom Tab Bar */}
            <View style={styles.bottomTabBar}>
                {TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const iconName = isActive ? tab.activeIcon : tab.icon;
                    const iconColor = isActive ? '#D4AF37' : '#94A3B8';

                    return (
                        <TouchableOpacity
                            key={tab.key}
                            style={[styles.tabButton, isActive && styles.tabButtonActive]}
                            onPress={() => setActiveTab(tab.key)}
                            activeOpacity={0.7}
                        >
                            <Ionicons name={iconName} size={20} color={iconColor} />
                            <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                                {tab.label}
                            </Text>
                            {isActive && <View style={styles.activeIndicator} />}
                        </TouchableOpacity>
                    );
                })}
            </View>
        </SafeAreaView>
    );
}

export default function App() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <MainNavigator />
            </AuthProvider>
        </SafeAreaProvider>
    );
}

registerRootComponent(App);

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#0B2545',
    },
    contentContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    bottomTabBar: {
        flexDirection: 'row',
        backgroundColor: '#0B2545',
        borderTopWidth: 1.5,
        borderTopColor: '#D97706', // Civic Gold Accent
        paddingVertical: Platform.OS === 'ios' ? 8 : 6,
        paddingHorizontal: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.12,
        shadowRadius: 5,
        elevation: 8,
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 3,
        borderRadius: 6,
        position: 'relative',
    },
    tabButtonActive: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    tabLabel: {
        fontSize: 10.5,
        fontWeight: '600',
        color: '#94A3B8',
        marginTop: 3,
        letterSpacing: 0.2,
    },
    tabLabelActive: {
        color: '#D4AF37',
        fontWeight: '800',
    },
    activeIndicator: {
        position: 'absolute',
        bottom: -4,
        width: 20,
        height: 2.5,
        backgroundColor: '#D4AF37',
        borderRadius: 1,
    },
    splashContainer: {
        flex: 1,
        backgroundColor: '#07162C',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    splashEmblem: {
        width: 68,
        height: 68,
        borderRadius: 10,
        backgroundColor: '#0F2F59',
        borderWidth: 2,
        borderColor: '#D4AF37',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },
    splashEmblemText: {
        fontSize: 12,
        fontWeight: '900',
        color: '#D4AF37',
        letterSpacing: 1,
        marginTop: 2,
    },
    splashTag: {
        fontSize: 10.5,
        fontWeight: '800',
        color: '#D4AF37',
        letterSpacing: 1.5,
        textTransform: 'uppercase',
    },
    splashTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 0.8,
        marginTop: 4,
    },
    splashSub: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 4,
        textAlign: 'center',
    },
});
