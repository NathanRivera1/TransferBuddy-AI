import { useAuth0 } from '@auth0/auth0-react';
import { LogIn, LogOut, User as UserIcon, Loader2 } from 'lucide-react';

interface AuthButtonProps {
  variant?: 'desktop' | 'mobile';
}

export function AuthButton({ variant = 'desktop' }: AuthButtonProps) {
  const { isAuthenticated, isLoading, loginWithRedirect, logout, user } = useAuth0();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading…</span>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className={`flex items-center gap-3 ${variant === 'mobile' ? 'flex-col items-stretch' : ''}`}>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          {user?.picture ? (
            <img src={user.picture} alt={user.name ?? 'profile'} className="w-7 h-7 rounded-full" />
          ) : (
            <UserIcon className="w-5 h-5 text-gray-500" />
          )}
          <span className="truncate max-w-[10rem]">{user?.name ?? user?.email ?? 'Signed in'}</span>
        </div>
        <button
          onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
          className="flex items-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => loginWithRedirect()}
      className="flex items-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
    >
      <LogIn className="w-4 h-4" />
      Log in
    </button>
  );
}
