import { useState } from 'react';
import { LogIn, LogOut, Loader2 } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { isSupabaseConfigured } from './supabaseClient';
import { SignInModal } from './SignInModal';

interface AuthButtonProps {
  variant?: 'desktop' | 'mobile';
}

export function AuthButton({ variant = 'desktop' }: AuthButtonProps) {
  const { user, loading, signOut } = useAuth();
  const [showSignIn, setShowSignIn] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading…</span>
      </div>
    );
  }

  if (user) {
    const display =
      (user.user_metadata?.full_name as string | undefined) ?? user.email ?? 'Signed in';
    const avatar = user.user_metadata?.avatar_url as string | undefined;
    return (
      <div className={`flex items-center gap-3 ${variant === 'mobile' ? 'flex-col items-stretch' : ''}`}>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          {avatar ? (
            <img src={avatar} alt={display} className="w-7 h-7 rounded-full" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">
              {display.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="truncate max-w-[10rem]">{display}</span>
        </div>
        <button
          onClick={signOut}
          className="flex items-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowSignIn(true)}
        disabled={!isSupabaseConfigured}
        className="flex items-center gap-2 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <LogIn className="w-4 h-4" />
        Sign in
      </button>
      {showSignIn && <SignInModal onClose={() => setShowSignIn(false)} />}
    </>
  );
}
