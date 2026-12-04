import {getAuthToken, logoutAndClearLocalData} from './authStorage.js';
import {DEFAULT_LANG, getDictionary} from '../shared/translation/index.js';

export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Read the active UI language from <html lang="..."> (kept in sync by I18nProvider)
// so API-layer errors match the current locale without needing React hooks.
const getActiveDictionary = () => {
    const lang = typeof document !== 'undefined' && document.documentElement?.lang
        ? document.documentElement.lang
        : DEFAULT_LANG;
    return getDictionary(lang);
};

// Check own properties only so untrusted backend text (e.g. "toString") never
// resolves to an inherited Object.prototype method.
const hasTranslation = (dictionary, key) =>
    Boolean(key) && Object.prototype.hasOwnProperty.call(dictionary, key);

const resolveStatusKey = (status) => {
    if (status === 401) return 'errors.unauthorized';
    if (status === 403) return 'errors.forbidden';
    if (status === 503) return 'errors.serviceUnavailable';
    if (status >= 500) return 'errors.serverError';
    return null;
};

// Wrapper around native fetch that converts low-level network failures
// (e.g. backend offline / browser "Failed to fetch") into a localized error.
export const apiFetch = async (url, options = {}) => {
    try {
        return await fetch(`${API_BASE_URL}${url}`, options);
    } catch (error) {
        if (error?.name === 'AbortError') {
            throw error;
        }
        const dictionary = getActiveDictionary();
        const networkError = new Error(dictionary['errors.network'] || 'Network error');
        networkError.isNetworkError = true;
        networkError.cause = error;
        throw networkError;
    }
};

export const throwApiError = async (response, fallbackKey) => {
    const payload = await response.json().catch(() => null);
    const dictionary = getActiveDictionary();
    const detail = payload?.detail;

    // SQL endpoints return structured error codes as `detail: { code }`;
    // all other backend endpoints return `detail` as a string (including 422 via main.py).
    const code = detail && typeof detail === 'object' ? detail.code : null;
    const detailText = typeof detail === 'string' ? detail.trim() : '';

    // Lookup priority in ru.js / en.js:
    // 1) structured code via `errors.<code>` (e.g. `errors.sql_permission_denied`),
    // 2) exact backend `detail` string used directly as a gettext-style translation key,
    // 3) generic HTTP status translation (401/403/503/5xx),
    // 4) caller-provided contextual fallback key for this operation.
    const codeKey = code ? `errors.${code}` : null;
    const statusKey = resolveStatusKey(response.status);
    const messageKey = (hasTranslation(dictionary, codeKey) ? codeKey : null)
        || (hasTranslation(dictionary, detailText) ? detailText : null)
        || (hasTranslation(dictionary, statusKey) ? statusKey : null)
        || fallbackKey
        || 'errors.serverError';

    const apiError = new Error(
        hasTranslation(dictionary, messageKey) ? dictionary[messageKey] : messageKey
    );
    apiError.status = response.status;
    if (code) {
        apiError.code = code;
    }
    if (detailText) {
        apiError.detail = detailText;
    }
    throw apiError;
};

export const authFetch = async (url, options = {}) => {
    const token = getAuthToken();

    const headers = {
        ...(options.headers || {}),
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await apiFetch(url, {
        ...options,
        headers,
    });

    // Clear local auth and drafts when the session has expired.
    if (response.status === 401) {
        logoutAndClearLocalData();

        if (window.location.pathname !== '/auth') {
            window.location.href = '/auth';
        }
    }

    return response;
};
