export type ConnectionMode = 'proxy' | 'direct';

const CONNECTION_MODE_KEY = 'vyasapulse_connection_mode';

export const TENANT_ID = 'svyasa_svyasa';
export const ACADEMIC_TYPE = 'COLLEGE';
export const KEYCLOAK_REALM = 'svyasauniversity';
export const KEYCLOAK_CLIENT_ID = 'svyasa_svyasa';

export function getConnectionMode(): ConnectionMode {
  const stored = localStorage.getItem(CONNECTION_MODE_KEY);
  if (stored === 'direct' || stored === 'proxy') return stored;
  return import.meta.env.DEV ? 'proxy' : 'direct';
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
    dhiApi: 'https://svyasauniversity.dhi-edu.com/dhiapiserver/api',
    mcqApi: 'https://mcq.dhi-edu.com/mcqapiserver/api',
    oidcBase: `https://auth.dhi-edu.com/auth/realms/${KEYCLOAK_REALM}/protocol/openid-connect`,
    oidcWellKnown: `https://auth.dhi-edu.com/auth/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration`,
  };
}
