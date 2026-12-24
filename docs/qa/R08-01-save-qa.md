# R08-01: save reliability
Issue #3; target private development main at 288aad77e0f208092cb85d7fffe8c0121532a9f5.
Implemented transactional IndexedDB primary, read-only legacy localStorage fallback when no primary, and explicit quota/error handling. Save schema unchanged. Failed transaction does not silently replace a previously saved campaign or report success. Legacy bytes retained. A missing IndexedDB implementation uses the existing limited localStorage mode. UI async operations are serialized.
Native Node 24.24.0: node --test save-store.test.cjs = 7/7. A real 365-day seeded snapshot (5,612,010 bytes) round-tripped via an IndexedDB contract double, not real browser storage. Existing 26/27 native files pass; stale economy test is separately fixed in R08-03. Browser and Windows are unverified. No hosted CI.
Next: disposable-origin actual browser Save, reload, Load, legacy slot, failed overwrite and quota scenario; then backup/export and long-horizon archival work.
