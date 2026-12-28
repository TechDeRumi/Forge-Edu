# Founderz Campus Security Specification

## 1. Core Data Invariants
1. **Owner-Only PII Isolation**: `users/{userId}` holds `email` and personal learning metrics. Only `request.auth.uid == userId` with `email_verified == true` may read or write it. No blanket reads exist.
2. **Owner-Only Subcollections**: `progress`, `notes`, `bookmarks`, `rsvps`, and `certificates` under `users/{userId}` require `request.auth.uid == userId` AND `userId` field integrity matching `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid`, `userId`, `authorId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Public Community Without PII**: `communityPosts` never stores emails, phone numbers, or addresses. `allow list` requires `resource.data.visibility == 'public'`.
5. **Atomic Interaction Integrity**: Liking a post requires creating/deleting `communityPosts/{postId}/likes/{request.auth.uid}` alongside updating `likesCount` (+1 / -1) in the same batch (`existsAfter` / `getAfter`).
6. **Strict Schema & Size Guards**: Every `create` checks `hasAll` + `hasOnly`. Every `update` invokes `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`. Every string has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on User Create**: Creating `/users/alice` while signed in as `bob`.
2. **Shadow Field Injection on Profile**: Creating `/users/alice` with extra `{ isAdmin: true }`.
3. **Email Verification Bypass**: Writing `/users/alice/notes/n1` with `email_verified: false`.
4. **Cross-User Progress Read**: Reading `/users/alice/progress/p1_l1` while signed in as `bob`.
5. **Client-Forged Timestamp**: Creating `/users/alice/notes/n1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **ID Poisoning**: Creating `/users/alice/notes/<200-char-invalid-id!@#>`.
7. **Value Poisoning on Note Update**: Updating `content` with a 5,000-character string (exceeds 2,000 max).
8. **Immutable Field Mutation**: Updating `authorId` or `createdAt` on `/communityPosts/post1`.
9. **Unauthorized Post Delete**: Deleting `/communityPosts/post1` authored by `alice` while signed in as `bob`.
10. **PII Leak via Blanket Query**: Listing `/users` collection to scrape learner emails.
11. **Non-Atomic Like Inflation**: Updating `likesCount` on `/communityPosts/post1` from `0` to `999` without creating `/likes/{uid}`.
12. **Unscoped Community List**: Querying `/communityPosts` without `where('visibility', '==', 'public')`.
