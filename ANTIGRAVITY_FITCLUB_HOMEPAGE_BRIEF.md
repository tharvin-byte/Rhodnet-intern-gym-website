# Antigravity Build Brief — FitClub Public Homepage

## Goal

Implement the public-facing **FitClub gym homepage** using the exact section order and structure defined below. Treat this document as the approved layout specification. Build the actual responsive website in the existing project; do not return only a mockup, screenshot, or implementation plan.

The visual direction should feel like a premium modern gym brand: dark charcoal/black surfaces, bright lime-green accents, strong typography, high-quality gym photography, generous spacing, subtle borders, and polished motion. Keep the result clear and conversion-focused rather than cluttered.

## First: inspect the existing project

1. Inspect the repository, current framework, installed dependencies, routes, styling conventions, assets, and existing components before editing anything.
2. Reuse the current stack and preserve existing working functionality. Do not replace the app with a new starter template without a compelling technical reason.
3. If the project already contains FitClub logo files, brand colours, photographs, fonts, or design tokens, use those. Do not fabricate a new logo if an approved asset already exists.
4. If no brand assets are available, create a clean text-based FitClub wordmark and use clearly identified image placeholders or suitable licensed/approved imagery.
5. Implement the public homepage first. Do not build the authenticated member, trainer, or owner portals as part of this task.

## Approved navigation

The header and footer must use **exactly these four primary navigation tabs**:

- Home
- Transformations
- Experience
- Plans

Do not add About Us, Services, or Contact Us as additional header tabs. The About Us content belongs within the homepage. Contact actions should be buttons or footer links, not extra primary navigation tabs.

### Header behaviour

- Logo/wordmark on the left.
- Four navigation links on the right or centre-right on desktop.
- Use a clear active/hover state.
- Header may be sticky, but it must not consume excessive vertical space.
- Clicking Home scrolls to the hero/home section.
- Clicking Transformations scrolls to the Transformations section.
- Clicking Experience scrolls to the Experience section.
- Clicking Plans scrolls to the Membership Plans section.
- Use smooth anchor scrolling while respecting `prefers-reduced-motion`.
- If the header is sticky, use scroll offsets so section headings are not hidden behind it.
- On mobile, provide an accessible compact menu with the same four links.

## Approved page order and content

Implement the homepage sections in this exact order:

1. Header
2. Hero
3. About Us / Meet Your Gym, including celebrities and notable personalities who have genuinely trained at the gym
4. Transformations
5. Experience
6. Membership Plans
7. Contact / Ready to Start CTA
8. Footer

Do not add a separate Services section. Do not add a second, separate Plans section. The Membership Plans section below is the single plans section and the Plans navigation tab scrolls to it.

---

## Section 1 — Hero

### Layout

- Use a wide, two-column desktop layout.
- Left side: small eyebrow text, headline, concise supporting copy, primary contact CTA, and three short trust/benefit points.
- Right side: impactful gym photograph or short muted looping gym video, with appropriate image/video fallback.
- Stack content sensibly on mobile; avoid text overlay that makes the headline hard to read.

### Suggested copy

Eyebrow: `PERSONAL COACHING. REAL RESULTS.`

Headline, split into two lines:

`STOP WISHING.`

`START DOING.`

Supporting copy:

`Expert coaching, personalized training and a supportive community that helps you become stronger.`

Primary CTA: `Contact Us →`

Three concise trust points:

- Expert Coaching
- Modern Equipment
- Real Results

The CTA should open the existing contact/enquiry flow if one exists. Otherwise link to the Contact CTA section or open a simple contact/enquiry form. Do not make the button decorative or leave it without an action.

## Section 2 — About Us / Meet Your Gym

### Layout

- Section label: `ABOUT US`
- Main heading: `MORE THAN A GYM. A PLACE WHERE RESULTS ARE BUILT.`
- Brief introduction to the gym, its history, facilities, coaching philosophy and community.
- A row/grid of four featured cards for celebrities, athletes, performers, or other notable personalities who have genuinely trained at this gym.
- Each card contains a photograph, name, and profession or relevant short descriptor.
- Include a secondary CTA: `Explore Our Gym →` which can open a gym/facilities detail view or link to the relevant existing section/page.

### Image and endorsement integrity

- Use only authentic photos and verified names for people who have actually trained at the gym and whose images may legally be published.
- Do not invent celebrity visits, fake client relationships, fabricated endorsements, or unsupported claims.
- If genuine approved assets have not been supplied, build the cards with neutral placeholders clearly marked for later replacement. Do not use random celebrity photos as though they are FitClub customers.
- Do not imply that a visitor endorses the gym unless an endorsement has actually been authorized.
- Keep image crops consistent and preserve faces where possible.

Suggested gym benefit points, only if true for the gym:

- Modern Equipment
- Personal Coaching
- Group Classes & Community
- Clean & Safe Environment

## Section 3 — Transformations

### Layout

- Section heading: `TRANSFORMATIONS`
- Main heading: `REAL PEOPLE. REAL JOURNEYS. REAL RESULTS.`
- Supporting line: `Explore member journeys and the effort behind their progress.`
- Filter chips:
  - All
  - Weight Loss
  - Muscle Gain
  - Strength
  - Fitness
- Four transformation cards in the desktop first view, with responsive wrapping or a horizontally scrollable accessible carousel where appropriate.
- Each card can include an authorized before/after image, a short verified result or story label, and a member label/name only if consent is available.
- Add CTA: `Explore All Transformations →`.

### Interaction

- Filter chips must actually filter the visible cards based on their categories.
- If a carousel is used, provide accessible previous/next controls and keyboard support.
- Avoid auto-advancing carousels that move too quickly or interfere with reading.
- Do not fabricate weight-loss amounts, body measurements, timelines, medical outcomes, or testimonials. Use placeholders if real member stories and consent are not available.
- Include a respectful disclaimer where appropriate that results vary by individual.

## Section 4 — Experience

### Layout

- Section label: `EXPERIENCE`
- Heading: `THE FITCLUB EXPERIENCE`
- Filter tabs:
  - All
  - Videos
  - Images
  - Member Stories
- A row of four cards in the desktop layout. Cards can show video thumbnails, gym/member photos, or approved member stories.
- Video cards should show a visible play icon.
- Each card has a brief title or testimonial excerpt and an appropriate label.
- Use previous/next controls if carousel treatment is selected.

### Interaction and content integrity

- Tabs must filter the actual card collection.
- Video playback must work when video assets exist; otherwise make the card open a clearly labelled placeholder or detail surface, not a fake player.
- Only publish approved testimonials and identifiable member photos with appropriate consent.
- Never fabricate reviews or attribute invented quotes to real people.
- Ensure carousel controls work on touch, mouse and keyboard.

## Section 5 — Membership Plans

This is the only Plans section on the homepage and the target of the Plans navigation tab.

### Layout

- Section heading: `MEMBERSHIP PLANS`
- Main heading: `CHOOSE THE PLAN THAT FITS YOUR GOALS`
- Supporting line: `Flexible options for different fitness needs.`
- Three side-by-side plan cards on desktop; stack cards on small screens.

### Plan cards

**Basic Plan**
- Gym access
- Equipment use
- Standard access
- CTA: `View Plan`

**Premium Plan**
- Gym access
- Custom workouts
- Progress reviews
- Coach support
- CTA: `View Plan`
- May use a restrained `MOST POPULAR` label if it is genuinely the preferred or promoted plan.

**Elite Plan**
- Premium access
- Dedicated coach
- Fitness reviews
- Custom training
- CTA: `View Plan`

Under the cards, include:

`Compare Membership Plans →`

### Plan integrity

- Do not invent plan prices, contract terms, facilities, benefits, fees, or availability.
- If the owner has not provided real prices or terms, use non-public placeholders during development and mark them clearly for configuration. Do not publish fabricated prices in a production build.
- Plan CTAs should open a plan-detail view or the existing enquiry/join flow.
- Keep cards aligned: consistent heading area, feature-list spacing, and CTA placement.
- Emphasize one card subtly, not with excessive glows or oversized styling.

## Section 6 — Contact / Ready to Start CTA

### Layout

Use a visually distinct but consistent call-to-action area after Membership Plans.

Heading:

`READY TO START?`

`YOUR FITNESS JOURNEY STARTS HERE.`

Supporting copy:

`Have questions about membership or training? Talk to our team to find the right starting point.`

CTA: `Contact Our Team →`

- Link to the existing contact/enquiry process, contact section, or a functional contact form.
- If a form is implemented, validate inputs and display confirmation only after the submission is accepted.
- Do not invent phone numbers, email addresses, location or opening hours.

## Section 7 — Footer

Include:

- FitClub logo/wordmark.
- Home
- Transformations
- Experience
- Plans
- Social links for Instagram, Facebook and YouTube only if the correct URLs are available.
- Privacy Policy
- Terms of Service
- Contact
- Copyright notice.

Keep the four primary navigation labels consistent with the header. Contact and legal links may exist in the footer without becoming primary navigation tabs.

Do not invent social URLs or legal text as if they are the gym's approved policies. If these are not provided, use configuration placeholders and flag them for completion.

---

## Visual design system

### Overall look

- Premium contemporary gym brand.
- Dark charcoal/near-black background, white/off-white typography, and restrained lime-green accent.
- Strong headline typography and clear section headings.
- High-quality, relevant gym photography.
- Generous whitespace and consistent content width.
- Rounded cards and buttons used consistently, not excessively.
- Fine borders and subtle gradients only where they improve hierarchy.
- Avoid generic admin-dashboard UI, cluttered card grids, too many decorative effects, or a neon glow on every element.

### Typography

- Use a strong display face for hero/section headings and a highly readable body face.
- Use consistent line heights, heading scale, and spacing.
- Avoid excessively small copy or long all-uppercase paragraphs.
- Keep long headings readable on mobile with sensible line breaks.

### Layout and spacing

- Use a consistent max-width container across sections.
- Use consistent horizontal page padding and vertical section spacing.
- Align card edges, headings, filters, imagery and CTA baselines carefully.
- Alternate image/text composition where appropriate to maintain visual rhythm.
- Transformation, testimonial and plan cards should follow a consistent grid system.
- Avoid horizontal overflow at every supported screen size.

## Motion and animations

Add polished, purposeful motion. The motion should improve the experience and feel smooth—not distract from the content.

### Required motion behaviours

1. **Initial hero entrance:** headline, supporting text, CTA, benefit points and hero image enter with a subtle staggered fade/slide. Keep the total sequence quick and avoid delaying the CTA.
2. **Scroll reveals:** use subtle fade-up/opacity/transform transitions for section headings, image blocks and cards as they enter the viewport. Use Intersection Observer or the project's existing animation system; reveal each section at most once unless a deliberate interaction requires otherwise.
3. **Card hover:** apply a restrained lift, border/accent shift, and small image zoom for desktop pointer devices. Disable large hover effects on touch devices.
4. **Navigation:** smooth anchor scrolling, active/hover states and a concise mobile-menu transition.
5. **Filter changes:** animate transformation and experience card filtering subtly without layout jumps or loss of keyboard focus.
6. **Plan cards:** subtle hover lift and button state transitions; do not make cards continuously pulse.
7. **Buttons:** add clear hover, pressed and focus states with a short transition.
8. **Image treatment:** use a restrained reveal or zoom, ensuring text readability and no distortion.

### Motion rules

- Respect `prefers-reduced-motion`. When reduced motion is enabled, remove nonessential scroll reveals, parallax, large transforms, and smooth scrolling.
- Use opacity and transform for animations where possible to preserve performance.
- Avoid scroll-jacking, forced horizontal scrolling, fast flashing, continuous spinning, distracting parallax, and animations that block interactions.
- Do not delay content visibility until an animation finishes. Content must remain accessible if JavaScript or animation fails.
- Keep transitions short and consistent, normally around 160–450 ms depending on the interaction.
- Avoid adding an animation dependency if the existing stack already has an appropriate solution.

## Responsive requirements

Check and refine the layout at representative sizes:

- Small mobile: 320–375 px.
- Standard mobile: 390–430 px.
- Tablet: around 768 px.
- Laptop: around 1366 px.
- Desktop: 1440 px and above.

On mobile:

- Header becomes a compact menu with the same four tabs.
- Hero becomes a clean vertical layout.
- About/celebrity, transformation, experience, and plan content stack or use a well-behaved horizontal carousel.
- Make all filter chips usable without clipping.
- Ensure buttons and inputs have comfortable touch targets.
- Avoid text overlays on important image areas.
- Ensure the footer does not become a crowded list.

## Accessibility

- Use semantic elements and logical heading hierarchy.
- Give links, icon buttons, carousels, and media controls accessible names.
- Ensure keyboard access to navigation, filters, dialogs, and carousels.
- Maintain visible focus states and sufficient contrast.
- Do not use colour alone to convey status.
- Add meaningful alt text for informative images; decorative images should have empty alt text.
- Provide captions or transcripts where appropriate for meaningful video content.
- Respect reduced-motion preferences.

## Performance and implementation quality

- Optimize and appropriately size images; avoid loading full-resolution images unnecessarily.
- Lazy-load below-the-fold images where appropriate. Do not lazy-load the main hero image if that would harm the initial visual load.
- Reserve image aspect ratios to avoid layout shift.
- Use video only where it materially improves the hero; ensure a poster/fallback image is available and autoplay is muted if used.
- Use clean reusable components consistent with the current project.
- Keep content data separate enough that actual gym copy, imagery, social links and plan details can be updated without rewriting the layout.
- Avoid adding unnecessary dependencies.
- Do not break existing routes or unrelated functionality.

## Implementation and testing checklist

Before declaring the task complete:

1. Inspect the current codebase and available assets.
2. Implement the entire homepage in the approved order.
3. Verify all four header navigation links scroll to the right sections.
4. Verify the Plans navigation targets the single Membership Plans section.
5. Verify transformation filters and experience filters actually work.
6. Verify carousel previous/next controls if used.
7. Verify all CTA buttons have working destinations or real form behaviour.
8. Verify no fake celebrity claims, member testimonials, transformation statistics, prices, contact details, or social URLs are published.
9. Test responsive layouts at mobile, tablet and desktop widths.
10. Test keyboard navigation, focus states, and reduced-motion behaviour.
11. Run the project's relevant lint, type-check, test and build commands.
12. Check the browser console for significant errors and fix them.
13. Preserve unrelated project work and inspect the final diff.
14. Provide a concise final report listing the implemented sections, the motion effects, the tests run, and any assets or real gym details still needed.

## Definition of done

The task is complete when the actual responsive FitClub homepage is implemented in the existing project, all agreed sections are in the correct order, the header has only Home / Transformations / Experience / Plans, motion is polished and accessible, all controls work, and any missing real gym content is clearly identified rather than fabricated.

**Start by inspecting the existing project, then build, run, test, and refine the homepage. Do not stop at a proposal or screenshot.**
