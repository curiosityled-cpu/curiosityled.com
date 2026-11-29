# Atreus in Teams — plan, status and open gaps

This is the reference plan for the Microsoft Teams integration. It records what
was agreed, what is built, and what is deliberately not wired yet. Update it as
work lands; it is the single place the intent lives.

---

## 1. Intent and goal

Enable Atreus in Microsoft Teams to securely answer questions and perform
Curiosity Led actions using the requesting user's own identity and permissions,
while drawing on approved Microsoft and enterprise-system context. Support
tenant-specific identity linking and governed, bi-directional data
synchronization so each external system remains authoritative for the data
categories it owns, with provenance and conflict visibility.

## 2. Core flows

These must work end to end:

1. A client administrator connects and configures the organisation's Microsoft
   365 tenant and approves the Teams integration. Tenant identity and
   data-source configuration stay separate from individual user authorization.
2. A manager enters Teams and is linked to their Curiosity Led account through
   verified work-email matching. Ambiguous, unavailable or mismatched matches
   route to an administrator-managed mapping/review path — never access by email
   guesswork.
3. For each Teams interaction the server validates the Teams activity, resolves
   the approved tenant and linked Curiosity Led user, applies that user's
   existing permissions and record scope, and denies or requests linking when
   identity or authorization cannot be confirmed.
4. A user asks Atreus a question. Atreus retrieves only permitted Curiosity Led
   data and context from integrations explicitly authorized for that tenant and
   user, then returns an attributable, appropriately scoped response.
5. A user requests an action in Teams, such as completing a check-in or a
   conversational learning step. Atreus validates it against existing business
   rules, requests confirmation when required, executes through the established
   action pathway, and records the outcome and audit context.
6. A tenant administrator connects approved Microsoft and other enterprise
   systems with least-privilege access. Atreus uses the configured permissions
   and source-of-truth rules rather than assuming a connected system's data is
   available to every user.
7. An external LMS or HRIS event is received or synchronized. The system
   validates tenant and person mapping, updates the corresponding Curiosity Led
   record where permitted, preserves source/provenance and sync timestamps, and
   reports conflicts or failed matches for resolution.
8. When Curiosity Led owns the authoritative record for a category, an
   authorized change is synchronized outward to the configured external system.
   The sync is idempotent, reports success/failure, and never overwrites an
   externally authoritative record without an explicit rule.
9. Administrators review identity mappings, connector scopes, sync health,
   unresolved conflicts and audit events. Disconnecting a user or tenant
   integration revokes further access and stops associated synchronization.

## 3. Technical requirements

- Phased, not a promise to expose every action in one interface.
- Inventory existing actions and classify them by operation, role, record scope,
  sensitivity, confirmation, idempotency and auditability before enabling any
  through Teams.
- Reuse existing business logic only after verifying its authorization. Never
  expose the broad `invokeAgent` router or unrestricted entity access as a
  shortcut.
- Resolve tenant and user identity server-side. Never trust caller-supplied user
  IDs, tenant IDs or email values as authorization.
- Verified email is a bootstrap match only, with an administrator-managed
  exception/recovery path for aliases, renamed accounts, guests and ambiguous
  matches. Validate the Microsoft tenant and stable user identifiers.
- Keep delegated user access separate from any restricted service identity used
  for background synchronization.
- Assess connector availability, per-user versus shared authorization, supported
  webhooks/APIs, conflict semantics, data retention and vendor rate limits per
  provider.
- Define category-specific system-of-record ownership. Preserve external IDs,
  source, timestamps, sync state, idempotency keys and conflict records.
- Test cases must cover cross-tenant, wrong-user, revoked-user, missing-identity,
  role-boundary, confirmation-bypass, replay/idempotency, conflict,
  partial-sync and auditability.
- No new role is assumed. Use current Curiosity Led roles and permissions.

## 4. Design preferences

Staged and tenant-configurable: secure identity resolution and read-only context
first, then a small set of well-audited user actions, then additional Microsoft
and enterprise context, and only then bidirectional synchronization by data
category. Clear states for unlinked identity, access denied, confirmation
required, sync pending/failed, and conflict needing review. Never imply that all
Microsoft 365 or Viva data is available merely because Teams is installed or the
tenant approved the app.

---

## 5. What is built

| Area | Where it lives | State |
| --- | --- | --- |
| Tenant connection and rules | `TeamsTenantConfig`, console at `/teams-integration` | Built. Open to the Platform Administrator, plus named managers the tenant lists on its own record. Both endpoints re-check on every request. |
| Identity linking | `TeamsIdentityLink`, `teamsIdentityCommand` | Built. Verified-email bootstrap, administrator mapping for anything ambiguous, approve/deny/revoke with reasons. |
| Per-interaction validation | `atreusTeamsRouter`, shared identity resolver and action gateway | Built. Identity resolved server-side; the incoming payload's email is never trusted. |
| Action inventory and classification | `shared/atreusActions.ts` | Built. Every action carries operation, scope, confirmation, rollout phase, idempotency and role boundary. |
| Action availability | Console action catalogue | Actions with no Teams handler are listed but marked unavailable and cannot be switched on — never enabled to fail at first request. |
| Sync provenance | `IntegrationSyncRecord` | Built. Idempotency key per event, payload hash, source, attempts, outcome. |
| Conflicts | `IntegrationSyncConflict` | Built. One owner per category; a disagreement where Curiosity Led owns the category becomes a conflict for a person to settle. |
| Outbound delivery | `externalSyncDispatch`, `shared/externalSync.ts` | Built. Intent recorded before the call; per-system delivery credential stored server-side and never returned to the browser. |
| Context sources | Tenant tab, `context_sources` | Built as a tenant permission only. |

## 6. Deliberately not wired

- **Per-person Microsoft sign-in.** Reading Outlook or Viva context needs each
  person's own consent, so the tenant switch alone leaves the source dark. Needs
  an app-user OAuth connector with the client's own Azure registration.
- **Viva Insights.** No connector path yet; the tenant permission is recorded so
  the intent is not lost.
- **Actions beyond the five with real handlers.** Everything else is visible in
  the catalogue as not-available-in-Teams by design.
- **Outbound delivery to a live LMS.** The mechanism and credential capture are
  done; nothing can be delivered until a customer supplies a system, an endpoint
  and a credential.

## 7. Decision log

- **No "Client IT" role.** Roles are woven into row-level security rules, so a
  new value means auditing every rule that would have to include it, and it
  grants a full sign-in to people who may only configure an integration. The
  need is narrower: let a named person manage their own tenant, sync systems and
  credentials. That is a per-person permission, not a role. Revisit as a real
  role only when a second client-facing admin surface (provisioning, SSO,
  secrets) is in scope — the point the final roadmap stage reaches.
- **Implemented as a per-tenant grant.** `TeamsTenantConfig.integration_manager_emails`
  lists the people who may manage that one connection. It sits on the tenant
  record, not on the person, so it cannot be written from their own session and
  it cannot reach beyond the tenant. Only the Platform Administrator can change
  the list, so a manager cannot add an accomplice. A caller-supplied tenant id is
  honoured only for the Platform Administrator — everyone else is pinned to
  their own membership.
