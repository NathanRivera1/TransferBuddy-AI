import { ReactNode } from 'react';
import { Auth0Provider } from '@auth0/auth0-react';
import { AlertTriangle } from 'lucide-react';

interface AuthProviderProps {
  children: ReactNode;
}

const PLACEHOLDER_CLIENT_ID = 'your-spa-client-id';

export function AuthProvider({ children }: AuthProviderProps) {
  const domain = import.meta.env.VITE_AUTH0_DOMAIN;
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

  const missingConfig = !domain || !clientId || clientId === PLACEHOLDER_CLIENT_ID;

  if (missingConfig) {
    // Render a non-blocking banner and skip Auth0 init so the rest of the app
    // remains usable (calls to useAuth0 will throw without a provider, which is
    // why we still mount Auth0Provider with stub values).
    return (
      <>
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-3 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
          <div>
            <strong>Auth0 not configured.</strong>{' '}
            Set <code className="bg-amber-100 px-1 rounded">VITE_AUTH0_CLIENT_ID</code> in{' '}
            <code className="bg-amber-100 px-1 rounded">.env</code> and add{' '}
            <code className="bg-amber-100 px-1 rounded">http://localhost:3000</code> to your
            Auth0 SPA app's Allowed Callback URLs, Allowed Logout URLs, and Allowed Web Origins.
            Restart the dev server afterwards.
          </div>
        </div>
        <Auth0Provider
          domain={domain || 'placeholder.auth0.com'}
          clientId={clientId || 'placeholder'}
          authorizationParams={{ redirect_uri: window.location.origin, audience }}
        >
          {children}
        </Auth0Provider>
      </>
    );
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience,
      }}
      cacheLocation="localstorage"
    >
      {children}
    </Auth0Provider>
  );
}
