# Firestore Security Specification

## 1. Data Invariants
- All user data (`/users/{userId}/profile/{profileId}` and `/users/{userId}/invoices/{invoiceId}`) is strictly private to the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- `userId` in every document must match `request.auth.uid` and the `{userId}` path parameter, and is immutable on update.
- `createdAt` on invoices must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on both creation and update.
- All string fields enforce explicit `.size()` bounds; `items` array is strictly bounded (`1 <= items.size() <= 50`) and validates element structure.
- `status` is constrained to `['draft', 'sent', 'paid']`, `discountType` to `['percent', 'fixed']`, `language` to `['en', 'zh-CN', 'zh-TW', 'ja', 'es', 'fr', 'de']`.
- Unknown or shadow keys are rejected on both `create` (`keys().hasOnly(...)`) and `update` (`affectedKeys().hasOnly(...)`).

## 2. Adversarial Payloads Covered
1. Unauthenticated read/write to `/users/u1/invoices/inv1` -> DENIED
2. Unverified email (`email_verified: false`) write -> DENIED
3. Cross-user read/list/write (`auth.uid = u2` targeting `/users/u1/...`) -> DENIED
4. Shadow/ghost field injection (`isAdmin: true`) on invoice create -> DENIED
5. Shadow/ghost field injection on invoice update -> DENIED
6. Oversized document ID (`> 128` chars) or invalid ID characters -> DENIED
7. Forged `userId` inside document payload (`userId != auth.uid`) -> DENIED
8. Forged client timestamp (`createdAt != request.time`) -> DENIED
9. Mutating `createdAt` or `userId` during update -> DENIED
10. Invalid `status` value (e.g. `'approved'`) -> DENIED
11. Empty or unbounded `items` list (`items.size() == 0` or `items.size() > 50`) -> DENIED
12. Oversized string field (`notes.size() > 1000`) -> DENIED
