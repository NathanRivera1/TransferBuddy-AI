import type { Semester, StudentProfile } from '../../types';
import { supabase } from './supabaseClient';
import { useAuth } from './AuthProvider';

// Convenience hook for read/write of the current user's profile + roadmap rows
// in Supabase. Row-level security on the `profiles` and `roadmaps` tables ensures
// users can only access their own row (see supabase-schema.sql).

export function useUserData() {
  const { user } = useAuth();

  return {
    isSignedIn: Boolean(user),

    async loadProfile(): Promise<StudentProfile | null> {
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('data')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) {
        console.warn('loadProfile failed', error);
        return null;
      }
      return (data?.data as StudentProfile) ?? null;
    },

    async saveProfile(profile: StudentProfile): Promise<{ ok: boolean }> {
      if (!user) return { ok: false };
      const { error } = await supabase
        .from('profiles')
        .upsert({ user_id: user.id, data: profile, updated_at: new Date().toISOString() });
      if (error) console.error('saveProfile failed', error);
      return { ok: !error };
    },

    async loadRoadmap(): Promise<Semester[] | null> {
      if (!user) return null;
      const { data, error } = await supabase
        .from('roadmaps')
        .select('semesters')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) {
        console.warn('loadRoadmap failed', error);
        return null;
      }
      return (data?.semesters as Semester[]) ?? null;
    },

    async saveRoadmap(semesters: Semester[]): Promise<{ ok: boolean }> {
      if (!user) return { ok: false };
      const { error } = await supabase
        .from('roadmaps')
        .upsert({ user_id: user.id, semesters, updated_at: new Date().toISOString() });
      if (error) console.error('saveRoadmap failed', error);
      return { ok: !error };
    },
  };
}
