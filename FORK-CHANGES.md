# Fork changes vs upstream (stoatchat/for-desktop, based on v1.7.0 e1724ed)

- **Instance picker**: first-launch "Connect to Stoat" page (Stoat Official button
  or custom URL validated against `/.well-known/stoat`), plus tray "Change
  server..." to switch anytime. Choice persists in config as `instanceUrl`.
  `--force-server` still overrides everything. No changes to the web client.
- **Dropped** upstream-only release automation (release-please, update webhook)
  that requires maintainer secrets.
- **CI**: package builds now upload as workflow artifacts (upstream build step
  was validation-only and threw its output away). Build matrix includes
  `ubuntu-latest`, so a Linux package is published alongside Windows/macOS.
- **Releases**: pushing a `v*` tag publishes a GitHub Release with renamed
  Windows/Linux/macOS zips, so non-technical family members get permanent,
  no-login download links (Actions artifacts require a GitHub login).
