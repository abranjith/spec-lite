# DESIGN.md Template

Replace every value with the chosen ones. The example shows Slate. Tokens are the exact values; the prose says when to use them. Keep the section order, and leave out sections that do not apply.

```markdown
---
version: alpha
name: {{Product name}}
description: {{The look and feel in one sentence}}
colors:
  light:
    primary: "#334155"
    on-primary: "#FFFFFF"
    background: "#F8FAFC"
    surface: "#FFFFFF"
    on-surface: "#0F172A"
    on-surface-muted: "#526077"
    outline: "#7C8BA1"
    error: "#B42318"
    warning: "#8A5300"
    success: "#1B6E44"
  dark:
    primary: "#CBD5E1"
    on-primary: "#0F172A"
    background: "#0F172A"
    surface: "#182236"
    on-surface: "#E8EDF4"
    on-surface-muted: "#A3B0C2"
    outline: "#64748B"
    error: "#F59A8F"
    warning: "#E8B75E"
    success: "#7FCB9B"
typography:
  headline: { fontFamily: IBM Plex Sans, fontSize: 28px, fontWeight: 600, lineHeight: 1.2 }
  title: { fontFamily: IBM Plex Sans, fontSize: 18px, fontWeight: 600, lineHeight: 1.35 }
  body: { fontFamily: IBM Plex Sans, fontSize: 16px, fontWeight: 400, lineHeight: 1.55 }
  label: { fontFamily: IBM Plex Sans, fontSize: 14px, fontWeight: 500, lineHeight: 1.4 }
rounded: { sm: 4px, md: 8px }
spacing: { xs: 4px, sm: 8px, md: 16px, lg: 24px, xl: 40px }
motion:
  state-change: { duration: 120ms, timingFunction: ease-out }
  surface-enter: { duration: 200ms, timingFunction: ease-out }
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: 12px
---

## Overview

{{Who it is for, how it should feel, and the one memorable element.}}

## Colors

{{What each color is for. Where the accent is allowed.}}

## Typography

{{What each level is for.}}

## Layout

{{Grid, density, and maximum content width. Breakpoints, with what changes at each and why. How spacing and type scale between them. Target sizes for touch and pointer.}}

## Elevation & Depth

{{How layers are told apart.}}

## Shapes

{{Corners, borders, and icon style.}}

## Motion & Micro-interaction

{{What moves, what does not, and reduced motion.}}

## Voice & Content Strategy

{{Tone, with one good and one bad example.}}

## Components

{{Rules for the components in use, including focus, disabled, and error.}}

## Do's and Don'ts

- {{Do and Don't rules specific to this product}}
```
