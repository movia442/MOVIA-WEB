/**
 * Inicio de sesión con Google para la web.
 * Usa Google Identity Services (OAuth 2.0).
 *
 * Configuración en Google Cloud Console:
 * 1. Crea un proyecto o usa el existente
 * 2. APIs y servicios > Credenciales > Crear credenciales > ID de cliente OAuth
 * 3. Tipo: Aplicación web
 * 4. Orígenes autorizados: http://localhost:5173, https://tudominio.com
 * 5. URIs de redirección: http://localhost:5173, https://tudominio.com
 * 6. Copia el Client ID y ponlo en .env como VITE_GOOGLE_CLIENT_ID
 */

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export function hasGoogleClientId() {
  return !!GOOGLE_CLIENT_ID;
}

export function initGoogleSignIn(callback) {
  if (!GOOGLE_CLIENT_ID) {
    callback(null, 'Configura VITE_GOOGLE_CLIENT_ID en .env');
    return;
  }

  if (typeof window === 'undefined' || !window.google) {
    callback(null, 'Google Sign-In no está cargado. Recarga la página.');
    return;
  }

  const client = window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: 'openid email profile',
    callback: async (response) => {
      if (response.error) {
        callback(null, response.error);
        return;
      }
      try {
        const res = await fetch(
          'https://www.googleapis.com/oauth2/v2/userinfo',
          {
            headers: { Authorization: `Bearer ${response.access_token}` },
          }
        );
        if (!res.ok) throw new Error('Error al obtener datos del usuario');
        const data = await res.json();
        callback(
          {
            email: data.email || '',
            name: data.name || '',
            picture: data.picture || '',
          },
          null
        );
      } catch (err) {
        callback(null, err.message || 'Error al iniciar sesión');
      }
    },
  });

  client.requestAccessToken();
}
