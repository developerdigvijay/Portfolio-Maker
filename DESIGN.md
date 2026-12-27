# Portfolio Maker design notes

## Review of the supplied desktop screenshots

The biggest credibility problem was the changing example. Visitors saw a product designer on the home page, then a cartoon developer with different work and typography under the same name on the account pages. That makes the examples look like unrelated placeholder content. The screenshots cannot establish whether AI was used.

| Category | Original score | Main evidence |
| --- | --- | --- |
| Visual hierarchy | 6/10 | The hero headline dominated the explanation. Save, preview and print competed in the editor. |
| Typography | 6/10 | Crowded headline letters and tiny, widely spaced step labels made the two ends of the type scale uncomfortable. |
| Colour palette | 7/10 | The primary button changed from vermilion to black between starting and choosing a template. |
| Spacing and alignment | 5/10 | The photo controls pushed the email row down and left a hole under the name. |
| Layout composition | 6/10 | The gallery introduction sat across the page from its title. The process list left most of the left column unused. |
| Originality | 7/10 | The folder conveyed the product. Generic sample data and stock form controls diluted that identity. |
| Consistency | 5/10 | The Minimal sample changed portrait, content, accent and skills treatment between screens. |
| User experience | 6/10 | A restored photo appeared alongside “No file chosen.” A sparse draft provided little guidance. |
| Responsive design | Unscored | The supplied captures show desktop layouts only. Narrow screens were checked separately after implementation. |
| Professional appearance | 6/10 | The inconsistent examples, native file picker and oversized dialog controls made the interface look unfinished. |

### Changes in order of visual impact

| Location | Problem and consequence | Implemented change |
| --- | --- | --- |
| Login, registration and editor template picker | The small, outdated screenshots made it difficult to verify a template choice. | Regenerated all three thumbnails from the same sample as the gallery. The account preview has 5% padding and a 1.2 aspect ratio. |
| Home hero | Dense letter spacing and a very large title pushed the explanation and actions down. | Capped the title at 7.5rem with 1.03 line height and −0.016em tracking. Kept the original folder. |
| Home template chooser | The remote caption and subtle selected rule made comparison slower. | Grouped the title, descriptions and actions in one column. Added a check for desktop selection and a 3px underline for mobile. The selected action uses the same #bf3214 as the hero. |
| Editor, Personal details | The filename reflected the browser input even when a saved photo was present. Separate rows disrupted field alignment. | Replaced the visible filename with Add photo or a thumbnail and Replace, Adjust and Remove controls. The picker retains a native file input and keyboard focus. Controls are at least 44px high. |
| Editor, navigation and fields | Tall bars, loose rows and repeated controls left little room for editing. | Reduced the desktop header to 64px, capped the rail at 212px, made Save now secondary and grouped file and reset actions. |
| Editor, live preview | A contact-only preview looked truncated. Adding invented entries could misrepresent the actual export. | Added a project shortcut outside the document for drafts without projects or experience. It stays out of print, full preview and downloaded HTML. |
| How it works and footer | Three long rows concentrated on the right made the lower page unnecessarily tall. | Arranged the three steps across the desktop grid and stacked them on phones. Reduced footer padding to 2.5–4rem. |
| Account forms | The password recovery link occupied a separate row. Field feedback competed with the visibility toggle. | Paired recovery with the password label, kept 48px inputs and reduced validation decoration. |
| Files dialog | A bordered Close button competed with download actions. General status styling made failures appear green. | Used a labelled 44px close control, differentiated error and success messages and stacked actions at 390px and below. |
| Editor, Templates section | A literal backslash and letter n appeared before the layout heading. | Removed the stray text from the markup. |

The desktop captures do not establish keyboard behavior, accessibility with assistive technology, persistence, print output, loading speed or cross-browser support. The gray circle at the top of several captures has no matching app control. Test text, uploaded photos and partial drafts belong to the author and are preserved. Registration links to the [approved terms](terms.html) in a new tab to preserve form entries.

## Why the site changed

The first screen asked people to read a slogan, inspect a small mock browser and interpret a strip of steps at the same time. Its dark surfaces, bright mint highlights and repeated frames gave similar weight to unrelated choices. On phones the document shrank until the text was hard to read. Different icon treatments, tight heading spacing and low-contrast field boundaries made the editor harder to scan. The moving stacks of sample images repeated on account pages without showing which design people had selected.

The first action is now to create a portfolio. Visitors who want to compare layouts can switch the same example between three designs, inspect the full document, then carry the choice into sign-up. The editor separates writing from the finished page.

## Art directions considered

| Direction | Type and color | Composition and images | Interaction and emphasis |
| --- | --- | --- | --- |
| Print studio | Newsreader, Geist and small monospaced numbers. Warm white, ink and vermilion. | A large two-line title sits opposite a folder holding monochrome prints. A ruled template index sits beside one document. | A single primary action, a direct layout switch and an explicit full preview. The folded mark repeats on the folder. |
| Gallery catalogue | Condensed sans headings, a neutral text face, white, charcoal and olive. | A large project photograph leads a vertical exhibition index with numbered captions and flush edges. | Each caption changes the featured image. Best when a curated project archive is the main attraction. |
| Drafting desk | Compact grotesque headings, monospaced labels, graphite, stone and safety orange. | A precise work grid prioritizes the live page. Images stay inside the working document. | Inline controls and keyboard movement prioritize repeat editing. Most useful after a draft exists. |

Print studio gives first-time applicants a concrete picture of what they can take away. It also fits the material already in the product, including the PDF, downloadable web page and editable draft. The illustration is decorative. All decisions and instructions remain accessible as text.

## Design system

The interface uses the tokens in [shared.css](assets/css/shared.css). The export renderer in [templates.css](assets/css/templates.css) uses portable system fonts and independent palette variables so standalone downloads work offline.

| Role | Usage |
| --- | --- |
| Surface | Paper #f8f7f2 for pages, sheet #fffefa for inputs, desk #e9e7df around documents |
| Text | Ink #20211d and secondary #5d5f56. Fine dividers use #cfcec5. Interactive boundaries use #828579. |
| Actions | Vermilion #bf3214, dark red #a32810 on hover, pale #fbe9e0 for selected controls. Orange #f4532c belongs to the illustration. |
| States | Keyboard focus gets a 3px outline, or 2px on text fields. Selected controls have a rule, check or underline plus an accessible state. Save, warning and error states include text. Disabled buttons lose emphasis. |
| Typography | 12px captions, 14px labels, 16px body, 16.8–19px introductions, 37.6–56px section titles and fluid display type up to 120px at the default browser size |
| Spacing | 4, 8, 12, 16, 24, 32 and 48px steps. Major desktop sections use 56–80px. |
| Geometry | 12 columns within 83rem, fluid outer margins and 16–32px column gaps. Controls use a 5px radius. Sheets have square corners. |
| Motion | Color transitions last 140ms with cubic-bezier(.2,.7,.3,1). Reduced motion removes transitions and smooth scrolling. |

### Responsive behavior

- At 1220px and below the editor rail becomes horizontal. Bootstrap collapses the main navigation below 992px.
- At 1090px and below the homepage uses a short sample with a full preview link. Below 900px the editor gives writing and preview separate views.
- At 740px and below the homepage stacks. The editor adds a native section selector and keeps the keyboard-accessible section buttons.
- At 575px and below the editor keeps the folded mark and the two primary controls in the header.
- The personal fields stack when their own panel is 475px wide or narrower. The document changes to a single column when its container is 530px wide or narrower. Printing uses independent A4 rules.

## Visual checks

Inspect the home page, template chooser, account controls and editor at 375, 768, 1024, 1440 and 1920 CSS pixels. Check the 320px edge case, keyboard entry, narrow menu, full preview, disabled states and long user data. Confirm that each design survives a round trip through autosave, profile, PDF and offline HTML. Run `npm run check` for the project's automated checks.

The local Chromium review caught crowded display letters, an unreadably small sample, a clipped file input, a cropped mobile preview and controls that blended into their background. The revised action color gives white text a 5.70 to 1 contrast ratio. Field boundaries reach at least 3 to 1 on the paper, sheet and desk surfaces.

## Assets

[Newsreader](https://fontsource.org/fonts/newsreader) and [Geist](https://fontsource.org/fonts/geist) are served locally as variable WOFF2 fonts. Both SIL Open Font License files are included in [assets/fonts](assets/fonts). The folded mark and folder are SVG, HTML and CSS. [Architecture](https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=800&q=85) and [portrait](https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=360&q=85) are local copies from Unsplash, used under the [Unsplash license](https://unsplash.com/license). Avery Patel and the sample work are fictional examples. The template thumbnails are screenshots of the three rendered sample pages.
