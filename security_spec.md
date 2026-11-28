# ReEntry AI Firestore Security Specification

## 1. Data Invariants
1. A `UserWorkspace` document at `/users/{userId}` can only be read or created by the verified authenticated user whose `request.auth.uid == userId`.
2. A `WorkspaceDraft` document at `/users/{userId}/drafts/{draftId}` can only exist under an existing parent `/users/{userId}` workspace whose `ownerId == request.auth.uid`.
3. Every `WorkspaceDraft` must store `ownerId == request.auth.uid`, enforce strict key allowlists (`hasAll` + `hasOnly`), enforce string length boundaries matching `firebase-blueprint.json`, keep `ownerId` and `createdAt` immutable on updates, and require `request.time` server timestamps.
4. No unauthenticated or cross-user reads (`get` or `list`) are ever permitted.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1/drafts/workspace`.
2. Unverified email user (`email_verified: false`) attempting create at `/users/u1/drafts/workspace`.
3. Cross-user read: `u2` reading `/users/u1/drafts/workspace`.
4. Cross-user write: `u2` creating `/users/u1/drafts/workspace` with `ownerId: "u1"`.
5. Identity spoofing: `u1` creating `/users/u1/drafts/workspace` with `ownerId: "u2"`.
6. Ghost/shadow field injection: `u1` creating draft with extra `isAdmin: true` or `tier: "pro"`.
7. Oversized `draftId` (> 128 chars) or invalid characters (`../bad`).
8. Oversized string payload (`resumeBullets` > 8000 chars or `storyNarrative` > 6000 chars).
9. Client-forged timestamp (`createdAt` or `updatedAt` != `request.time`).
10. Immutable field mutation on update (`ownerId` or `createdAt` changed).
11. Orphaned draft creation when parent `/users/{userId}` does not exist.
12. Cross-user `list` query on `/users/u1/drafts` without matching `resource.data.ownerId == request.auth.uid`.
