/**
 * Local Government HRIS - Authentication Context
 * Manages user session, permissions, role transitions, and credentials
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import { authApi } from '../api/apiConfig';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [authError, setAuthError] = useState(null);

    // Initial load: check local storage if available
    useEffect(() => {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                const savedUser = window.localStorage.getItem('hris_user');
                const savedToken = window.localStorage.getItem('hris_token');
                if (savedUser && savedToken) {
                    setUser(JSON.parse(savedUser));
                    setToken(savedToken);
                }
            }
        } catch (e) {
            console.log('Storage init error:', e);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const login = async (username, password) => {
        setIsLoading(true);
        setAuthError(null);
        try {
            const res = await authApi.login({ username, password });
            if (res.success && res.data) {
                const userData = res.data.user;
                const tokenData = res.data.token;

                setUser(userData);
                setToken(tokenData);

                try {
                    if (typeof window !== 'undefined' && window.localStorage) {
                        window.localStorage.setItem('hris_user', JSON.stringify(userData));
                        window.localStorage.setItem('hris_token', tokenData);
                    }
                } catch (err) {
                    console.log('Storage write error:', err);
                }
                return { success: true, user: userData };
            } else {
                throw new Error(res.message || 'Login failed');
            }
        } catch (err) {
            const message = err.message || 'Authentication error. Please check credentials.';
            setAuthError(message);
            return { success: false, error: message };
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        setAuthError(null);
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.removeItem('hris_user');
                window.localStorage.removeItem('hris_token');
            }
        } catch (err) {
            console.log('Storage clear error:', err);
        }
    };

    // Role helpers
    const isHRAdmin = user?.role === 'hr_admin';
    const isDeptHead = user?.role === 'dept_head';
    const isEmployee = user?.role === 'employee';

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isLoading,
                authError,
                isHRAdmin,
                isDeptHead,
                isEmployee,
                login,
                logout,
                setUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
