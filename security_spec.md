# Security Specification — Observatório dos Fluxos de Petróleo

## Data Invariants
1. Every `/users/{userId}` document contains PII (`email`) and may only be read, created, or updated by the authenticated, email-verified owner where `userId == request.auth.uid` and `data.uid == request.auth.uid`.
2. Every `/users/{userId}/datasets/{datasetId}` and `/users/{userId}/dossiers/{dossierId}` document requires the parent `/users/{userId}` document to exist (Master Gate), enforces `data.ownerId == request.auth.uid == userId`, validates all field types and maxLength bounds matching `firebase-blueprint.json`, caps `previewRows.size() <= 120`, and locks `ownerId` and `createdAt` as immutable.
3. All `createdAt` / `updatedAt` timestamps must equal `request.time` (server timestamps).
4. Once an `InvestigativeDossier` reaches terminal state `status == 'archived'`, further client updates are denied.
5. `allow list` rules explicitly enforce `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

## Dirty Dozen Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Cross-user read of `/users/u2` by authenticated user `u1` (PII Blanket Test)
3. Unverified email (`email_verified: false`) attempting create on `/users/u1/dossiers/d1` (Email Spoofing Test)
4. Shadow field injection (`{ ...validDossier, isAdmin: true }`) on create/update (Shadow Update Test)
5. Identity spoofing (`ownerId: "u2"`) on `/users/u1/dossiers/d1`
6. Oversized document ID (>128 chars or invalid chars) on `/users/u1/dossiers/bad$$id` (ID Poisoning)
7. Unbounded string injection (`notes` > 4000 chars) on dossier create/update
8. Unbounded array injection (`previewRows` > 120 items) on dataset create
9. Client-forged timestamp (`createdAt` != `request.time`)
10. Immutable field tampering (`ownerId` or `createdAt` modified on update)
11. Value poisoning on allowed update key (`probableGrade: 12345` or invalid enum)
12. Post-terminal update on dossier with `existing().status == 'archived'`
