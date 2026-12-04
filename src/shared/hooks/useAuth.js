import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import * as authApi from '../../api/authApi.js';
import { getAuthToken, saveAuth } from '../../api/authStorage.js';
import useTranslation from './../translation/useTranslation.js';

export const useAuth = ({ autoFetchProfile = false } = {}) => {
    const { t } = useTranslation();
    // Keep latest `t` in a ref so `loadProfile` stays stable and does not
    // re-fetch `/auth/me` when the user toggles the UI language in Settings.
    const translationRef = useRef(t);
    translationRef.current = t;
    const [profile, setProfile] = useState(null);
    const [isProfileLoading, setIsProfileLoading] = useState(autoFetchProfile);
    const [profileError, setProfileError] = useState('');
    const [isPasswordSaving, setIsPasswordSaving] = useState(false);

    const loadProfile = useCallback(async () => {
        try {
            setIsProfileLoading(true);
            setProfileError('');
            const user = await authApi.getMe();
            setProfile(user);
            return user;
        } catch (error) {
            console.error('Could not load profile:', error);
            setProfileError(error?.message || translationRef.current('settings.profileError'));
            return null;
        } finally {
            setIsProfileLoading(false);
        }
    }, []);

    useEffect(() => {
        if (autoFetchProfile) {
            loadProfile();
        }
    }, [autoFetchProfile, loadProfile]);

    const changeUserPassword = useCallback(async ({ currentPassword, newPassword }) => {
        try {
            setIsPasswordSaving(true);
            await authApi.changePassword({ currentPassword, newPassword });
            toast.success(t('settings.passwordChanged'));
            return { success: true };
        } catch (error) {
            console.error('Could not change password:', error);
            return {
                success: false,
                error: error?.message || t('settings.passwordChangeError'),
            };
        } finally {
            setIsPasswordSaving(false);
        }
    }, [t]);

    const login = useCallback(async (credentials) => {
        const authResponse = await authApi.login(credentials);
        saveAuth(authResponse);
        return authResponse;
    }, []);

    const register = useCallback(async (payload) => {
        const authResponse = await authApi.register(payload);
        saveAuth(authResponse);
        return authResponse;
    }, []);

    const logout = useCallback(() => {
        authApi.logout();
    }, []);

    const isAuthenticated = useCallback(() => {
        return Boolean(getAuthToken());
    }, []);

    return {
        profile,
        isProfileLoading,
        profileError,
        isPasswordSaving,
        loadProfile,
        changeUserPassword,
        login,
        register,
        logout,
        isAuthenticated,
    };
};

export default useAuth;