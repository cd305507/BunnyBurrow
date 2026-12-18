# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Single-Document Owner-Only Profile & Save Isolation**: Each player's private Google profile, active `saveData`, bounded `slots` map (max 5 adventure slots), and `lastUpdated` sync timestamp live inside one document at `/users/{userId}`, readable and writable ONLY by the verified Google user whose `request.auth.uid == userId`.
2. **Legacy Migration Isolation**: Legacy `/users/{userId}/saves/{saveId}` subcollection documents remain strictly owner-only (`request.auth.uid == userId` and `ownerId == request.auth.uid`) so existing players migrate seamlessly once into `/users/{userId}` without any cross-user exposure.
3. **PII Isolation**: Raw `email` is stored ONLY in `/users/{userId}` (`allow list: if false`, `allow get: if isOwner(userId)`). Public `/leaderboard/{userId}` entries expose only non-PII `displayName`, masked `accountHandle`, `photoURL`, and gameplay stats.
4. **Leaderboard Integrity & Quota Protection**: Users may ONLY create or update their own `/leaderboard/{userId}` document (`userId == request.auth.uid`, `isPublic == true`, valid bounded numbers and strings), and cannot delete or tamper with another player's entry. List queries enforce `resource.data.isPublic == true`.
5. **Temporal & Structural Integrity**: All documents require `createdAt == request.time` on creation, immutable `createdAt` and `uid`/`ownerId` on update, `updatedAt == request.time` on both create and update, strict `keys().hasAll(...) && keys().hasOnly(...)` on create, and explicit `affectedKeys().hasOnly(...)` branches on update.

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Writing `/leaderboard/user1` or `/users/user1` with `request.auth == null`.
2. **Unverified Email Write**: Writing `/users/user1` with `request.auth.token.email_verified == false`.
3. **Cross-User Profile/Save Read**: User B attempting `get` on `/users/userA` (PII + save leak check).
4. **Users Collection Scraping**: Any user attempting `list` on `/users`.
5. **Shadow Field Injection on User Doc**: Writing `/users/userA` with an extra ghost key `isAdmin: true` or `role: "admin"`.
6. **Shadow Field Injection on Embedded Save**: Writing `/users/userA` with `saveData.hackedFlag: true`.
7. **Unbounded Slots Map Injection**: Writing `/users/userA` with `slots` containing > 5 keys (Denial of Wallet / 1 MB exhaustion guard).
8. **Spoofed Leaderboard UID**: User A creating `/leaderboard/userB` with `uid: "userB"`.
9. **Score Negative / Type Poisoning**: Updating `/leaderboard/userA` or `/users/userA` `saveData` with `score: -9999` or `score: "999999"`.
10. **Resource Exhaustion ID**: Accessing `/users/<1500-char-invalid-id>` or `/leaderboard/<bad-id>` (rejected by `isValidId`).
11. **Client Timestamp Forgery / Immutable Mutation**: Creating `/users/userA` with a backdated `createdAt`, or updating `/users/userA` to mutate `uid` or `createdAt`.
12. **Unbounded Array / Giant String Injection**: Saving `slotName` > 40 chars, `collectedIds` > 800 elements, `exploredCells` > 1000 elements, `rescuedBabies` > 60 elements, `trailPoints` > 90 elements, or `openedLandChests` > 30 elements.
