---
'@finos/legend-application-marketplace': patch
---

Mobile layout for the home page and the cards, behind `TEMPORARY__enableResponsiveLayout`. Nothing changes while the option is off. When it is on:

- on touch screens, cards with a more info panel (data product, data API and intelligence catalog cards) show a 44px toggle in the bottom-right corner, a white chevron on a dark chip, named "Details for" and the card's name with `aria-expanded` and `aria-controls`; it opens and closes the panel, hovering no longer opens it, moving focus into the panel opens it, a tap outside the card still closes it, and the card no longer lifts when tapped
- on touch screens, the card details toggle shows a focus outline in the theme's link colour when reached from the keyboard
- on touch screens, the data product card's info button is 44px, fully opaque and moves to the bottom-left corner of the panel, clear of the toggle
- below 600px, the data product card's info popover fits the screen width instead of keeping its 40rem minimum width
- on touch screens, the home carousel does not autoplay, and each page bullet gets a 44px tap area
- the home carousel uses Swiper's accessibility and keyboard modules: its page bullets are focusable buttons named "Go to slide n", its slides are labelled groups, and the arrow keys change slides
- on touch screens, the home banner close button is 44px
- below 900px, the home search block drops its 60vh minimum height, the search bar and the logo fit the screen width, and each carousel slide shows a section's cards two per row and takes the height of its own section; below 600px each slide shows one card, the title names that card's section, the pagination shows at most five bullets at a time, and resizing across 600px or 900px returns the carousel to its first slide
