## Done (renderer refactor, 2026-12)

- Typed cover definitions for all editors (`src/covers/*`).
- Generic inputs: image (upload, crop, size, position), text, color, range,
  checkbox, rects; all controlled, built from each cover's `controls`.
- Generic draw functions in `src/cover/Drawer.ts`; headless rendering + tests.

## Ideas

- Wolf: the second image has an `opacity` param but no slider (it never had one).
- Text with outline/shadow and duotone/tint helpers, once a requested cover needs them.
- Bundle the fallback fonts (Helvetica/monospace) so every browser renders the same.
