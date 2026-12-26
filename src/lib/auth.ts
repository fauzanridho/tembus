import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/db';
import * as schema from '@/db/schema';

function getAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? '';
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'user',
        input: false,
      },
      activeTargetId: {
        type: 'string',
        required: false,
        input: false,
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  trustedOrigins: [
    'http://localhost:3000',
    'https://tembus-three.vercel.app',
    'https://*.vercel.app',
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (incomingUser) => {
          const adminEmails = getAdminEmails();
          const email = incomingUser.email?.toLowerCase() ?? '';
          if (adminEmails.has(email)) {
            return { data: { ...incomingUser, role: 'admin' } };
          }
          const existing = await db
            .select({ id: schema.user.id })
            .from(schema.user)
            .limit(1);
          const role = existing.length === 0 ? 'admin' : 'user';
          return { data: { ...incomingUser, role } };
        },
      },
    },
  },
  plugins: [nextCookies()],
});
