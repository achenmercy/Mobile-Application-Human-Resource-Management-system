/**
 * Republic of Uganda - Local Government HRIS
 * API Configuration & Client
 * Connects Expo React Native mobile frontend to Pure PHP PDO Backend
 */

import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Known Wi-Fi LAN IP of the host development machine
const DEFAULT_HOST_IP = '192.168.14.251';
export const API_BASE_PATH = '/Human%20Resource%20Information%20System/backend';

/**
 * Dynamically extract host IP address from Expo environment
 */
export const getDetectedHost = () => {
    try {
        if (Platform.OS === 'web') {
            return typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
        }

        // Try extracting from Expo Constants hostUri (e.g. "192.168.14.251:8081")
        const hostUri = Constants.expoConfig?.hostUri
            || Constants.manifest2?.extra?.expoGo?.debuggerHost
            || Constants.manifest?.debuggerHost;

        if (hostUri) {
            const ip = hostUri.split(':')[0];
            if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
                return ip;
            }
        }
    } catch (e) {
        // Fallback to default
    }

    // Default fallback LAN IP for physical device
    return DEFAULT_HOST_IP;
};

/**
 * Determine default API base URL
 */
const getDefaultApiBaseUrl = () => {
    if (Platform.OS === 'web') {
        return `http://localhost${API_BASE_PATH}`;
    }
    const host = getDetectedHost();
    return `http://${host}${API_BASE_PATH}`;
};

export const API_BASE_URL = getDefaultApiBaseUrl();

// Allows dynamic runtime URL override (e.g. user toggles IP on login screen)
let customBaseUrl = null;

export const setApiBaseUrl = (url) => {
    if (!url) return;
    let clean = url.trim();
    // Remove trailing slash
    if (clean.endsWith('/')) {
        clean = clean.slice(0, -1);
    }
    customBaseUrl = clean;
};

export const getEffectiveBaseUrl = () => {
    return customBaseUrl || API_BASE_URL;
};

/**
 * Ping / Probe server to verify reachability
 */
export const testConnection = async (targetUrl) => {
    const url = (targetUrl || getEffectiveBaseUrl()) + '/benefits/read.php';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
        const res = await fetch(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        const data = await res.json();
        return {
            success: res.ok && data.success !== false,
            message: data.message || `Connected to server (${res.status})`,
            data
        };
    } catch (err) {
        clearTimeout(timeoutId);
        return {
            success: false,
            message: err.name === 'AbortError' ? 'Connection timed out (8s)' : err.message
        };
    }
};

/**
 * Universal API Fetch Wrapper
 */
export const apiFetch = async (endpoint, options = {}) => {
    const baseUrl = getEffectiveBaseUrl();
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${cleanEndpoint}`;

    const headers = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };

    const config = {
        ...options,
        headers,
    };

    if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
        config.body = JSON.stringify(options.body);
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s timeout for mobile Wi-Fi
        config.signal = controller.signal;

        const response = await fetch(url, config);
        clearTimeout(timeoutId);

        const textData = await response.text();
        let jsonData;
        try {
            jsonData = JSON.parse(textData);
        } catch (e) {
            throw new Error(`Invalid server response from ${url}: ${textData.substring(0, 120)}`);
        }

        if (!response.ok || jsonData.success === false) {
            throw new Error(jsonData.message || jsonData.error || `HTTP ${response.status}`);
        }

        return jsonData;
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error(`Connection timed out to ${baseUrl}. Check Wi-Fi connection and Apache server.`);
        }
        console.warn(`[HRIS API Error] ${endpoint}:`, error.message);
        throw error;
    }
};

/**
 * API Service Endpoints
 */
export const authApi = {
    login: (credentials) => apiFetch('/auth/login.php', {
        method: 'POST',
        body: credentials
    })
};

export const employeeApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiFetch(`/employees/read.php${query ? `?${query}` : ''}`);
    },
    getById: (id) => apiFetch(`/employees/read.php?id=${encodeURIComponent(id)}`),
    create: (employeeData) => apiFetch('/employees/create.php', {
        method: 'POST',
        body: employeeData
    })
};

export const leaveApi = {
    getList: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiFetch(`/vacations/list.php${query ? `?${query}` : ''}`);
    },
    create: (leaveData) => apiFetch('/vacations/create.php', {
        method: 'POST',
        body: leaveData
    }),
    updateStatus: (updateData) => apiFetch('/vacations/update_status.php', {
        method: 'POST',
        body: updateData
    })
};

export const payrollApi = {
    getList: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiFetch(`/payroll/list.php${query ? `?${query}` : ''}`);
    },
    getById: (payslipId) => apiFetch(`/payroll/list.php?payslip_id=${encodeURIComponent(payslipId)}`),
    process: (data) => apiFetch('/payroll/process.php', {
        method: 'POST',
        body: data
    })
};

export const benefitsApi = {
    getBenefits: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiFetch(`/benefits/read.php${query ? `?${query}` : ''}`);
    }
};
