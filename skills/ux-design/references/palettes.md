# Taste and Palettes

Use this for a new UI. If the project has a brand or a design system, start from it and skip the questions it answers.

## Questions

Ask in one round. Every question accepts "you choose".

1. **How should it feel?** Calm, precise, warm, or bold.
2. **Which color family?** One of the palettes below, or your brand colors.
3. **How dense?** Spacious, balanced, or compact.
4. **Which color mode?** Light, dark, or both.
5. **Is there a product whose feel you admire, or want to avoid?**

Show each palette as a name and a phrase, not a list of codes. If the harness can show colors, show them.

**If the user is unsure**, use Slate with balanced density, light and dark. Say so in one line, and show it. People choose more easily by reacting than by describing.

When the user names a product they admire, work out which quality they mean, such as its spacing, its restraint, or its speed. Take the quality, not the look.

## Palettes

All are quiet by design: tinted neutrals and one accent. Adjust the accent and the tint to the product instead of pasting them in unchanged, then recalculate contrast.

| Palette | Feels | Suits |
|---|---|---|
| **Slate** (default) | Calm, composed | Business tools, dashboards, developer products |
| **Graphite** | Neutral, exact | Products whose content brings the color: media, editors, portfolios |
| **Ocean** | Clear, trustworthy | Health, finance, travel, data |
| **Forest** | Grounded, unhurried | Wellbeing, food, education, sustainability |
| **Sand** | Warm, human | Reading, hospitality, crafts, communities |

| Palette | Mode | Background | Surface | Control border | Text | Muted text | Accent | On accent |
|---|---|---|---|---|---|---|---|---|
| Slate | Light | `#F8FAFC` | `#FFFFFF` | `#7C8BA1` | `#0F172A` | `#526077` | `#334155` | `#FFFFFF` |
| Slate | Dark | `#0F172A` | `#182236` | `#64748B` | `#E8EDF4` | `#A3B0C2` | `#CBD5E1` | `#0F172A` |
| Graphite | Light | `#FAFAFA` | `#FFFFFF` | `#858585` | `#171717` | `#5C5C5C` | `#262626` | `#FFFFFF` |
| Graphite | Dark | `#121212` | `#1C1C1C` | `#707070` | `#EDEDED` | `#A8A8A8` | `#E5E5E5` | `#171717` |
| Ocean | Light | `#F6FAFB` | `#FFFFFF` | `#6E8C96` | `#0D2530` | `#48636E` | `#0B6478` | `#FFFFFF` |
| Ocean | Dark | `#0B1A21` | `#12262F` | `#557784` | `#E2EEF2` | `#9BB4BE` | `#6CC3D5` | `#0B1A21` |
| Forest | Light | `#F8FAF7` | `#FFFFFF` | `#7A8C7D` | `#17241B` | `#516356` | `#2F6244` | `#FFFFFF` |
| Forest | Dark | `#101712` | `#19231C` | `#5F7565` | `#E6EEE8` | `#A2B5A7` | `#8CC49F` | `#101712` |
| Sand | Light | `#FBF9F5` | `#FFFFFF` | `#95866F` | `#29231B` | `#6A5E4E` | `#8A4B2A` | `#FFFFFF` |
| Sand | Dark | `#1A1713` | `#25211B` | `#7D705D` | `#F1EBE1` | `#BBAE9B` | `#E0A47F` | `#1A1713` |

Status colors for text and icons, for use with any palette:

| Mode | Error | Warning | Success |
|---|---|---|---|
| Light | `#B42318` | `#8A5300` | `#1B6E44` |
| Dark | `#F59A8F` | `#E8B75E` | `#7FCB9B` |

As supplied, all text, accent, and status colors reach 4.5:1 on their background and surface, and control borders reach 3:1. Lines that only separate content may be fainter.

## Using Color

- Most of the screen is background, surface, and text. The accent marks actions and selection, and nothing else.
- In Slate and Graphite the accent is nearly neutral, so hierarchy must come from size, weight, and space. If actions get lost, borrow one accent from another palette.
- In dark mode, raised surfaces get lighter, and strong colors get softer.
- Keep error, warning, and success colors for those meanings.
- Charts need their own colors, checked for color blindness. Do not stretch the accent into a series.

## Type

Pick a pairing that matches the feeling. All of these are free to use. Check that the font covers the languages the product needs.

| Feeling | Headings | Text | Code or figures |
|---|---|---|---|
| Calm | IBM Plex Sans | IBM Plex Sans | IBM Plex Mono |
| Precise | Geist | Geist | Geist Mono |
| Warm | Source Serif 4 | Source Sans 3 | Source Code Pro |
| Bold | Archivo, at a heavy weight | Public Sans | JetBrains Mono |
| Native app or internal tool | The system font | The system font | The system monospace |

Use the system font when speed and familiarity matter more than character. Turn on tabular figures wherever numbers line up in columns.
