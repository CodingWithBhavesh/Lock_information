# Notes Locker

No registration. Use the same email and password to reopen a note. Different passwords under one email select different notes. Email is an identifier, not proof of ownership. There is no password recovery. Never reuse an account password. Notes are not end-to-end encrypted.

## Development

Use Node 22.12+ or 24. Run npm ci, npm test, npm start and npm run build. Vite serves the app locally. The default connection targets the original project. Set both VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env.local for a separate environment. Only use a public browser key. Use synthetic notes for testing.

## Coordinated rollout

The previous client cannot use the upgraded schema. Schedule the site and database switch together. Before switching, back up the original database securely, restrict access to backups and test restoration. Run db/locker.sql once in one transaction against the original schema. For a dry run use BEGIN, the migration, db/check.sql and ROLLBACK in one session. Never run the test outside a rolled-back transaction. After migration test db/check.sql separately inside BEGIN and ROLLBACK. Publish dist via npm run deploy to gh-pages. Check the deployed subpath and caches. If needed, unregister old Firebase workers for this app. Rotate the former Abstract key separately. Removing code does not erase Git history.

The migration locks down email and the old notes table. It preserves legacy username records without offering username access. notes1 is outside this app. Check its permissions separately. Only email passwords are migrated to bcrypt. Old short passwords remain usable. Protect the endpoint with additional network-level abuse controls before broad use. The shared limit of 15 operations per address per five minutes and 20 notes per address can cause temporary denial of access or creation. Avoid logging RPC bodies. Browser state retains credentials until locked. Auto-lock pauses for unsaved edits.

## Rollback

Before commit, SQL ROLLBACK cancels the migration. After commit, use a compatible frontend or fix forward. Reverting only Git will not restore old access. Hashes cannot be reversed. If restoring a restricted backup, reconcile newer writes first and keep direct browser table access blocked.
