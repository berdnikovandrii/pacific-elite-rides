# Design skills for this repo (added 23.12.2026)

Third-party Claude skills, copied unchanged from their GitHub repositories. Claude Code picks them up in any session started in this repo.

| Skill | What it does here | Source | Licence |
|---|---|---|---|
| `unslop` | Reviews a finished page and removes the "made by AI" look: spacing, colour, icons, copy, type, layout, details, visuals, motion | github.com/heydamir/unslop | CC-BY-4.0, by Damir Sokolovsky |
| `hallmark` | Designs new pages and audits them (`/hallmark audit <path>`); reads `DESIGN.md` at the repo root as our locked brand | github.com/nutlope/hallmark | MIT |
| `hairline-create`, `hairline-adopt` | Isometric line drawings that react to the mouse (desktop only) | github.com/lucasmarkes/hairline | MIT, by Lucas Marques |

`DESIGN.md` at the repo root holds our black-and-gold system so these skills keep the brand instead of dealing a new theme.
Hallmark's optional image generation needs `TOGETHER_API_KEY`; we do not set it. Its `install-hook.mjs` (edits `.claude/settings.json`) has not been run.
To update a skill: re-copy its folder from the source repository.
