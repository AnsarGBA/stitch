# Design System Strategy: The Luminous Editorial

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Ethereal Archivist."** 

This system moves beyond the standard "wedding gallery" template to create a digital experience that feels like a high-end, bespoke physical heirloom. We reject the rigid, boxed-in layouts of traditional web design in favor of **Intentional Asymmetry** and **Tonal Depth**. By utilizing overlapping elements, expansive white space, and high-contrast typography, we create an editorial rhythm that mimics a luxury fashion magazine. The goal is to make the user feel they are not just browsing a website, but turning the vellum pages of a curated wedding story.

---

## 2. Color & Texture Strategy
Our palette is rooted in light and warmth, moving away from harsh contrasts to embrace a sophisticated monochromatic-gold spectrum.

### The "No-Line" Rule
Traditional 1px solid borders are strictly prohibited for sectioning. We define boundaries through **Subtle Tonal Transitions**. 
- Use `surface-container-low` (#f6f3f2) for background sections and `surface-container-lowest` (#ffffff) for foreground cards to create a natural, "soft-edge" separation.
- Visual hierarchy is achieved by shifting between `surface` (#fcf9f8) and `surface-variant` (#e4e2e1) rather than drawing lines.

### Surface Hierarchy & Nesting
Think of the UI as physical layers of fine paper. 
- **Base Level:** `surface` (#fcf9f8).
- **Secondary Content Blocks:** `surface-container` (#f0eded).
- **Interactive Elements/Cards:** `surface-container-lowest` (#ffffff).
- **Signature Floating Panels:** Use Glassmorphism (see below).

### The "Glass & Gradient" Rule
To evoke "Champagne Gold" without feeling dated, avoid flat fills for primary actions. Use a subtle linear gradient from `primary` (#735c00) to `primary-container` (#d4af37) at a 135-degree angle. This provides a metallic "sheen" rather than a flat color block.

### Signature Textures
Apply a subtle, low-opacity (2-3%) noise or "glitter" texture overlay strictly to `primary` and `secondary` containers to mimic the sparkle of high-end stationery.

---

## 3. Typography: The Editorial Voice
Our typography pairing is a dialogue between timeless romance and modern clarity.

- **Display & Headlines (Noto Serif):** These are our "hero" moments. Use `display-lg` for impactful quotes and names. The high contrast of Noto Serif reflects the luxury of a printed invitation. Use `on-surface` (#1b1c1c) for maximum legibility, or `primary` (#735c00) for "Gold Leaf" accents.
- **Body & Titles (Manrope):** We use Manrope for its geometric purity. It balances the ornate nature of the serif. Use `body-lg` for narrative descriptions to maintain an expensive, airy feel.
- **Letter Spacing:** Increase letter-spacing on `label-md` and `label-sm` by 0.05rem to create a "breathable" luxury aesthetic.

---

## 4. Elevation & Depth
Depth in this system is a whisper, not a shout. 

### The Layering Principle
Instead of shadows, stack `surface-container-lowest` cards on `surface-container-low` backgrounds. The 16px+ (`xl`) rounded corners create the "object" feel without needing heavy drop shadows.

### Ambient Shadows
Where floating elements are required (e.g., navigation or modals), use an "Ambient Glow":
- **Shadow:** `0px 20px 40px rgba(115, 92, 0, 0.06)`
- This uses a tinted version of our `primary` color to mimic warm light reflecting off gold surfaces.

### The "Ghost Border"
If a container requires a border (e.g., image frames), use the `outline-variant` (#d0c5af) at **15% opacity**. This creates a "silk thread" boundary that is felt rather than seen.

### Glassmorphism
For navigation bars and image overlays, use:
- **Background:** `surface` at 70% opacity.
- **Backdrop-blur:** 12px to 20px.
- **Border:** 1px "Ghost Border" at 20% opacity.

---

## 5. Components

### Buttons
- **Primary:** Gradient fill (`primary` to `primary-container`), `xl` (1.5rem) rounded corners, white text.
- **Secondary:** "Ghost Border" (#d0c5af at 40%) with `primary` text. No fill.
- **Tertiary:** Pure text in `primary`, using `label-md` with 0.1rem letter-spacing.

### Input Fields
- Avoid boxes. Use a bottom-border only (the "Ghost Border" rule) or a very subtle `surface-container-low` fill with `xl` rounded tops.
- Labels should always be `label-sm` in `secondary` (#735c03) to feel like a caption.

### Cards & Lists
- **Forbid Dividers:** Separate list items using the `Spacing Scale` (e.g., `10` or `3.5rem`) rather than lines.
- **Image Cards:** Use `xl` (1.5rem) or `full` corner radius for portrait photography to create a soft, non-aggressive gallery feel.

### Selection Chips
- Use `surface-container-highest` with a `primary` text color. When selected, apply a subtle gold glow (the Ambient Shadow).

### Signature Component: The "Vellum Overlay"
A specialized glassmorphism panel used for image captions that overlaps the corner of a photo. It uses a 20px blur and a 1px `outline-variant` border at 10% opacity.

---

## 6. Do's and Don'ts

### Do:
- **Embrace White Space:** Use the `20` (7rem) and `24` (8.5rem) spacing tokens between major sections to let the photography "breathe."
- **Asymmetric Grids:** Offset images by one or two grid columns to create a custom, high-end editorial feel.
- **Tinted Neutrals:** Always use `surface` (#fcf9f8) instead of #FFFFFF for large background areas to avoid "digital eye strain" and keep the vibe warm/ivory.

### Don't:
- **No Harsh Blacks:** Never use #000000. Use `on-surface` (#1b1c1c) for text.
- **No Sharp Corners:** Never use a radius below `md` (0.75rem) unless it's for a tiny "Ghost Border" element.
- **No Heavy Shadows:** If the shadow is clearly visible, it's too dark. It should feel like a soft glow.
- **No Center-Align Overload:** While romantic, too much center-alignment looks "amateur." Use left-aligned editorial layouts for body copy and right-aligned "side-notes" for labels.