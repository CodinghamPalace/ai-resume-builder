let pendingRequest: Promise<string | undefined> | null = null;

const readMetaToken = (): string | undefined => {
    if (typeof document === 'undefined') return undefined;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
    return meta?.content || undefined;
};

const readCookieToken = (): string | undefined => {
    if (typeof document === 'undefined') return undefined;
    const tokenCookie = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='));
    if (!tokenCookie) return undefined;
    const value = tokenCookie.substring('XSRF-TOKEN='.length);
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
};

const resolveMetaToken = (): string | undefined => readMetaToken();
const hasCookieToken = (): boolean => Boolean(readCookieToken());

const requestFreshToken = async (): Promise<string | undefined> => {
    try {
        await fetch('/sanctum/csrf-cookie', {
            method: 'GET',
            headers: { Accept: 'application/json' },
            credentials: 'include',
        });
    } catch {
        // swallow fetch errors; caller will receive undefined
    }

    return resolveMetaToken();
};

export const getCsrfToken = (): string | undefined => resolveMetaToken();
export const getXsrfCookieToken = (): string | undefined => readCookieToken();

type EnsureOptions = {
    forceRefresh?: boolean;
};

export const ensureCsrfToken = async (options?: EnsureOptions): Promise<string | undefined> => {
    const forceRefresh = Boolean(options?.forceRefresh);

    if (typeof window === 'undefined') {
        return getCsrfToken();
    }

    if (!forceRefresh && hasCookieToken()) {
        return getCsrfToken();
    }

    if (!pendingRequest) {
        pendingRequest = requestFreshToken().finally(() => {
            pendingRequest = null;
        });
    }

    return pendingRequest;
};

export const refreshCsrfToken = async (): Promise<string | undefined> => ensureCsrfToken({ forceRefresh: true });
