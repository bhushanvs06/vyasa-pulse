import { ACADEMIC_TYPE, TENANT_ID, getServiceBases } from './config';
import { notifyServerWaking } from '../components/ServerWakeOverlay';
import type { ApiTelemetryEntry } from '../types/dhi';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

type TelemetryListener = (entries: ApiTelemetryEntry[]) => void;

class ApiTelemetryStore {
  private entries: ApiTelemetryEntry[] = [];
  private listeners = new Set<TelemetryListener>();

  record(entry: ApiTelemetryEntry) {
    this.entries = [entry, ...this.entries].slice(0, 250);
    this.listeners.forEach((fn) => fn(this.entries));
  }

  getAll() {
    return this.entries;
  }

  clear() {
    this.entries = [];
    this.listeners.forEach((fn) => fn(this.entries));
  }

  subscribe(listener: TelemetryListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const telemetryStore = new ApiTelemetryStore();

let accessTokenRef: string | null = null;
let refreshHandler: (() => Promise<string | null>) | null = null;

export function setClientAccessToken(token: string | null) {
  accessTokenRef = token;
}

export function getClientAccessToken() {
  return accessTokenRef;
}

export function registerTokenRefreshHandler(fn: (() => Promise<string | null>) | null) {
  refreshHandler = fn;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  service?: 'DHI' | 'MCQ' | 'OIDC';
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', service = 'DHI', body, headers = {}, skipAuth = false, signal } = options;
  const bases = getServiceBases();
  const baseUrl = service === 'MCQ' ? bases.mcqApi : service === 'OIDC' ? bases.oidcBase : bases.dhiApi;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = `${baseUrl}${normalizedPath}`;

  const execute = async (tokenOverride?: string | null): Promise<Response> => {
    const token = tokenOverride ?? accessTokenRef;
    const reqHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'tenant-id': TENANT_ID,
      'academic-type': ACADEMIC_TYPE,
      ...headers,
    };
    if (!skipAuth && token) {
      reqHeaders['Authorization'] = `Bearer ${token}`;
    }

    return fetch(fullUrl, {
      method,
      headers: reqHeaders,
      credentials: 'include',
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
      signal,
    });
  };

  const startedAt = performance.now();
  let response: Response;
  try {
    response = await execute();
  } catch (err) {
    notifyServerWaking();
    throw err;
  }

  if ([502, 503, 504].includes(response.status)) {
    notifyServerWaking();
  }

  // Attempt one silent refresh if 401 Unauthorized
  if (response.status === 401 && !skipAuth && refreshHandler) {
    const newToken = await refreshHandler();
    if (newToken) {
      response = await execute(newToken);
    }
  }

  const durationMs = Math.round(performance.now() - startedAt);
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html') && normalizedPath.startsWith('/')) {
    const msg =
      'API proxy (/proxy-dhi) returned HTML instead of JSON. Deploy on Render as a Node Web Service (Start Command: npm start) so server.mjs handles /proxy-* routes.';
    telemetryStore.record({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      method,
      service,
      path: normalizedPath,
      fullUrl,
      status: response.status,
      durationMs,
      ok: false,
      errorMessage: msg,
    });
    throw new ApiError(502, msg);
  }

  let parsed: unknown = null;

  try {
    if (contentType.includes('application/json')) {
      parsed = await response.json();
    } else {
      const text = await response.text();
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = text;
      }
    }
  } catch {
    parsed = null;
  }

  const errorMessage = !response.ok
    ? extractErrorMessage(parsed, response.status, response.statusText)
    : undefined;

  telemetryStore.record({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
    method,
    service,
    path: normalizedPath,
    fullUrl,
    status: response.status,
    durationMs,
    ok: response.ok,
    errorMessage,
  });

  if (!response.ok) {
    throw new ApiError(response.status, errorMessage || `HTTP ${response.status}`, parsed);
  }

  return parsed as T;
}

function extractErrorMessage(payload: unknown, status: number, statusText: string): string {
  if (typeof payload === 'string' && payload.trim()) return payload.slice(0, 220);
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const msg = obj.message || obj.error_description || obj.error || obj.detail || obj.title;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return statusText ? `HTTP ${status} ${statusText}` : `HTTP ${status}`;
}
