import { useAuth } from '../context/AuthContext';

/**
 * Exposes root-level Google Sign-In state and trigger from AuthContext
 * so OAuth redirects never unmount the active listener.
 */
export function useGoogleAuth() {
  const { signInWithGoogle, googleLoading } = useAuth();
  return {
    signInWithGoogle,
    googleLoading,
  };
}
