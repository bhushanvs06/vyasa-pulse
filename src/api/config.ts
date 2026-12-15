export type ConnectionMode = 'proxy' | 'direct';

const CONNECTION_MODE_KEY = 'vyasapulse_connection_mode';

export const TENANT_ID = import.meta.env.VITE_TENANT_ID || 'svyasa_svyasa';
export const ACADEMIC_TYPE = import.meta.env.VITE_ACADEMIC_TYPE || 'COLLEGE';
export const KEYCLOAK_REALM = import.meta.env.VITE_KEYCLOAK_REALM || 'svyasauniversity';
export const KEYCLOAK_CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'svyasa_svyasa';

const DIRECT_AUTH_BASE = (import.meta.env.VITE_AUTH_BASE_URL || 'https://auth.dhi-edu.com').replace(
  /\/$/,
  ''
);
const DIRECT_DHI_API = (
  import.meta.env.VITE_DHI_API_URL || 'https://svyasauniversity.dhi-edu.com/dhiapiserver/api'
).replace(/\/$/, '');
const DIRECT_MCQ_API = (
  import.meta.env.VITE_MCQ_API_URL || 'https://mcq.dhi-edu.com/mcqapiserver/api'
).replace(/\/$/, '');

export function getConnectionMode(): ConnectionMode {
  const stored = localStorage.getItem(CONNECTION_MODE_KEY);
  if (stored === 'direct' || stored === 'proxy') return stored;
  const envMode = import.meta.env.VITE_CONNECTION_MODE;
  if (envMode === 'direct' || envMode === 'proxy') return envMode;
  return 'proxy';
}

export function setConnectionMode(mode: ConnectionMode): void {
  localStorage.setItem(CONNECTION_MODE_KEY, mode);
}

export function getServiceBases(mode: ConnectionMode = getConnectionMode()) {
  if (mode === 'proxy') {
    return {
      dhiApi: '/proxy-dhi/dhiapiserver/api',
      mcqApi: '/proxy-mcq/mcqapiserver/api',
      oidcBase: `/proxy-auth/auth/realms/${KEYCLOAK_REALM}/protocol/openid-connect`,
      oidcWellKnown: `/proxy-auth/auth/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration`,
    };
  }
  return {
    dhiApi: DIRECT_DHI_API,
    mcqApi: DIRECT_MCQ_API,
    oidcBase: `${DIRECT_AUTH_BASE}/auth/realms/${KEYCLOAK_REALM}/protocol/openid-connect`,
    oidcWellKnown: `${DIRECT_AUTH_BASE}/auth/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration`,
  };
}
