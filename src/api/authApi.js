// authApi.js

import { apiFetch, authFetch, throwApiError } from './apiClient.js';
import {logoutAndClearLocalData} from "./authStorage.js";

// Register a user, then authenticate.
//
// Request:
// {
//   email: string,
//   password: string
// }
//
// Response:
// {
//   access_token: string,
//   token_type: "bearer"
// }
export const register = async ({ email, password, name }) => {
    const response = await apiFetch('/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, name }),
    });

    if (!response.ok) {
        await throwApiError(response, 'auth.error');
    }

    return login({ email, password });
};

// Authenticate using OAuth2PasswordRequestForm.
//
// Request:
// form-urlencoded:
// username=<email>
// password=<password>
//
// Response:
// {
//   access_token: string,
//   token_type: "bearer"
// }
export const login = async ({ email, password }) => {
    const formData = new URLSearchParams();

    formData.append('username', email);
    formData.append('password', password);

    const response = await apiFetch('/auth/token', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
    });

    if (!response.ok) {
        await throwApiError(response, 'auth.error');
    }

    return response.json();
};

// Retrieve the currently authenticated user.
//
// Headers:
// Authorization: Bearer <token>
//
// Response:
// {
//   id: string,
//   email: string,
//   createdAt: string,
//   disabled: boolean
// }
export const getMe = async () => {
    const response = await authFetch('/auth/me');

    if (!response.ok) {
        await throwApiError(response, 'settings.profileError');
    }

    return response.json();
};

export const changePassword = async ({ currentPassword, newPassword }) => {
    const response = await authFetch('/auth/password', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (!response.ok) {
        await throwApiError(response, 'settings.passwordChangeError');
    }

    return response.json();
};

// Logout clears the local draft and frontend token data.
export const logout = () => {
    logoutAndClearLocalData()
};