import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser, isSqlConfigured } from '../db/repository.ts';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
  picture?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  rawBody?: Buffer;
  auth?: Record<string, unknown>;
}

async function resolveBearerUser(req: AuthenticatedRequest): Promise<AuthenticatedUser | null> {
  const header = req.header('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  if (!token) {
    return null;
  }

  const decoded = await adminAuth.verifyIdToken(token);
  const user: AuthenticatedUser = {
    uid: decoded.uid,
    email: decoded.email || `${decoded.uid}@users.fraudshield.local`,
    name: (decoded.name as string) || decoded.email?.split('@')[0] || 'SOC Analyst',
    picture: decoded.picture,
  };

  if (isSqlConfigured()) {
    await getOrCreateUser(user.uid, user.email, user.name);
  }

  return user;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await resolveBearerUser(req);
    if (!user) {
      return res.status(401).json({
        detail: 'Authentication required. Sign in with Google to access persistent SOC records.',
      });
    }
    req.user = user;
    return next();
  } catch (err) {
    console.warn('Bearer token verification failed:', err instanceof Error ? err.message : err);
    return res.status(401).json({
      detail: 'Invalid or expired authentication token. Please sign in again.',
    });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const user = await resolveBearerUser(req);
    if (user) {
      req.user = user;
    }
  } catch (err) {
    console.warn('Optional auth token ignored:', err instanceof Error ? err.message : err);
  }
  return next();
}
