import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isLiveMode, supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);
const demoUser = { id: 'demo-caregiver', email: 'demo@carmela.example', name: 'Maria', role: 'caregiver', isDemo: true };
const demoProUser = { id: 'demo-professional', email: 'medico@carmela.example', name: 'Dott. Marco D.', role: 'professional', isDemo: true };

// Public registration supports caregiver and patient accounts.
// A professional/admin role is set by trusted backend/admin operations, never by client form data.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isLiveMode);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) return null;
    const { data } = await supabase.from('profiles').select('full_name,role').eq('id', authUser.id).maybeSingle();
    return {
      id: authUser.id,
      email: authUser.email,
      name: data?.full_name || authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Caregiver',
      phone: authUser.user_metadata?.phone || '',
      role: data?.role || 'caregiver',
      isDemo: false,
    };
  }, []);

  useEffect(() => {
    if (!isLiveMode) return;
    let mounted = true;
    supabase.auth.getUser().then(async ({ data }) => {
      const profile = await loadProfile(data?.user);
      if (mounted) { setUser(profile); setLoading(false); }
    }).catch(() => { if (mounted) setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Avoid awaiting Supabase queries inside onAuthStateChange's callback.
      queueMicrotask(() => loadProfile(session?.user).then((profile) => {
        if (mounted) setUser(profile);
      }).catch(() => {}));
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, [loadProfile]);

  async function signIn(email, password) {
    setError('');
    if (!isLiveMode) throw new Error('Configura Supabase oppure usa la modalità demo.');
    const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) { setError(loginError.message); throw loginError; }
    setUser(await loadProfile(data.user));
  }

  async function signUp({ name, email, password, accountType, phone = '', privacyAcceptedAt = null, contactConsent = false }) {
    setError('');
    if (!isLiveMode) throw new Error('Configura Supabase oppure usa la modalità demo.');
    const cleanPhone = String(phone || '').trim().slice(0, 40);
    const { data, error: signupError } = await supabase.auth.signUp({
      email, password,
      options: {
        data: {
          full_name: name,
          account_type: accountType,
          ...(cleanPhone ? { phone: cleanPhone } : {}),
          ...(privacyAcceptedAt ? { privacy_accepted_at: privacyAcceptedAt } : {}),
          contact_consent: Boolean(contactConsent),
        },
      },
    });
    if (signupError) { setError(signupError.message); throw signupError; }
    if (data.session && data.user) setUser(await loadProfile(data.user));
    return { confirmationRequired: !data.session };
  }

  function demoSignIn(role = 'caregiver') {
    if (isLiveMode) throw new Error('Demo disattivata quando Supabase è configurato.');
    setUser(role === 'professional' ? demoProUser : demoUser);
  }

  async function signOut() {
    if (isLiveMode) await supabase.auth.signOut();
    setUser(null);
    setError('');
  }

  async function deleteAccount() {
    if (!user) return;
    if (isLiveMode) {
      const { error: rpcError } = await supabase.rpc('delete_my_account');
      if (rpcError) throw rpcError;
      await supabase.auth.signOut();
    }
    setUser(null);
    setError('');
  }

  const value = useMemo(() => ({ user, loading, error, isLiveMode, signIn, signUp, signOut, deleteAccount, demoSignIn }), [user, loading, error]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
