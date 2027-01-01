# Van Kitchen — café look
## Visual direction
Detailed, warm, illustrative 2.5D café art rather than flat geometry. Believable wood, brushed steel, terracotta tiles, cream and sage accents, warm left-side sunlight. Keep high-contrast, large labelled controls for younger players. Use a consistent elevated perspective, neutral, realistic proportions and a clear uninterrupted walkway. Do not draw the interface, score, labels or game mechanic state into the background.
## Assets
- Environment: panoramic straight-on elevated view of pantry, grill, assembly and serving counter (left-to-right), with a clear floor. The environment is decorative, not collision geometry.
- Chef: isolated full body, cream apron and rust work shirt, transparent edges. Small grounded movement/bob tied to actual walking and disabled under reduced-motion preference.
- Food: raw, cooked, burnt patties; classic, cheese and deluxe burger sprites. Photos are not used; the food atlas and character are original image-generated artwork. Crop and compress to WebP at display-appropriate resolution, preserve alpha. The same recipe art is visible on the ticket and in the player's hand.
## Acceptance criteria
- No game logic, save IDs, upgrades, timings, or control labels change.
- Station placement and walkable area align with existing 1280×720 coordinates; dynamic art shows the correct carry/grill state.
- High contrast, keyboard focus and 64×64 minimum tablet targets remain; no decoration-only motion when reduced motion is set.
- Art pack stays below 1 MiB compressed and 2048 pixels per side; all asset URLs are Vite imports, cached for offline use.
- Review title, gameplay, pause, results, and progress screenshots; actual mouse, keyboard, and touch tests remain intact. Physical iPad testing is separate.
