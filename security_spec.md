# TrafficConnect Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Isolation**: A `users/{userId}` document and `userPreferences/{userId}` document may only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId`.
2. **Journey Ownership**: Every `journeys/{journeyId}` document must have `userId == request.auth.uid` on creation and must keep `userId` and `createdAt` immutable on updates. Queries (`list`) must strictly evaluate `resource.data.userId == request.auth.uid`.
3. **Terminal State Locking**: Once a `Journey` reaches `status == 'completed'` or `status == 'cancelled'`, it cannot transition back to `active` or be modified by non-admins.
4. **Alert State Containment**: `users/{userId}/alertStates/{alertId}` requires valid parent `users/{userId}` ownership (`userId == request.auth.uid`) and strictly typed booleans `read` and `dismissed`.
5. **Global Alerts Read-Only to Clients**: `alerts/{alertId}` is readable by authenticated users (`get` and `list` only) and cannot be spoofed or overwritten by standard client writes.
6. **Strict Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on client writes must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Profile**: `{ userId: uid, name: "Alice", email: "a@b.com", isAdmin: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }` -> Must return `PERMISSION_DENIED`.
2. **Identity Spoofing on Profile Create**: Writing `/users/victimUid` with `userId: "victimUid"` while signed in as `attackerUid` -> `PERMISSION_DENIED`.
3. **Cross-User Profile Read (PII Leak)**: Reading `/users/victimUid` as `attackerUid` -> `PERMISSION_DENIED`.
4. **Cross-User Journey Hijack**: Creating `/journeys/j1` with `userId: "victimUid"` as `attackerUid` -> `PERMISSION_DENIED`.
5. **Blanket Journey Scraping (`list`)**: Listing `/journeys` without `where('userId', '==', auth.uid)` -> `PERMISSION_DENIED`.
6. **Immutable `createdAt` Tampering**: Updating `/journeys/j1` changing `createdAt` -> `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: Creating `/journeys/j1` with `createdAt: Timestamp(2020, 1, 1)` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Terminal State Re-opening**: Updating a `completed` journey back to `active` -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Creating `/journeys/${'a'.repeat(200)}` or `/journeys/bad$id` -> `PERMISSION_DENIED`.
10. **Payload Size Exhaustion**: Creating `/journeys/j1` with `destination: 'X'.repeat(5000)` -> `PERMISSION_DENIED`.
11. **Global Alert Spoofing**: Writing `/alerts/fake1` as a standard signed-in user -> `PERMISSION_DENIED`.
12. **Unauthenticated Access**: Reading or writing `/users/{uid}`, `/journeys/{id}`, or `/alerts/{id}` with `auth == null` -> `PERMISSION_DENIED`.
