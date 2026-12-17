INFRAEVENTS WEBSITE — DEPLOY NOTES
===================================
Static site (HTML/CSS/JS). Upload the contents of this folder to the web root. No build step, no server code.

PAGES
index, about, kitchens-catering, structures-marquees, power-equipment, plumbing-utilities, logistics, projects, contact, 404

BEFORE GO-LIVE (needs client input)
1. Enquiry form: open assets/js/config.js and set "endpoint" (Formspree / Getform / own API that accepts a JSON POST).
   Until then the form validates but shows an honest "not connected" message and sends nothing.
   Optionally set email / phone / address — they appear on the Contact page only when filled in.
2. Photography: all imagery is labelled "Illustrative". Replace files in assets/img/ (same filename, .webp) with approved project photography,
   then edit the Projects page entries (project name, location, event type) and remove the "Illustrative" labels.
3. Logo: official reverse logo + IE mark are used unaltered. Full brand book (clear-space / min-size) was not supplied — please review.
4. Add canonical URL / sitemap.xml / og:image once the production domain is known.

TECH
- Fonts: Inter Tight (display) + Inter (text) — Google Fonts, self-hosted in assets/fonts (no external requests).
- Motion: GSAP + ScrollTrigger + Lenis (local copies in assets/js). All graphics, patterns, diagrams and loaders are inline SVG.
- Respects prefers-reduced-motion. Keyboard + screen-reader friendly (skip link, focus states, ARIA tabs/menu).
