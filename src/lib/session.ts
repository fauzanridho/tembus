import { headers } from 'next/headers';
import { auth } from './auth';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  activeTargetId: string | null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const reqHeaders = await headers();
    const session = await auth.api.getSession({ headers: reqHeaders });
    if (!session?.user) return null;

    const u = session.user as {
      id: string;
      name: string;
      email: string;
      role?: string | null;
      activeTargetId?: string | null;
    };

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role === 'admin' ? 'admin' : 'user',
      activeTargetId: u.activeTargetId ?? null,
    };
  } catch {
    return null;
  }
}
