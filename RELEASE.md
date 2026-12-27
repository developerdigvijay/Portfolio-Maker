# Release checklist

## Prepare the application

1. Use Node.js 22 or later with the committed package lock. Run `npm ci` and `npm run check` in a clean checkout. There is no client build step.
2. Set `DB_URI`, `SESSION_SECRET` and the platform's `PORT` in the service environment. Keep the signing secret stable across instances and restarts. Select the intended MongoDB database and verify that a restorable backup exists before changing a live service.
3. Set `NODE_ENV=production` for a public HTTPS deployment. This enables Secure session cookies. The Node server speaks HTTP internally, so terminate TLS at the service boundary. If one trusted proxy sits in front of the app, isolate the Node port, set `TRUST_PROXY=1`, preserve the public Host header, and have that proxy overwrite X-Forwarded-Proto with the public scheme. Leave the setting unset for local HTTP development.
4. The registration form references Terms and Conditions. Supply the site's approved terms and link them from the form before opening registration to the public. Decide whether to enable email recovery. To enable it, set all three mail variables described in the README and test delivery to an account you control.
5. Run `npm start`. Use `GET /healthz` for readiness. It reports HTTP 200 while the database connection is open and HTTP 503 when unavailable. A startup configuration failure exits before the service listens. During shutdown the process stops accepting connections and allows up to 15 seconds for draining.
6. Allow the Bootstrap and Font Awesome resources referenced by the pages. If deploying behind another content policy, verify that the controls, icons and inline photo previews still load. Apply request limits for authentication at the service edge.

## Verify in staging

Use a disposable account and isolated database. Never copy real user records to test fixtures.

- Check the home page, three sample pages, registration, login, recovery, editor and profile at narrow phone, landscape, tablet and desktop sizes. Tab to the skip link. Navigate sections with arrow keys, Home, End and Enter.
- Open a sample, create an account and confirm the chosen template follows you. Sign out and back in. Verify the signed-out editor redirects to login.
- Fill in a photo, text, skills, dates, projects and links. Test keyboard and touch controls. Verify that hidden entries remain editable, ordering survives a reload, and the profile uses the selected design.
- Open a second tab and save two different changes. Confirm comparison appears before either version can replace the other. Use a throwaway account for reset checks.
- Print a short and a long draft in each template. Check page breaks, links and color. Download a private backup and an HTML file. Open the HTML offline and verify that hidden content is absent. Check cancel and restore with the JSON file.
- Confirm HTTPS sign-in persists and the cookie has Secure, HttpOnly and SameSite=Lax. Test the actual public host, proxy and mail settings separately from local development.

## Roll back

Redeploy the previous known-good revision and its package lock with the same database and signing secret. Keep new drafts backed up before editing in an older version. Older editors may discard newer layout settings when saving. No database migration is required for this release. Recheck readiness, sign-in and reopening a draft after rollback.
