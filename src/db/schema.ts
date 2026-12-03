import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const transactions = pgTable('transactions', {
  txnId: text('txn_id').primaryKey(),
  userUid: text('user_uid').references(() => users.uid, { onDelete: 'set null' }),
  actorUserId: text('actor_user_id').notNull(),
  userHash: text('user_hash').notNull(),
  amount: doublePrecision('amount').notNull(),
  recipientVpa: text('recipient_vpa').notNull(),
  recipientVpaMasked: text('recipient_vpa_masked').notNull(),
  merchantCategory: text('merchant_category').notNull(),
  channel: text('channel').notNull(),
  status: text('status').notNull(),
  riskTier: text('risk_tier').notNull(),
  compositeScore: doublePrecision('composite_score').notNull(),
  mlScore: doublePrecision('ml_score').notNull(),
  challengeRequired: boolean('challenge_required').default(false).notNull(),
  sessionId: text('session_id'),
  explanation: text('explanation').notNull(),
  triggeredRulesJson: text('triggered_rules_json').notNull(),
  featuresJson: text('features_json'),
  latencyMs: doublePrecision('latency_ms').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const blacklistEntries = pgTable('blacklist_entries', {
  vpa: text('vpa').primaryKey(),
  reason: text('reason').notNull(),
  addedByUid: text('added_by_uid').references(() => users.uid, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const analystReviews = pgTable('analyst_reviews', {
  id: serial('id').primaryKey(),
  txnId: text('txn_id')
    .notNull()
    .references(() => transactions.txnId, { onDelete: 'cascade' }),
  reviewerUid: text('reviewer_uid').references(() => users.uid, { onDelete: 'set null' }),
  decision: text('decision').notNull(),
  analystNote: text('analyst_note').notNull().default(''),
  blacklistedVpa: text('blacklisted_vpa'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const securityPolicies = pgTable('security_policies', {
  id: integer('id').primaryKey(),
  thresholdLow: doublePrecision('threshold_low').notNull(),
  thresholdHigh: doublePrecision('threshold_high').notNull(),
  updatedByUid: text('updated_by_uid').references(() => users.uid, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  transactions: many(transactions),
  reviews: many(analystReviews),
  blacklistEntries: many(blacklistEntries),
}));

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  owner: one(users, {
    fields: [transactions.userUid],
    references: [users.uid],
  }),
  reviews: many(analystReviews),
}));

export const analystReviewsRelations = relations(analystReviews, ({ one }) => ({
  transaction: one(transactions, {
    fields: [analystReviews.txnId],
    references: [transactions.txnId],
  }),
  reviewer: one(users, {
    fields: [analystReviews.reviewerUid],
    references: [users.uid],
  }),
}));

export const blacklistEntriesRelations = relations(blacklistEntries, ({ one }) => ({
  addedBy: one(users, {
    fields: [blacklistEntries.addedByUid],
    references: [users.uid],
  }),
}));
