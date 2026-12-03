/**
 * Fraud Shield Firestore Security Rules - Dirty Dozen Test Payloads Specification
 * Documents expected ALLOW / DENY outcomes across all Eight Pillars of Hardened Rules.
 */

export interface SecurityTestCase {
  id: string;
  pillar: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'DENY';
}

export const DIRTY_DOZEN_SECURITY_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    pillar: 'Validation Blueprint (Shadow Field Injection)',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: { uid: 'user_a', email: 'a@example.com', displayName: 'A', photoURL: '', role: 'admin' },
    expected: 'DENY',
  },
  {
    id: 'DD-02',
    pillar: 'Identity Integrity (Owner Spoofing)',
    operation: 'create',
    path: '/users/user_a/watchlists/item_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b', label: 'Fraud VPA', targetType: 'VPA', targetValue: 'scam@upi', severity: 'HIGH', status: 'OPEN', notes: '' },
    expected: 'DENY',
  },
  {
    id: 'DD-03',
    pillar: 'PII Isolation (User Directory Enumeration)',
    operation: 'list',
    path: '/users',
    auth: { uid: 'user_a', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'DD-04',
    pillar: 'PII Isolation (Cross-Tenant Read)',
    operation: 'get',
    path: '/users/user_b',
    auth: { uid: 'user_a', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'DD-05',
    pillar: 'Path Variable Hardening (ID Poisoning)',
    operation: 'create',
    path: '/users/user_a/watchlists/../../evil$id',
    auth: { uid: 'user_a', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'DD-06',
    pillar: 'Denial-of-Wallet (Oversized Notes)',
    operation: 'create',
    path: '/users/user_a/watchlists/item_big',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', label: 'Big', targetType: 'VPA', targetValue: 'x@upi', severity: 'LOW', status: 'OPEN', notes: 'x'.repeat(2500) },
    expected: 'DENY',
  },
  {
    id: 'DD-07',
    pillar: 'Terminal State Lock (Archived Session Update)',
    operation: 'update',
    path: '/users/user_a/chatSessions/sess_archived',
    auth: { uid: 'user_a', email_verified: true },
    payload: { title: 'Reopened', status: 'active' },
    expected: 'DENY',
  },
  {
    id: 'DD-08',
    pillar: 'Master Gate (Write Message into Archived Session)',
    operation: 'create',
    path: '/users/user_a/chatSessions/sess_archived/messages/msg_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', role: 'user', content: 'hi', model: 'gemini-4-hydrogen', sourceUrls: [] },
    expected: 'DENY',
  },
  {
    id: 'DD-09',
    pillar: 'Total Array Guarding (Oversized sourceUrls)',
    operation: 'create',
    path: '/users/user_a/chatSessions/sess_1/messages/msg_2',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', role: 'assistant', content: 'ok', model: 'gemini-4-hydrogen', sourceUrls: Array(15).fill('https://rbi.org.in') },
    expected: 'DENY',
  },
  {
    id: 'DD-10',
    pillar: 'Append-Only Message Integrity',
    operation: 'update',
    path: '/users/user_a/chatSessions/sess_1/messages/msg_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { content: 'tampered' },
    expected: 'DENY',
  },
  {
    id: 'DD-11',
    pillar: 'Unverified Email Gate',
    operation: 'create',
    path: '/users/user_unverified',
    auth: { uid: 'user_unverified', email_verified: false },
    expected: 'DENY',
  },
  {
    id: 'DD-12',
    pillar: 'Happy Path (Owner Creates Valid Watchlist Item)',
    operation: 'create',
    path: '/users/user_a/watchlists/item_ok',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', label: 'Suspect VPA', targetType: 'VPA', targetValue: 'mule99@upi', severity: 'HIGH', status: 'OPEN', notes: 'Flagged by velocity rule' },
    expected: 'ALLOW',
  },
];
