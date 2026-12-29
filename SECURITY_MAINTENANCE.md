# Security Maintenance Plan

## Every Change

- Require the CI workflow, review route/auth/migration/dependency changes, and run `npm ci`, `npm run check`, `npm test`, and `npm audit`.
- Keep runtime secrets out of frontend variables, source, image layers, URLs, and logs. Review generated bundles before release.

## Weekly

- Review Dependabot PRs for npm and GitHub Actions. Merge only after CI passes and dependency changelogs are reviewed.
- Run the high-severity dependency audit locally; triage transitive advisories and avoid unreviewed blanket upgrades.

## Monthly

- Review admin account list/roles, disable unused accounts, rotate credentials after staff changes, and verify login-failure alerts.
- Review host TLS/certificate expiry, HTTP redirect, headers, trusted proxy boundaries, firewall ingress, resource use, and error/rate-limit trends.
- Confirm PostgreSQL storage, connection, retention and backup job status; inspect only redacted metadata.

## Daily (Once Production Storage Exists)

- Confirm automated encrypted provider backups/PITR completed and alert on missing snapshots. Store copies separately with restricted access.
- Do not claim recovery coverage from successful backup creation alone; restore-test on the agreed quarterly cadence.

## Quarterly

- Restore a recent backup to isolated staging and record achieved RPO/RTO.
- Run a secret-history scan with an approved Gitleaks-equivalent and review GitHub branch protection, Actions permissions, Dependabot, and secret-scanning configuration.
- Run a scoped OWASP ASVS/API Top 10 review and safe staging DAST with ZAP/Burp after confirming the target and authorization. Do not run uncontrolled production tests.
- Review dependency provenance, container base-image updates, admin audit events, privacy/retention policy, and disaster-recovery contacts.

## Incident / Secret Exposure

Revoke or rotate the affected secret first, preserve relevant redacted logs, assess access, notify the owner, and restore only through the approved recovery plan. Repository history rewrite is a separately approved operation requiring collaborator coordination; do not rewrite history or push forcefully as part of routine remediation.
