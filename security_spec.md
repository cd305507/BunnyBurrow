# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Owner-Only Profile & Save Isolation**: A `UserProfile` at `/users/{userId}` and any `GameSave` at `/users/{userId}/saves/{saveId}` may ONLY be read or written by the verified Google user whose `request.auth.uid == userId` and whose parent `/users/{userId}` profile exists with `uid == request.auth.uid`.
2. **PII Isolation**: Raw `email` is stored ONLY in `/users/{userId}` (never readable by other users). Public `/leaderboard/{userId}` entries expose only non-PII `displayName`, masked `accountHandle`, `photoURL`, and gameplay stats.
3. **Leaderboard Integrity**: Users may ONLY create or update their own `/leaderboard/{userId}` document (`userId == request.auth.uid`, `isPublic == true`, valid bounded numbers and strings), and cannot delete or tamper with another player's scoreboard entry.
4. **Temporal & Structural Integrity**: All documents require `createdAt == request.time` on creation, `createdAt` remains immutable on update, `updatedAt == request.time` on both create and update, strict `keys().hasAll(...) && keys().hasOnly(...)` on create, and explicit `affectedKeys().hasOnly(...)` branches on update.

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Writing `/leaderboard/user1` with `request.auth == null`.
2. **Unverified Email Write**: Writing `/users/user1` with `request.auth.token.email_verified == false`.
3. **Cross-User Profile Read**: User B attempting `get` on `/users/userA` (PII leak check).
4. **Cross-User Save Hijack**: User B attempting `create` or `update` on `/users/userA/saves/slot_1` with `ownerId: "userB"`.
5. **Orphaned Save Slot**: Creating `/users/userA/saves/slot_1` before `/users/userA` exists.
6. **Shadow Field Injection**: Creating `/leaderboard/userA` with an extra ghost key `isAdmin: true`.
7. **Spoofed Leaderboard UID**: User A creating `/leaderboard/userB` with `uid: "userB"`.
8. **Score Negative / Type Poisoning**: Updating `/leaderboard/userA` with `score: -9999` or `score: "999999"`.
9. **Resource Exhaustion ID**: Creating `/users/userA/saves/<1500-char-invalid-id>` (rejected by `isValidId`).
10. **Client Timestamp Forgery**: Creating `/users/userA/saves/slot_1` with a backdated client `createdAt` instead of server timestamp `request.time`.
11. **Immutable Owner Mutation**: Updating `/users/userA/saves/slot_1` to change `ownerId` or `createdAt`.
12. **Unbounded Array / Giant String Injection**: Saving `slotName` > 40 chars, `collectedIds` > 800 elements, `exploredCells` > 1000 elements, `rescuedBabies` / `befriendedNpcs` > 30 elements, or `brigadeBestScore` outside `[0, 1000000]`.
13. **Backward Compatibility Invariant**: `rescuedBabies`, `befriendedNpcs`, `unlockedCostumes`, `brigadeBestScore`, `builtProjects`, `brigadeUpgrades`, `hideAndSeekWins`, `eventsCompleted`, and `garden` are optional on `GameSave` (allowed in `hasOnly` and `affectedKeys().hasOnly`, strictly typed & bounded when present) so all existing cloud saves continue working seamlessly.
