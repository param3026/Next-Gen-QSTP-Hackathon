---
version: 2.0.0
name: HISN | حصن — Gulf Food Resilience Platform
description: >
  Daylight-first, high-contrast operational design system replacing the legacy
  dark cyan-on-navy theme (#0c1825 / #00c8e0). Built for rapid crisis triage,
  human-in-the-loop approvals, and unmistakable provenance tagging.
colors:
  # Surfaces (Daylight-first crisp alabaster & pure white)
  base: "#F6F7F9"
  surface: "#FFFFFF"
  elevated: "#EEF1F6"
  border: "#D5DCE6"
  border-strong: "#94A3B8"

  # Brand & Interactive Accents (Cobalt & Deep Slate)
  primary: "#0B5FFF"
  primary-hover: "#0046CC"
  primary-soft: "#EBF2FF"
  secondary: "#0F172A"

  # Typography Ink (WCAG AAA >= 7:1 on #FFFFFF and #F6F7F9)
  text-primary: "#0F172A"
  text-secondary: "#334155"
  text-muted: "#475569"

  # Semantic Risk & Cold-Chain Status
  risk-low: "#0D9488"
  risk-low-bg: "#CCFBF1"
  risk-medium: "#D97706"
  risk-medium-bg: "#FEF3C7"
  risk-high: "#EA580C"
  risk-high-bg: "#FFEDD5"
  risk-critical: "#DC2626"
  risk-critical-bg: "#FEE2E2"

  # Provenance Badges (Mandatory next to every metric)
  prov-measured: "#0D9488"
  prov-calculated: "#0B5FFF"
  prov-predicted: "#7C3AED"
  prov-optimized: "#0369A1"
  prov-ai-explained: "#4F46E5"
  prov-synthetic: "#64748B"

typography:
  display:
    fontFamily: "Space Grotesk, Inter, sans-serif"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  h1:
    fontFamily: "Space Grotesk, Inter, sans-serif"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.015em
  h2:
    fontFamily: "Space Grotesk, Inter, sans-serif"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.3
  h3:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.35
  body-md:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.45
  mono-lg:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.1
  mono-md:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
  mono-sm:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.2

rounded:
  sm: 4px
  md: 8px
  lg: 12px
  pill: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  gutter: 16px

components:
  alert-banner-disruption:
    backgroundColor: "{colors.risk-critical-bg}"
    borderColor: "{colors.risk-critical}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    borderWidth: "1px"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
  button-approve-hitl:
    backgroundColor: "{colors.risk-low}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
  button-danger:
    backgroundColor: "{colors.risk-critical}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
  hitl-drawer:
    backgroundColor: "{colors.surface}"
    borderLeft: "2px solid {colors.primary}"
    scrim: "rgba(15, 23, 42, 0.45)"
---
# Visual & Interaction Rules for Claude Code

1. **Replace the Legacy Theme Completely**: Remove all `#0c1825`, `#162338`, `#1e3048`, and `#00c8e0` cyan-on-navy tokens in `frontend/src/index.css`, `frontend/src/design/`, and Tailwind/CSS variables. Switch to the daylight-first `#F6F7F9` canvas and `#FFFFFF` surface tokens above.
2. **Human-in-the-Loop First**: Never hide approval actions inside dropdowns. Every disruption alert and Laya/Optimizer recommendation must open a clear side-by-side comparison drawer showing: (a) Evidence & Source URL, (b) Uncertainty Band (`P50` / `P90` delay), (c) Ranked Response Options (`Reroute`, `Priority Delivery`, `Release Reserve`, `Local Ramp-Up`, `Dispose` with QA sign-off badge), and (d) Expected `Food Saved (kg)` + `Days of Cover Gained`.
3. **Provenance Discipline**: Every numeric readout on screen must display its provenance pill (`MEASURED`, `CALCULATED`, `PREDICTED`, `OPTIMIZED`, `AI-EXPLAINED`, or `SYNTHETIC`).
