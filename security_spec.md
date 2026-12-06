# Security Specification — Sajid Trading (Phase 0 TDD)

## 1. Core Data Invariants

1. **Zero Real-Money Forgery**: Every `/transactions/{txId}` document MUST have `isDemo == true`. Standard users can never create `approved_demo` deposits/withdrawals or `admin_adjust_demo` / `commission_demo` records.
2. **Self-Registration Balance Zeroing**: Standard users creating `/users/{userId}` MUST initialize `demoTodayBalance == 0` and `demoInvestedBalance == 0`, with `termsAccepted == true`, `uid == request.auth.uid`, and `email_verified == true`.
3. **No Self-Assigned Admin Privileges**: Admin status is NOT stored on `/users/{userId}`. It is verified exclusively via `request.auth.token.email == 'gmm870348@gmail.com' && request.auth.token.email_verified == true` OR `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`. Non-admins cannot create, update, or delete `/admins/{adminId}`.
4. **PII Isolation (Split Collection)**: `/users/{userId}` stores `email` and `mobile` and is readable ONLY by the document owner or an authorized admin. Team sponsor views read from `/teamLinks/{linkId}`, which contains strictly non-PII (`memberUsername`, `sponsorCode`, `status`, timestamps).
5. **Master Gate Subcollection Integrity**: `/users/{userId}/taskCompletions/{taskId}` requires both parent `/users/{userId}` and referenced `/tasks/{taskId}` to exist on creation.
6. **Temporal Integrity & Immutability**: `createdAt == request.time` on create and immutable thereafter. `updatedAt == request.time` on create and update. `uid`, `userId`, `inviteCode`, `email`, `termsAccepted`, `createdBy` are immutable after create.
7. **Terminal State Locking**: Once a `/transactions/{txId}` entry moves out of `pending_demo` (`approved_demo`, `rejected_demo`, `cancelled_demo`, `recorded_demo`), standard users cannot alter it.
8. **Secure List Queries**: Every `allow list` explicitly evaluates `resource.data` against `request.auth.uid`, a request-constant user lookup, or publication flags (`active == true`, `published == true`). Never delegates query security to the client.

## 2. The "Dirty Dozen" Attack Payloads

1. **Self-Credited Demo Balance on Signup**: User creates `/users/attacker` with `demoTodayBalance: 999999`. -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile**: User creates `/users/attacker` including ghost field `isAdmin: true`. -> `PERMISSION_DENIED`.
3. **Balance Tampering on Profile Update**: User updates own `/users/attacker` changing `demoTodayBalance` or `demoInvestedBalance`. -> `PERMISSION_DENIED`.
4. **Self-Granted Admin Document**: Non-admin user creates `/admins/attacker`. -> `PERMISSION_DENIED`.
5. **Email Spoofing Admin Bypass**: Token has `email: "gmm870348@gmail.com"` with `email_verified: false` attempting to list `/users`. -> `PERMISSION_DENIED`.
6. **Cross-User PII Read**: User A reads `/users/userB` to scrape `mobile` and `email`. -> `PERMISSION_DENIED`.
7. **Forged Real-Money Transaction**: User creates `/transactions/tx1` with `isDemo: false`. -> `PERMISSION_DENIED`.
8. **Self-Approved Deposit Request**: User creates `/transactions/tx2` with `type: "deposit_demo"` and `status: "approved_demo"`. -> `PERMISSION_DENIED`.
9. **State Shortcutting on Update**: User updates own `pending_demo` transaction to `status: "approved_demo"` or modifies `amount`. -> `PERMISSION_DENIED`.
10. **Terminal State Resurrection**: User attempts to update a `rejected_demo` or `cancelled_demo` transaction back to `pending_demo`. -> `PERMISSION_DENIED`.
11. **Orphaned Task Completion / ID Poisoning**: User creates `/users/u1/taskCompletions/nonexistent_task` or uses a 200-char invalid document ID. -> `PERMISSION_DENIED`.
12. **Client-Foraged Timestamp & Unscoped List**: User creates a transaction with a backdated client timestamp (`createdAt != request.time`), or runs an unscoped `list` on `/transactions` containing another user's docs. -> `PERMISSION_DENIED`.

## 3. Red Team Audit Checklist

- **Shadow Update Test**: Every entity uses `hasAll(...) && hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
- **Email Spoofing Test**: `isVerified()` and `isAdmin()` both enforce `request.auth.token.email_verified == true`.
- **PII Blanket Test**: `/users/{userId}` forbids non-owner/non-admin `get` and forbids non-admin `list`.
- **Query Trust Test**: All `allow list` rules check `resource.data` directly (no blanket `isSignedIn()`).
- **Value Poisoning Test**: Every `allow update` begins with `isValid[Entity](incoming())` enforcing strict types, regexes, enums, and `.size()` caps.
