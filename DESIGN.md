# Portfolio Maker design notes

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
| States | Keyboard focus gets a 3px outline. Selected controls have a rule, check or underline plus an accessible state. Save, warning and error states include text. Disabled buttons lose emphasis. |
| Typography | 12px captions, 14px labels, 16px body, 16.8–20px introductions, 36.8–64px section titles and fluid display type up to 137.6px at the default browser size |
| Spacing | 4, 8, 12, 16, 24, 32 and 48px steps. Major sections use 56–100px. |
| Geometry | 12 columns within 83rem, fluid outer margins and 16–32px column gaps. Controls use a 5px radius. Sheets have square corners. |
| Motion | Color transitions last 140ms with cubic-bezier(.2,.7,.3,1). Reduced motion removes transitions and smooth scrolling. |

### Responsive behavior

- At 1150px and below the editor rail becomes horizontal. Bootstrap collapses the main navigation below 992px.
- Below 900px the editor gives writing and preview separate views. The homepage uses a short sample with a full preview link.
- At 740px and below the homepage stacks. The editor adds a native section selector and keeps the keyboard-accessible section buttons.
- At 575px and below the editor keeps the folded mark and the two primary controls in the header.
- The personal fields stack when their own panel is 475px wide or narrower. The document changes to a single column when its container is 530px wide or narrower. Printing uses independent A4 rules.

## Visual checks

Inspect the home page, template chooser, account controls and editor at 375, 768, 1024, 1440 and 1920 CSS pixels. Check the 320px edge case, keyboard entry, narrow menu, full preview, disabled states and long user data. Confirm that each design survives a round trip through autosave, profile, PDF and offline HTML. Run `npm run check` for the project's automated checks.

The local Chromium review caught crowded display letters, an unreadably small sample, a clipped file input, a cropped mobile preview and controls that blended into their background. The revised action color gives white text a 5.70 to 1 contrast ratio. Field boundaries reach at least 3 to 1 on the paper, sheet and desk surfaces.

## Assets

[Newsreader](https://fontsource.org/fonts/newsreader) and [Geist](https://fontsource.org/fonts/geist) are served locally as variable WOFF2 fonts. Both SIL Open Font License files are included in [assets/fonts](assets/fonts). The folded mark and folder are SVG, HTML and CSS. [Architecture](https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=800&q=85) and [portrait](https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=360&q=85) are local copies from Unsplash, used under the [Unsplash license](https://unsplash.com/license). Avery Patel and the sample work are fictional examples. The template thumbnails are screenshots of the three rendered sample pages.
