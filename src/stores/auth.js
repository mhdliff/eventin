import { reactive } from 'vue';
import { supabase } from '../lib/supabase';

export const authState = reactive({
  session: null,
  token: null,
  user: null,
  initialized: false,
});

let initPromise = null;
let authListenerBound = false;

function buildFallbackUser(authUser) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    name:
      authUser.user_metadata?.name ||
      authUser.email?.split('@')[0] ||
      'User',
    email: authUser.email || '',
    role: authUser.user_metadata?.role || 'participant',
  };
}

async function fetchUserProfile(authUser) {
  if (!authUser) return null;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, role')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error || !data) {
      return buildFallbackUser(authUser);
    }

    return data;
  } catch {
    return buildFallbackUser(authUser);
  }
}

export async function syncSession(session) {
  if (session?.user) {
    authState.session = session;
    authState.token = session.access_token;
    authState.user = await fetchUserProfile(session.user);
  } else {
    authState.session = null;
    authState.token = null;
    authState.user = null;
  }
  authState.initialized = true;
}

export async function initAuth() {
  if (authState.initialized) return authState;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      await syncSession(data?.session || null);

      if (!authListenerBound) {
        authListenerBound = true;
        supabase.auth.onAuthStateChange((_event, session) => {
          // Defer async profile fetch outside the auth state callback to avoid lock contention
          setTimeout(() => {
            syncSession(session);
          }, 0);
        });
      }
    } finally {
      authState.initialized = true;
      initPromise = null;
    }
    return authState;
  })();

  return initPromise;
}

export async function logout() {
  try {
    await supabase.auth.signOut();
  } catch (_) {
    // Ignore sign-out errors if session is already expired
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    authState.session = null;
    authState.token = null;
    authState.user = null;
  }
}
