# ArVO Codex Session Handover

> **Instruction for the next Codex session:** Read this document completely before inspecting or modifying ArVO. Verify the repository path, branch, HEAD, and working-tree status again before taking any action.

This document preserves the current ArVO development context for migration from Windows to Parrot Linux. It is based on the visible Codex conversation and the verified repository state at the time it was written.

## Status vocabulary

- **Verified** means directly inspected in the repository or obtained from a command/tool result.
- **Historical** means verified during an earlier task in this Codex conversation and may need refreshing after migration.
- **Pending** means present in the current working tree or still requiring implementation/review.
- **Recommendation** means proposed next work, not completed work.

## Authoritative repository identity

The authoritative checkout is:

```text
C:\Users\X-CODEMON\Desktop\X\arvo-os
```

Do not confuse it with the older clone:

```text
C:\Users\X-CODEMON\OneDrive-Migration\Desktop\X\arvo-os
```

Verified repository state on 2026-11-27:

```text
Git root: C:/Users/X-CODEMON/Desktop/X/arvo-os
Branch: lovable-dev
HEAD: 790dc1f9134ef3453171236fda48c02d707ca7e8
Remotes: origin https://github.com/Alideveloper83/arvo-os.git (fetch and push)
Status line: ## lovable-dev...origin/lovable-dev
```

The status line showed no ahead/behind counts. The local `origin/lovable-dev` tracking ref matched HEAD at the audit time; no fetch was performed, so the current remote server state was not freshly checked.

```text
## lovable-dev...origin/lovable-dev
```

### Current uncommitted work — preserve it

Modified:

```text
src/domains/profile/data/account-profile.test.ts
src/domains/profile/data/account-profile.ts
src/infrastructure/auth/account-generation.ts
src/infrastructure/auth/auth-session.tsx
src/infrastructure/auth/supabase-auth.ts
src/router.tsx
src/routes/__root.tsx
```

Untracked source files:

```text
src/infrastructure/auth/auth-session-warm-reuse.test.ts
src/infrastructure/auth/validated-account-identity.ts
```

Also untracked:

```text
docs/development/CODEX_SESSION_HANDOVER.md
```

No deleted files were reported. Prior channel reports state that the seven-file authentication/session/profile work was implemented and passed focused auth/profile tests, TypeScript, the production build and diff checks. Those results are historical reports, not independently rerun by this handover audit. The changes remain uncommitted, are not part of HEAD, and require independent review plus an explicit commit decision. Do not discard, reset, stash, clean, overwrite, or commit them without focused review and user permission.

## Recent committed work

The following seven commits were created as logical groups. The conversation reported them as pushed to `origin/lovable-dev`; this handover records that as historical information. No fetch was performed during this audit to freshly verify the remote server.

The seven subjects and hashes matched the local `git log --oneline -7` result, and base commit `9e36431` exists locally.

```text
ea04902 chore: remove demo confetti and harden preview tooling
6affc1f feat: harden authentication and signup flows
11b407a feat: align profile and onboarding data contracts
18e8270 refactor: modularize app shell and shared loading UI
28726f5 feat: harden project registry synchronization
0987b5c refactor: modularize workspace domain screens
790dc1f test: cover forgot password safety messaging
```

The previous base commit was `9e36431`. The current expected HEAD is `790dc1f...`, not the older base.

## What ArVO has been working on

The project moved from a demo/local application toward a real personal AI operating system with secure account ownership and a SaaS-ready foundation. The main architectural direction is:

- One real personal user account initially.
- Projects, tasks, knowledge, documents, memory and conversations belong to that account.
- Real Supabase authentication and profile persistence.
- No dependence on seeded demo records or fake production actions.
- Organizations, memberships, invitations and billing deferred.
- AI and agent execution implemented progressively, not fabricated by UI placeholders.

## Completed task history and decisions

The following is a condensed history available from the current conversation. It is not a replacement for Git history.

### Storage and data foundation

- **Task 001B:** versioned Project Registry Storage Cutover was independently audited.
- **Task 001C:** marker verification, corrupt-marker detection and migration metadata concerns were remediated.
- **Task 001D:** real-browser/storage-cutover verification and cleanup-readiness work was requested; legacy storage was to remain preserved.
- **Task 001E:** real user-data verification and demo inventory/production-transition assessment were performed.
- **Stage 1:** demo retirement preparation classified demo flows as REMOVE, REPLACE, PRESERVE or DEFER.
- **Tasks 002-A, 002-B and 002-C:** production data contract, record provenance/classification and demo retirement were established.

Important storage decisions:

- Authoritative registry key: `arvo:project-registry:v2`.
- Legacy registry remains a read-only recovery source.
- Existing user data must not be deleted, overwritten or silently migrated again.
- `scratch-qa` contains isolated QA/integration tooling and must not be run destructively against the active browser profile.

### Authentication foundation and UX

Completed authentication work covered:

- Real Supabase authentication foundation.
- Signup, login, OAuth, email verification, password recovery and reset flows.
- Protected application shell and session lifecycle.
- Session persistence and browser refresh restoration.
- Logout state handling without unnecessary restoration UI.
- Runtime crash and Supabase configuration diagnosis.
- Demo-auth and demo-data retirement.
- Reusable authentication components and branded login/signup/forgot-password/reset/verification screens.
- Password-strength feedback with multiple colored segments.
- Removal of duplicate inline email-verification UI from signup; `/verify-email` owns verification instructions and resend behavior.
- OAuth signup intent preservation, callback validation and safe redirect allowlisting.
- Required full-name handling for signup and OAuth profile initialization.

The signup flow currently requires:

1. Full name.
2. Email.
3. Password.
4. Password confirmation.

Country and age were intentionally removed from signup/onboarding UI. Their profile/database fields remain for future optional account settings and existing-data compatibility.

### Profile and onboarding foundation

The profile foundation includes:

- `public.profiles`, keyed by the Supabase Auth user ID.
- RLS ownership policies for select, insert and update.
- Browser permissions restricted away from lifecycle fields.
- Trusted profile initialization RPC.
- Trusted onboarding-completion RPC.
- Idempotent profile initialization that does not overwrite an existing profile.
- Onboarding routing based on `onboarding_status`.
- `/complete-profile` fallback when OAuth does not provide a usable name.

Current signup RPC contract:

```text
initialize_signup_profile(
  p_full_name text,
  p_signup_provider text,
  p_terms_version text,
  p_privacy_policy_version text,
  p_legal_accepted_at timestamptz
)
```

`SignupProfileInput.fullName` was corrected to `string` in Task D4-K, with runtime trimming and invalid-name rejection. That correction was included in the pushed commit `11b407a`.

### D4-J live profile/onboarding audit findings

Historical read-only verification identified the Arvo Supabase project. These observations were not rechecked in this handover audit; no SQL was executed and no live database state was accessed for this document:

```text
Project: Arvo
Project ref: awiwyfaaszbssgvrsidi
Region: eu-north-1
Status: ACTIVE_HEALTHY at audit time
```

Observed live state at that audit:

- `public.profiles` existed with RLS enabled.
- The live five-argument `initialize_signup_profile` RPC existed.
- `complete_account_onboarding()` existed.
- PostgREST exposed both RPC endpoints.
- Browser table permissions matched the narrowed model.
- One profile row existed.
- The profile had a full name.
- The profile had `onboarding_status = completed`.
- Country and age values were absent.
- `terms_version`, `privacy_policy_version` and `legal_accepted_at` were NULL.
- Supabase migration history returned empty, so migration provenance/order was not independently verified.

No consent values were fabricated or backfilled.

## Legal-document status

Legal routes:

- `src/routes/terms.tsx`
- `src/routes/privacy.tsx`
- `src/shared/components/legal-document.tsx`

The legal-document implementation explicitly displays `ArVO · Draft 0.1` and `Draft pending legal review.`

Development fallback versions are:

```text
Terms: draft-0.1
Privacy: draft-0.1
```

Production requires configured values for:

```text
VITE_TERMS_URL
VITE_TERMS_VERSION
VITE_PRIVACY_URL
VITE_PRIVACY_VERSION
```

The current repository `.env` contains Supabase configuration only; it does not contain the legal variables. `.env.example` contains only commented Supabase aliases.

Both legal documents are **DRAFT — NOT READY FOR PRODUCTION**. Known unresolved details include:

- Operator legal name.
- Legal/privacy contact email and address.
- Governing law, jurisdiction and dispute process.
- Limitation-of-liability language.
- Effective dates and approved version identifiers.
- Provider retention and diagnostic logging details.
- Server-side retention periods.
- International processing locations and transfer mechanisms.
- Privacy rights and request procedures.
- Confirmation of the planned 30-day deletion-recovery policy, which is not operational.
- Confirmation of profile migration/deployment status.

Current signup stores consent metadata for new accounts, but existing authenticated users are not yet forced to reaccept when legal fields are missing or outdated. The protected-route flow checks authentication, email verification and onboarding status, not legal-consent completeness.

Recommended legal work order:

1. Obtain operator/legal approval and final document text.
2. Choose effective dates and immutable version identifiers.
3. Configure production legal URLs and versions.
4. Add a dedicated, trusted consent-recording path for existing users.
5. Add a protected legal-reacceptance gate that preserves onboarding status and the safe `next` destination.
6. Exempt password recovery, email verification, callback handling and the legal pages from the gate.

Do not infer consent from account creation, login, onboarding completion or existing profile data.

## Current pending technical work

The current dirty worktree contains changes focused on reducing repeated session/profile reads and preventing stale account data. The visible changes include:

- Account-runtime generation listeners.
- Validated account identity caching.
- Profile read/pending-request caching and account-generation invalidation.
- Additional account-mismatch and stale-account protections.
- Supabase session reuse while a session is safely away from expiry.
- In-flight session restoration coalescing.
- Removal of the React Query provider/query-client wiring from the root/router.
- A new warm-session reuse test.

This work is **pending and uncommitted**. Prior reports say it passed focused auth/profile tests, TypeScript, the production build and diff checks, but this handover audit did not rerun tests or the build. It must receive independent review and an explicit commit decision. It is not part of HEAD `790dc1f`.

### Phase 5 boundary

Work was paused after a repository mismatch. The Phase 5 implementation, performance measurements and bundle/dependency findings were not verified in this authoritative checkout and are not transferable without a demonstrated need and explicit review.

## Linux continuation guide

### 1. Install the development prerequisites

Install on Parrot Linux:

- Git.
- Node.js with npm.
- A code editor/terminal of choice.

The repository contains `package-lock.json`, `bun.lock` and `bunfig.toml`. Use one package manager consistently. The least ambiguous path is npm because `package-lock.json` is present:

```bash
node --version
npm --version
git --version
```

Do not copy the Windows `node_modules` directory to Linux. Native dependencies and executable paths are platform-specific.

### 2. Obtain the authoritative checkout

Clone the GitHub repository into a Linux path that you will treat as authoritative:

```bash
git clone https://github.com/Alideveloper83/arvo-os.git
cd arvo-os
git fetch origin
git checkout lovable-dev
git rev-parse HEAD
```

Immediately verify:

```bash
git rev-parse --show-toplevel
git branch --show-current
git rev-parse HEAD
git status --short --branch
```

The expected committed baseline is `790dc1f9134ef3453171236fda48c02d707ca7e8`. Stop if the verified HEAD differs from that commit; do not silently pull forward beyond the documented baseline. The nine pending Windows worktree files plus this handover document are not in that commit and must be transferred deliberately if they are still wanted. Do not discard them while moving machines.

### 3. Install dependencies

Use npm as the only current install path:

```bash
npm ci
```

The current `package-lock.json` matches `package.json`. `bun.lock` is stale: it contains older `@lovable.dev/vite-tanstack-config` and `@tanstack/react-start` versions, is missing `@supabase/supabase-js` from the root dependency set, and retains stale `canvas-confetti` entries. Do not edit or regenerate the lockfile during migration. Bun requires a separately authorized reconciliation and must not be mixed into the current install path.

### 4. Configure environment variables safely

Create a local `.env` from the required values using a secure secret source. Never copy credentials into this handover document or commit them.

The code accepts these public Supabase configuration names:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

It also accepts the backward-compatible aliases:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Only use the publishable client key in frontend configuration. Never use or expose a Supabase `service_role` key, secret key, access token or refresh token.

For legal configuration, do not invent values. Production signup should remain unavailable until approved legal documents exist and the following are deliberately configured:

```text
VITE_TERMS_URL
VITE_TERMS_VERSION
VITE_PRIVACY_URL
VITE_PRIVACY_VERSION
```

`.env` is ignored by Git. Confirm it remains untracked:

```bash
git status --short --ignored .env
```

### 5. Start the application

Use the repository script:

```bash
npm run dev
```

Use the URL and port printed by Vite/TanStack Start. Do not assume the old Windows `127.0.0.1:8080` URL unless the local server explicitly reports it.

### 6. Run checks

There is no `test` script in `package.json`. Test files are standalone TypeScript-style checks. Existing checks used in this project include:

```bash
npx tsc --noEmit
git diff --check
npm run build
npm run lint
```

`tsx` is not a declared direct dependency. Focused test files may be run only after confirming that a project-local `tsx` executable is already available:

```bash
test -x node_modules/.bin/tsx
node_modules/.bin/tsx src/infrastructure/auth/legal-documents.test.ts
node_modules/.bin/tsx src/domains/profile/data/account-profile.test.ts
node_modules/.bin/tsx src/infrastructure/auth/signup-intent.test.ts
node_modules/.bin/tsx src/routes/-auth-callback.test.ts
node_modules/.bin/tsx src/routes/-signup.test.ts
node_modules/.bin/tsx src/routes/-forgot-password.test.ts
node_modules/.bin/tsx supabase/migrations/profile-schema.test.ts
```

If the local executable is absent, stop and choose an approved runner before changing dependency files. Do not let `npx` fetch a package implicitly.

The production preview script is:

```bash
npm run preview
```

It expects the built `.output` artifacts and serves the built application through `scripts/preview-built.mjs`.

### 7. Verification before the next implementation task

Before implementing anything else:

1. Verify the Linux repository root, branch, HEAD and status.
2. Confirm whether the nine uncommitted Windows session/profile files are being carried forward.
3. Review the pending session warm-reuse changes before staging anything.
4. Run TypeScript and the focused auth/profile tests only after confirming an approved local runner.
5. Run the production build in Linux.
6. Test sign-in, refresh, logout, onboarding routing and protected-route access only in an isolated disposable browser profile and test account.
7. Remember that auth tests may modify that isolated profile’s session storage. Never use the active user profile and never claim test storage remains unchanged.
8. Confirm no production user data, browser storage, Supabase settings or legal records were changed.
9. Resolve legal/operator approval before implementing existing-account consent reacceptance.
10. Do not begin a new product feature until the pending auth/runtime work has an explicit scope and review.

## Mandatory safety rules

- Never reset, stash, clean, revert or overwrite unrelated work.
- Never commit, push, merge or deploy without explicit user permission.
- Never modify Supabase or Vercel settings without permission.
- Never apply migrations or execute SQL without permission.
- Never expose credentials, access tokens, refresh tokens, API keys or passwords.
- Preserve existing uncommitted work.
- Use `C:\Users\X-CODEMON\Desktop\X\arvo-os` as the authoritative repository, not the older OneDrive-Migration clone.
- Do not copy optimization changes from the older clone without a demonstrated need and explicit review.
- Do not clear browser storage or delete the legacy project registry.
- Do not fabricate legal consent, timestamps, document versions or user data.
- Do not run destructive `scratch-qa` tests against a user’s active browser profile.
- Do not modify application source, migrations, environment settings or external services during a handover-only task.

## Outstanding questions

1. Should the current nine-file session/profile-runtime work be continued, revised or abandoned after review?
2. Should it be committed as one focused task or split into smaller commits?
3. What are the approved operator identity, legal contacts, jurisdiction and retention policies?
4. What final Terms and Privacy versions/effective dates should production use?
5. Must existing accounts with missing consent be blocked immediately after legal publication?
6. Should older consent versions require reacceptance, and which product routes should remain available before acceptance?
7. When and how will server-backed storage replace browser-local records without data loss?

## Handover boundary

This file is a preservation document, not an implementation task. The next Codex session must read it, independently verify all current facts, protect the listed dirty work, and wait for explicit approval before modifying ArVO.
