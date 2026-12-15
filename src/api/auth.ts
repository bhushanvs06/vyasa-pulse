import { apiRequest, setClientAccessToken, telemetryStore } from './client';
import { KEYCLOAK_CLIENT_ID, TENANT_ID, getServiceBases } from './config';
import { notifyServerWaking } from '../components/ServerWakeOverlay';
import type { UserProfile } from '../types/dhi';

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  loginMethod: 'password' | 'jwt' | 'pkce';
}

export interface JwtClaims {
  sub?: string;
  exp?: number;
  iat?: number;
  email?: string;
  name?: string;
  preferred_username?: string;
  azp?: string;
  [key: string]: unknown;
}

const SESSION_KEY = 'vyasapulse_auth_session_v1';
const USER_KEY = 'vyasapulse_user_profile_v1';
const PKCE_VERIFIER_KEY = 'vyasapulse_pkce_verifier';

export function decodeJwtPayload(token: string): JwtClaims | null {
  try {
    const clean = token.replace(/^Bearer\s+/i, '').trim();
    const parts = clean.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json) as JwtClaims;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession | null) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(USER_KEY);
    setClientAccessToken(null);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  setClientAccessToken(session.accessToken);
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AuthSession;
    if (session.accessToken) {
      // Migrate older sessionStorage entries to localStorage for persistence across tab closes
      localStorage.setItem(SESSION_KEY, raw);
      setClientAccessToken(session.accessToken);
      return session;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedUser(user: UserProfile | null) {
  if (!user) {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    return;
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function loadCachedUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    localStorage.setItem(USER_KEY, raw);
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  error?: string;
  error_description?: string;
}

async function postTokenForm(params: URLSearchParams): Promise<TokenResponse> {
  const { oidcBase } = getServiceBases();
  const url = `${oidcBase}/token`;
  const startedAt = performance.now();

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
  } catch (err) {
    notifyServerWaking();
    throw err;
  }

  if ([502, 503, 504].includes(res.status)) {
    notifyServerWaking();
  }

  const durationMs = Math.round(performance.now() - startedAt);
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    telemetryStore.record({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      method: 'POST',
      service: 'OIDC',
      path: '/token',
      fullUrl: url,
      status: res.status,
      durationMs,
      ok: false,
      errorMessage: 'Proxy route /proxy-auth returned HTML instead of JSON',
    });
    throw new Error(
      'Server proxy (/proxy-auth) is not active on this host. On Render, deploy as a Node Web Service (Start Command: npm start) or add the /proxy-* Rewrite rules.'
    );
  }

  const data = (await res.json().catch(() => ({}))) as TokenResponse;

  telemetryStore.record({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
    method: 'POST',
    service: 'OIDC',
    path: '/token',
    fullUrl: url,
    status: res.status,
    durationMs,
    ok: res.ok,
    errorMessage: !res.ok ? data.error_description || data.error || `HTTP ${res.status}` : undefined,
  });

  if (!res.ok || !data.access_token) {
    const code = data.error || '';
    if (code === 'unauthorized_client') {
      throw new Error(
        'Direct password login is disabled on this client. Please use University SSO or paste your session token.'
      );
    }
    if (res.status === 200 && !data.access_token) {
      throw new Error(
        'Login proxy is inactive (received empty HTTP 200 from Static Site). On Render, create a Node Web Service with Build Command "npm install && npm run build" and Start Command "npm start".'
      );
    }
    throw new Error(data.error_description || data.error || `Authentication failed (HTTP ${res.status})`);
  }

  return data;
}

export async function loginWithPassword(username: string, password: string): Promise<{
  session: AuthSession;
  user: UserProfile;
}> {
  const params = new URLSearchParams({
    grant_type: 'password',
    client_id: KEYCLOAK_CLIENT_ID,
    username: username.trim(),
    password,
    scope: 'openid offline_access',
  });

  let tokenData: TokenResponse;
  try {
    tokenData = await postTokenForm(params);
  } catch {
    // Fallback without offline_access scope if realm rejects offline_access
    const fallbackParams = new URLSearchParams({
      grant_type: 'password',
      client_id: KEYCLOAK_CLIENT_ID,
      username: username.trim(),
      password,
      scope: 'openid',
    });
    tokenData = await postTokenForm(fallbackParams);
  }

  const claims = decodeJwtPayload(tokenData.access_token);
  const session: AuthSession = {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token,
    expiresAt: claims?.exp ? claims.exp * 1000 : Date.now() + (tokenData.expires_in ?? 300) * 1000,
    loginMethod: 'password',
  };

  saveAuthSession(session);

  try {
    const user = await hydrateUserProfile();
    return { session, user };
  } catch (err) {
    saveAuthSession(null);
    throw err;
  }
}

export async function loginWithJwt(rawToken: string, rawRefreshToken?: string): Promise<{
  session: AuthSession;
  user: UserProfile;
}> {
  const accessToken = rawToken.replace(/^Bearer\s+/i, '').trim();
  const claims = decodeJwtPayload(accessToken);
  if (!claims) {
    throw new Error('Invalid token format. Please paste a valid session token.');
  }
  if (claims.exp && claims.exp * 1000 < Date.now()) {
    throw new Error('This token has expired. Please sign in with your email & password to stay logged in.');
  }

  const session: AuthSession = {
    accessToken,
    refreshToken: rawRefreshToken?.trim() || undefined,
    expiresAt: claims.exp ? claims.exp * 1000 : undefined,
    loginMethod: 'jwt',
  };

  saveAuthSession(session);
  try {
    const user = await hydrateUserProfile();
    return { session, user };
  } catch (err) {
    saveAuthSession(null);
    throw err;
  }
}

export async function refreshAccessToken(refreshToken: string): Promise<AuthSession | null> {
  try {
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: KEYCLOAK_CLIENT_ID,
      refresh_token: refreshToken,
    });
    const tokenData = await postTokenForm(params);
    const claims = decodeJwtPayload(tokenData.access_token);
    const session: AuthSession = {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || refreshToken,
      expiresAt: claims?.exp ? claims.exp * 1000 : Date.now() + (tokenData.expires_in ?? 300) * 1000,
      loginMethod: 'password',
    };
    saveAuthSession(session);
    return session;
  } catch {
    return null;
  }
}

export async function hydrateUserProfile(): Promise<UserProfile> {
  const user = await apiRequest<UserProfile>(`/login/kcuser?college=${TENANT_ID}`);
  saveCachedUser(user);
  return user;
}

export async function startPkceLogin(): Promise<void> {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  const verifier = base64UrlEncode(array);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64UrlEncode(new Uint8Array(digest));
  const state = crypto.randomUUID();
  const nonce = crypto.randomUUID();

  sessionStorage.setItem(PKCE_VERIFIER_KEY, JSON.stringify({ verifier, state }));

  const redirectUri = `${window.location.origin}/login`;
  const authUrl = new URL(
    `https://auth.dhi-edu.com/auth/realms/svyasauniversity/protocol/openid-connect/auth`
  );
  authUrl.searchParams.set('client_id', KEYCLOAK_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('response_mode', 'fragment');
  authUrl.searchParams.set('scope', 'openid');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('nonce', nonce);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');

  window.location.assign(authUrl.toString());
}

export async function completePkceCallback(code: string, state: string): Promise<{
  session: AuthSession;
  user: UserProfile;
}> {
  const storedRaw = sessionStorage.getItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);
  if (!storedRaw) {
    throw new Error('Missing login session state. Please initiate login again.');
  }
  const stored = JSON.parse(storedRaw) as { verifier: string; state: string };
  if (stored.state !== state) {
    throw new Error('Login state mismatch.');
  }

  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: KEYCLOAK_CLIENT_ID,
    code,
    redirect_uri: `${window.location.origin}/login`,
    code_verifier: stored.verifier,
  });

  const tokenData = await postTokenForm(params);
  const claims = decodeJwtPayload(tokenData.access_token);
  const session: AuthSession = {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token,
    expiresAt: claims?.exp ? claims.exp * 1000 : Date.now() + (tokenData.expires_in ?? 300) * 1000,
    loginMethod: 'pkce',
  };
  saveAuthSession(session);
  const user = await hydrateUserProfile();
  return { session, user };
}

function base64UrlEncode(bytes: Uint8Array): string {
  let str = '';
  bytes.forEach((b) => {
    str += String.fromCharCode(b);
  });
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
