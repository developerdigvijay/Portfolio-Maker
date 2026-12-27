# Release checklist

## Vercel preview

1. Open the existing Portfolio Maker project in Vercel and check **Settings → Git**. The linked repository should be `developerdigvijay/Portfolio-Maker`. Leave the production branch unchanged. Use the `preview/vercel-backend` deployment for testing.
2. Use the repository root as the project root. The committed `vercel.json` selects the Other preset, builds with `node scripts/build-static.js` and serves `dist/`. Remove conflicting manual overrides. Use Node.js 22 or 24. Never publish the entire repository as a static folder. `api/backend.js` handles the protected HTML, API and health routes.
3. Use a dedicated test database. In **Storage**, connect a free MongoDB Atlas database to Preview. The [Atlas integration](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/) can supply `MONGODB_URI` and may change the Atlas IP access list. Review the network permission before accepting. Alternatively, set `DB_URI` to a hosted connection string with its database name. Use only one of these variables, since `DB_URI` takes precedence. A localhost URI cannot reach your computer from Vercel.
4. In **Settings → Environment Variables**, select Preview and scope to the preview branch where available. Add a private `SESSION_SECRET`. Generate a fresh value locally with the command in the [README](README.md). Keep it stable across deployments of that environment. Never commit this value or the database URI. The function handles proxy trust and secure cookies. No `PORT` setting is needed.
5. To test recovery, also set `APP_URL` to the stable HTTPS preview origin, `SMTP_URL` to your provider's authenticated SMTP URL on port 465 or 587 and `MAIL_FROM` to a verified sender. Use a test inbox. Without these settings the app runs with recovery disabled. Vercel's [waitUntil](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package#waituntil) keeps the mail task active after the response, subject to the function timeout.
6. In **Deployments**, [redeploy after changing the environment](https://vercel.com/docs/environment-variables/managing-environment-variables). Open the preview while signed in to Vercel. Check `/healthz` for HTTP 200 and `{"ready":true}`, and `/api/user` for HTTP 200 and `{"authenticated":false}` before logging in. Sign up with a test account, save a project, reload and sign back in. Verify one reset email at the test inbox.

If those routes return 404, check the deployment branch, root directory, build output and function list. A 503 calls for checking the function logs, database connectivity and environment variables. Keep preview credentials separate from production. A production release requires a separate decision and production settings.

## Prepare the application

1. Use Node.js 22 or later with the committed package lock. Run `npm ci` and `npm run check` in a clean checkout. Standalone Node hosting needs no build step.
2. Set `DB_URI`, `SESSION_SECRET` and the platform's `PORT` in the service environment. Keep the signing secret stable across instances and restarts. Select the intended MongoDB database and verify that a restorable backup exists before changing a live service.
3. Set `NODE_ENV=production` for a public HTTPS deployment. This enables Secure session cookies. The Node server speaks HTTP internally, so terminate TLS at the service boundary. If one trusted proxy sits in front of the app, isolate the Node port, set `TRUST_PROXY=1`, preserve the public Host header, and have that proxy overwrite X-Forwarded-Proto with the public scheme. Leave the setting unset for local HTTP development.
4. Open the [approved terms](terms.html) from registration and confirm the original tab keeps its form data. To enable email recovery, set all three mail variables described in the README and test delivery to an account you control.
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
