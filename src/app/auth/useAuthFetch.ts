import { useAuth0 } from '@auth0/auth0-react';
import { useCallback } from 'react';

// Wrapper around fetch that attaches the Auth0 access token when the user is signed in.
// Falls back to an unauthenticated fetch when the user isn't logged in (so public endpoints still work).
export function useAuthFetch() {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  return useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);

      if (isAuthenticated) {
        try {
          const token = await getAccessTokenSilently({
            authorizationParams: {
              audience: import.meta.env.VITE_AUTH0_AUDIENCE,
            },
          });
          headers.set('Authorization', `Bearer ${token}`);
        } catch (err) {
          console.warn('Could not obtain Auth0 access token; sending unauthenticated request', err);
        }
      }

      return fetch(input, { ...init, headers });
    },
    [getAccessTokenSilently, isAuthenticated],
  );
}
