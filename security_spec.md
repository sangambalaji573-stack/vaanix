# VYBE Security Specification

## 1. Data Invariants
1. **Identity Isolation**: A user's `email` PII is strictly isolated inside `/users/{userId}/private/{docId}` and never stored on `/users/{userId}`. Only `request.auth.uid == userId` can read or write `/users/{userId}/private/{docId}`.
2. **Verified Write Gate**: Every write operation requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. **Owner-Private Subcollections**: `/users/{userId}/saved_names`, `/users/{userId}/favourites`, and `/users/{userId}/blocked` require the parent `/users/{userId}` document to exist and only allow `request.auth.uid == userId` to read, list, or write.
4. **Single-Use Atomic Connection Codes**: A `/connection_codes/{code}` document must have an exact 6-character alphanumeric ID, cannot be self-redeemed, cannot be redeemed after expiration (`expires_at > request.time`) or after `is_redeemed == true`, and can only be marked redeemed in the same atomic batch that creates `/connection_requests/{code}`.
5. **Terminal Connection Request State**: A `/connection_requests/{requestId}` document starts as `'pending'`, can only be updated by `receiver_id` to `'accepted'` or `'rejected'`, and becomes immutable once no longer `'pending'`.
6. **Master Gate on Conversations**: A `/conversations/{conversationId}` document must have exactly 2 distinct existing participants, and subcollections (`participants`, `messages`) enforce membership against the parent conversation document.
7. **Temporal & Immutable Integrity**: All `created_at` fields must equal `request.time` on creation and never change on update. `updated_at` must equal `request.time` on every create and update. Ownership and relational IDs (`id`, `sender_id`, `conversation_id`, `participant_ids`) are immutable after creation.
8. **Bounded Arrays & Strings**: Every string enforces explicit `.size()` bounds; `participant_ids` is strictly length 2; `deleted_for_user_ids` and `reactions` are strictly bounded to `<= 2` items with type validation.
9. **Atomic Matchmaking Queue**: `/random_queue/{userId}` entries cannot reveal `matched_conversation_id` to non-owners, and transitioning a waiting peer to `'matched'` is only permitted atomically alongside creating the `/conversations/{convoId}` document containing both UIDs.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **PII Leak Read (`GET /users/victimUid/private/info` as attacker)**: Must be rejected (`PERMISSION_DENIED`).
2. **Unverified User Write (`CREATE /users/attackerUid` with `email_verified: false`)**: Must be rejected.
3. **UID Spoofing (`CREATE /conversations/convo1/messages/m1` with `sender_id: "victimUid"`)**: Must be rejected.
4. **Ghost / Shadow Field Injection (`CREATE /users/u1` with extra `isAdmin: true`)**: Must be rejected by `hasOnly`.
5. **Path ID Poisoning (`CREATE /users/bad$id!...` or 200-char ID)**: Must be rejected by `isValidId`.
6. **Timestamp Forgery (`CREATE /conversations/c1/messages/m1` with backdated `created_at`)**: Must be rejected by `created_at == request.time`.
7. **Orphaned Message / Master Gate Bypass (`CREATE /conversations/nonexistent/messages/m1`)**: Must be rejected by parent `exists`/`get`.
8. **List Query Scraping (`LIST /conversations` without `array-contains` UID)**: Must be rejected by `request.auth.uid in resource.data.participant_ids`.
9. **Connection Request State Tampering (`UPDATE /connection_requests/r1` from `'accepted'` back to `'pending'`)**: Must be rejected by terminal state lock.
10. **Non-Atomic Code Redemption (`UPDATE /connection_codes/ABC123` to `is_redeemed: true` without creating `/connection_requests/ABC123`)**: Must be rejected by `existsAfter`.
11. **Unbounded Payload / Denial of Wallet (`CREATE /conversations/c1/messages/m1` with `content` > 2000 chars or `reactions` array of 5 items)**: Must be rejected by `.size()` bounds.
12. **Cross-User Content Mutation (`UPDATE /conversations/c1/messages/m1` changing `content` without `is_deleted_for_everyone: true`)**: Must be rejected by Action-Based `affectedKeys().hasOnly(...)`.
