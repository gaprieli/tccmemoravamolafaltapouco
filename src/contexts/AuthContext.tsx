import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { getAccount } from '../services/userService';
import type { AppAccount } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  account: AppAccount | null;
  loading: boolean;
  error: string | null;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAccount = useCallback(async (user: User | null) => {
    if (!user) {
      setAccount(null);
      setError(null);
      return;
    }
    try {
      setError(null);
      const loadedAccount = await getAccount(user.uid);
      if (!loadedAccount) {
        setAccount(null);
        setError('O perfil desta conta não foi encontrado no Firestore.');
        return;
      }
      // Contas novas aguardam confirmação; contas antigas sem esta flag continuam entrando normalmente.
      if (loadedAccount.emailVerificationRequired === true && !user.emailVerified) {
        setAccount(null);
        return;
      }
      setAccount(loadedAccount);
    } catch {
      setError('Não foi possível carregar os dados da conta.');
      setAccount(null);
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, async (user) => {
    setLoading(true);
    setFirebaseUser(user);
    await loadAccount(user);
    setLoading(false);
  }), [loadAccount]);

  const refreshAccount = useCallback(async () => {
    setLoading(true);
    await loadAccount(auth.currentUser);
    setLoading(false);
  }, [loadAccount]);

  const value = useMemo(() => ({ firebaseUser, account, loading, error, refreshAccount }), [
    firebaseUser, account, loading, error, refreshAccount,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return value;
}
