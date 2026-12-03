import { desc, eq } from 'drizzle-orm';
import {
  db,
  users,
  transactions,
  blacklistEntries,
  analystReviews,
  securityPolicies,
} from './index.ts';

export function isSqlConfigured(): boolean {
  return Boolean(process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME);
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const now = new Date();
    const [row] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || null,
          updatedAt: now,
        },
      })
      .returning();
    return row;
  } catch (err) {
    throw new Error('Failed to sync authenticated analyst profile.', { cause: err });
  }
}

export interface PersistTransactionInput {
  txnId: string;
  userUid?: string | null;
  actorUserId: string;
  userHash: string;
  amount: number;
  recipientVpa: string;
  recipientVpaMasked: string;
  merchantCategory: string;
  channel: string;
  status: string;
  riskTier: string;
  compositeScore: number;
  mlScore: number;
  challengeRequired: boolean;
  sessionId?: string | null;
  explanation: string;
  triggeredRules: string[];
  features?: Record<string, unknown> | null;
  latencyMs: number;
}

export async function persistTransaction(input: PersistTransactionInput) {
  try {
    const [row] = await db
      .insert(transactions)
      .values({
        txnId: input.txnId,
        userUid: input.userUid ?? null,
        actorUserId: input.actorUserId,
        userHash: input.userHash,
        amount: input.amount,
        recipientVpa: input.recipientVpa,
        recipientVpaMasked: input.recipientVpaMasked,
        merchantCategory: input.merchantCategory,
        channel: input.channel,
        status: input.status,
        riskTier: input.riskTier,
        compositeScore: input.compositeScore,
        mlScore: input.mlScore,
        challengeRequired: input.challengeRequired,
        sessionId: input.sessionId ?? null,
        explanation: input.explanation,
        triggeredRulesJson: JSON.stringify(input.triggeredRules || []),
        featuresJson: input.features ? JSON.stringify(input.features) : null,
        latencyMs: input.latencyMs,
      })
      .onConflictDoUpdate({
        target: transactions.txnId,
        set: {
          status: input.status,
          riskTier: input.riskTier,
          compositeScore: input.compositeScore,
          explanation: input.explanation,
        },
      })
      .returning();
    return row;
  } catch (err) {
    throw new Error('Failed to store evaluated transaction record.', { cause: err });
  }
}

export async function listSqlTransactions(limit = 50, userUid?: string | null) {
  try {
    const safeLimit = Math.max(1, Math.min(200, limit));
    const query = userUid
      ? db
          .select()
          .from(transactions)
          .where(eq(transactions.userUid, userUid))
          .orderBy(desc(transactions.createdAt))
          .limit(safeLimit)
      : db
          .select()
          .from(transactions)
          .orderBy(desc(transactions.createdAt))
          .limit(safeLimit);

    const rows = await query;
    return rows.map((r) => ({
      txn_id: r.txnId,
      user_uid: r.userUid,
      actor_user_id: r.actorUserId,
      user_hash: r.userHash,
      amount: r.amount,
      recipient_vpa_masked: r.recipientVpaMasked,
      merchant_category: r.merchantCategory,
      channel: r.channel,
      status: r.status,
      risk_tier: r.riskTier,
      composite_score: r.compositeScore,
      ml_score: r.mlScore,
      challenge_required: r.challengeRequired,
      session_id: r.sessionId,
      explanation: r.explanation,
      triggered_rules: safeJsonParse(r.triggeredRulesJson, []),
      latency_ms: r.latencyMs,
      timestamp: r.createdAt.toISOString(),
    }));
  } catch (err) {
    throw new Error('Failed to load persisted transaction records.', { cause: err });
  }
}

export async function persistAnalystReview(input: {
  txnId: string;
  reviewerUid?: string | null;
  decision: string;
  analystNote: string;
  blacklistedVpa?: string | null;
  newStatus: string;
}) {
  try {
    await db
      .update(transactions)
      .set({ status: input.newStatus })
      .where(eq(transactions.txnId, input.txnId));

    const [review] = await db
      .insert(analystReviews)
      .values({
        txnId: input.txnId,
        reviewerUid: input.reviewerUid ?? null,
        decision: input.decision,
        analystNote: input.analystNote || '',
        blacklistedVpa: input.blacklistedVpa ?? null,
      })
      .returning();

    return review;
  } catch (err) {
    throw new Error('Failed to save analyst review decision.', { cause: err });
  }
}

export async function listSqlReviews(limit = 30) {
  try {
    const safeLimit = Math.max(1, Math.min(100, limit));
    return await db
      .select()
      .from(analystReviews)
      .orderBy(desc(analystReviews.createdAt))
      .limit(safeLimit);
  } catch (err) {
    throw new Error('Failed to load analyst review records.', { cause: err });
  }
}

export async function upsertSqlBlacklist(vpa: string, reason: string, addedByUid?: string | null) {
  try {
    const [row] = await db
      .insert(blacklistEntries)
      .values({
        vpa,
        reason,
        addedByUid: addedByUid ?? null,
      })
      .onConflictDoUpdate({
        target: blacklistEntries.vpa,
        set: { reason, addedByUid: addedByUid ?? null },
      })
      .returning();
    return row;
  } catch (err) {
    throw new Error('Failed to persist blacklisted VPA entry.', { cause: err });
  }
}

export async function deleteSqlBlacklist(vpa: string) {
  try {
    await db.delete(blacklistEntries).where(eq(blacklistEntries.vpa, vpa));
  } catch (err) {
    throw new Error('Failed to remove blacklisted VPA entry.', { cause: err });
  }
}

export async function listSqlBlacklist() {
  try {
    return await db
      .select()
      .from(blacklistEntries)
      .orderBy(desc(blacklistEntries.createdAt));
  } catch (err) {
    throw new Error('Failed to load blacklisted VPA entries.', { cause: err });
  }
}

export async function upsertSqlPolicy(thresholdLow: number, thresholdHigh: number, updatedByUid?: string | null) {
  try {
    const now = new Date();
    const [row] = await db
      .insert(securityPolicies)
      .values({
        id: 1,
        thresholdLow,
        thresholdHigh,
        updatedByUid: updatedByUid ?? null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: securityPolicies.id,
        set: {
          thresholdLow,
          thresholdHigh,
          updatedByUid: updatedByUid ?? null,
          updatedAt: now,
        },
      })
      .returning();
    return row;
  } catch (err) {
    throw new Error('Failed to update security threshold policy.', { cause: err });
  }
}

export async function getSqlPolicy() {
  try {
    const rows = await db
      .select()
      .from(securityPolicies)
      .where(eq(securityPolicies.id, 1))
      .limit(1);
    return rows[0] || null;
  } catch (err) {
    throw new Error('Failed to read security threshold policy.', { cause: err });
  }
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
