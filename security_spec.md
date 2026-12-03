# Fraud Shield Firestore Security Specification (Phase 0)

## Data Invariants
1. **Strict PII Isolation**: `/users/{userId}` stores `email`, `displayName`, and `photoURL`. Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their profile. Listing `/users` is strictly denied (`allow list: if false`).
2. **Master Gate Relational Sync**: Every single-document operation on `/users/{userId}/watchlists/{itemId}` and `/users/{userId}/chatSessions/{sessionId}` verifies that the parent `/users/{userId}` document exists and belongs to `request.auth.uid`. Every single-document operation on `/users/{userId}/chatSessions/{sessionId}/messages/{messageId}` verifies the parent `chatSession` exists and belongs to `request.auth.uid`, and `create` additionally enforces `status == 'active'`.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` can never be modified after creation. `createdAt` and `updatedAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on update.
4. **Terminal State Locking**: Once a `WatchlistItem` reaches `RESOLVED` or a `ChatSession` reaches `archived`, no further updates are permitted (only deletion by owner).
5. **Bounded Sizes & Arrays**: All strings enforce explicit `.size()` min/max bounds; `sourceUrls` is strictly bounded to `<= 10` entries with first-element type/size verification.
6. **Secure List Queries**: `allow list` rules strictly check `resource.data.ownerId == request.auth.uid` and never call `get()` or `exists()`.

## Dirty Dozen Attack Matrix
1. **Shadow Field Injection**: Attacker adds `isAdmin: true` on `POST /users/{uid}` or `watchlists/{id}`. Blocked by `keys().hasOnly(...)`.
2. **Identity Spoofing**: User A tries to create a `watchlists` item with `ownerId: userB`. Blocked by `data.ownerId == request.auth.uid`.
3. **Cross-Tenant Path Traversal**: User A attempts `get`/`list` under `/users/{userB}/watchlists`. Blocked by `userId == request.auth.uid` + `resource.data.ownerId == request.auth.uid`.
4. **Unverified Email Bypass**: Unverified token (`email_verified: false`) attempts write. Blocked by `isVerifiedUser()`.
5. **ID Poisoning / DoW**: Attacker submits a 200-char junk document ID (`itemId`). Blocked by `isValidId(itemId)` (`size() <= 128` & alphanumeric regex).
6. **Denial-of-Wallet Oversized Payload**: Attacker posts a 50KB `notes` or `content` string or 50-item `sourceUrls` array. Blocked by `.size()` bounds.
7. **Timestamp Forgery**: Attacker backdates `createdAt` or `updatedAt`. Blocked by `== request.time`.
8. **Immutable Field Mutation**: Attacker updates `ownerId` or `createdAt` during `update`. Blocked by `affectedKeys().hasOnly(...)` and equality assertions.
9. **Terminal State Bypass**: Attacker mutates an `archived` `ChatSession` or appends a message to an `archived` session. Blocked by `existing().status != 'archived'` and parent Master Gate check.
10. **PII Enumeration**: Signed-in user runs `list` on `/users`. Blocked by `allow list: if false`.
11. **Message Tampering**: User attempts `update` on an existing `ChatMessage`. Blocked by `allow update: if false`.
12. **Malformed Array Element**: Attacker puts an integer or oversized string in `sourceUrls[0]`. Blocked by array element type and size guard.
