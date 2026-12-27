# Portfolio Maker

Build a portfolio, save a draft to your account and print it or save it as a PDF. Choose **Create my portfolio** to start editing, or open a sample and select **Use template**. Your selection follows you through login or registration. If your saved draft uses another design, you can keep it or switch without retyping your details.

## Run locally

1. Install Node.js 22 or later and make sure a local or hosted MongoDB database is reachable.
2. Run `npm ci` from the project root.
3. For a new setup, copy `.env.example` to `.env`. Keep any existing `.env` file. Set `DB_URI` to the database connection string and set `SESSION_SECRET` to the output of the following command.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

4. Run `npm start` and open [Portfolio Maker](http://localhost:3000). The server waits for MongoDB before listening. Use `npm run dev` to restart when server files change.

Keep `.env` private. Hosting platforms may supply the same variables directly. Host values take precedence. Changing the session secret signs users out.

| Setting | Purpose |
| --- | --- |
| `DB_URI` | MongoDB database for users, drafts and sessions |
| `SESSION_SECRET` | Random session signing secret, unique per deployment |
| `PORT` | Optional port, defaults to 3000 |
| `APP_URL` | Website origin for emailed links, HTTPS outside local development |
| `SMTP_URL` | SMTP connection URL with URL-encoded credentials |
| `MAIL_FROM` | Verified sender address |

Password recovery needs all three email settings. Without them the app still starts and reports that recovery is unavailable. Reset links work once for 15 minutes. The server limits requests to one email per account per minute.

## Editing and saving

- Each account has one draft. Changes save automatically after a short pause. The editor saves pending changes before opening Home or Profile or signing out. If saving fails, the editor stays open. Use **Retry** in the editor or full preview. Check the save message before closing the tab. If another tab has saved or reset the draft, autosave pauses. Choose **Review** to compare the differences. You can keep editing locally with **Decide later** or choose one whole version. Keeping **This tab** replaces the reviewed draft. Keeping **Saved draft** discards local edits and reloads the latest version.
- **Profile** lets you reopen your draft, edit your display name, change your password or delete your account. Account deletion also removes the draft.
- Use the up and down arrows to order entries in Education, Work experience, Projects and Certifications. The preview and PDF follow that order. **Undo** restores the last removal in each section until you remove another entry there, reset the portfolio or leave the editor.
- In Education or Work experience, select **I currently study here** or **I currently work here** to show **Present** in place of the end month. Unchecking restores the previous month while the editor is open. Once saved, only **Present** is retained for ongoing entries. A blank end month stays blank.
- In **Skills**, type or paste a comma-separated list or one skill per line. Repeated names appear once, with the first spelling kept. The arrows and remove buttons update the text and preview together. **Undo** restores the text before the last move or removal until you edit the list again, reset or leave the editor.
- Valid email addresses and phone numbers become clickable in previews and supported PDF viewers. Sample contact details stay plain text. LinkedIn, GitHub and project links can omit the https:// prefix. The preview uses HTTPS for those links and keeps your typed text in the draft.
- You can preview your work at any time. Printing requires a name and email. If **Print / PDF** flags any fields, use **Next issue** to move between them. Section counts update as you edit. Empty optional sections stay out of the PDF.
- The editor centers the photo by default. Click **Adjust photo** to zoom and reposition it by dragging or using the arrow keys. **Apply crop** updates the preview and saves only the 360 × 360 JPEG. The original stays in the tab until you reload, leave, remove or replace the photo. After a reload, select the original again to recover areas outside the saved crop. Each draft request is limited to 1 MB. **Reset** clears the saved draft after confirmation.
- Choose Minimal, Professional or Modern. Select a color palette in **Templates** or in the preview toolbar. Colors follow your draft across layouts, the profile preview and PDF export. **Original** returns to the current layout’s default colors.
- In **Templates**, select a font and arrange sections with the arrows. A custom order puts all six sections in the main column. The eye hides a section without deleting its content. Hidden sections stay in your draft and are skipped during export validation. **Restore order and show all** returns to the template layout.
- Use **Print / Save as PDF** and select the browser’s PDF destination. Print styles target A4. Longer entries can continue across pages. Check page breaks before saving.

## Portfolio files

Open **Files** from the editor navigation or **Portfolio files** below any step. **Download HTML** makes an offline page with the visible sections, photo and contact details. It embeds styles and omits the account, scripts, hidden content and external icon fonts. Links still need their usual apps or an internet connection.

**Save backup** downloads an editable JSON copy, including hidden sections. Keep it private. **Open backup** checks a version 1 backup up to 1 MB, shows a summary and asks before replacing your account draft. Save the current draft as a backup first if you want to keep both. Imports support up to 500 entries per group and 1,000 skill fields.

## Hosting and operations

For the existing Vercel project, follow the [preview deployment steps](RELEASE.md#vercel-preview). The Vercel build copies public files into `dist/` and routes the account pages, API and readiness check through one Node function. Local development still uses `npm start`.

See the [release checklist](RELEASE.md) for production configuration, browser tests and rollback. Use `GET /healthz` to check database readiness. Production enables HTTPS-only session cookies. Set `TRUST_PROXY=1` only behind one trusted reverse proxy.

## Checks

Run `npm run check` to check startup syntax and run the Node tests. `npm test` runs just the tests. The app serves static HTML, CSS and JavaScript directly, with no separate bundling step. The Node tests use in-memory data and do not contact MongoDB or send email. Browser checks use a separate test database.

For visual checks, test the homepage, authentication pages, editor, profile and design samples at 320, 390 and 1440 pixels. Verify that a saved draft survives a reload, preview all three designs with long links, and print both short and multi-page examples. Bootstrap and Font Awesome normally load from CDNs.

## Code map

- `server.js` connects to MongoDB. `config.js` reads and validates settings.
- `app.js` creates the Express app and handles authentication and sessions. `public-files.js` lists the files and folders available to browsers.
- `assets/js/draft-format.js` validates both server drafts and imported backups.
- `drafts.js`, `profile.js` and `recovery.js` handle their respective account operations.
- `assets/js/` contains browser behavior. The editor and standalone examples in `templates/` both use `assets/js/templates.js`.
- `assets/css/` contains shared, home, account, editor, template and print styles.
- `test/` covers accounts, drafts, recovery, file access, configuration and frontend references.

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

This project is licensed under the MIT License.
