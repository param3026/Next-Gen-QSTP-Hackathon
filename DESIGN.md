---
version: 2.0.0
name: HISN | حصن — Gulf Food Resilience Platform
description: >
  A logo-derived HISN operations interface with a deep teal canvas, mint actions,
  soft mineral light surfaces, readable Roboto data, and restrained motion.
  Built for clear triage and unmistakable provenance tagging.
colors:
  # Dark mode follows the HISN logo; light mode remains available as a preference.
  base: "#0D1A20"
  surface: "#0F2228"
  elevated: "#152C34"
  border: "#1D3B45"
  border-strong: "#2A5060"

  # Brand accents
  primary: "#2FE4CA"
  primary-hover: "#22D3BC"
  primary-soft: "#0D2A30"
  secondary: "#7BBEC9"

  # Text
  text-primary: "#CCF0F3"
  text-secondary: "#7BBEC9"
  text-muted: "#507C85"

  # Semantic Risk & Cold-Chain Status
  risk-low: "#34D399"
  risk-low-bg: "#0E2D36"
  risk-medium: "#FBBF24"
  risk-medium-bg: "#0E2D36"
  risk-high: "#FB923C"
  risk-critical: "#FB7185"
  risk-critical-bg: "#0E2D36"

  # Provenance Badges (Mandatory next to every metric)
  prov-measured: "#8FB8F2"
  prov-calculated: "#EB9DBB"
  prov-predicted: "#BDB5F5"
  prov-optimized: "#7CD494"
  prov-ai-explained: "#A5A0F0"
  prov-synthetic: "#9AA7B5"

  light-mode:
    base: "#E8EEEB"
    surface: "#F2F5F2"
    elevated: "#DEE7E3"
    border: "#C4D1CD"
    primary: "#087987"
    text-primary: "#183136"
    text-secondary: "#496568"
    map-warehouse: "#087F83"
    map-store: "#356FB4"
    map-port: "#536EAD"
    risk-low: "#08796E"
    risk-medium: "#986000"
    risk-high: "#B84B20"
    risk-critical: "#B6314B"

typography:
  display:
    fontFamily: "Rubik, sans-serif"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  h1:
    fontFamily: "Rubik, sans-serif"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.015em
  h2:
    fontFamily: "Rubik, sans-serif"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.3
  h3:
    fontFamily: "Roboto, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.35
  body-md:
    fontFamily: "Roboto, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Roboto, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.45
  metric-lg:
    fontFamily: "Roboto, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.1
  metric-md:
    fontFamily: "Roboto, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
  metric-sm:
    fontFamily: "Roboto, sans-serif"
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
# HISN Visual & Interaction Rules

1. **Follow the HISN brand**: Use the logo-derived deep teal surfaces and mint accents above. Keep the optional light theme coherent with the same brand colors.
2. **Human-in-the-Loop First**: Never hide approval actions inside dropdowns. Every disruption alert and Laya/Optimizer recommendation must open a clear side-by-side comparison drawer showing: (a) Evidence & Source URL, (b) Uncertainty Band (`P50` / `P90` delay), (c) Ranked Response Options (`Reroute`, `Priority Delivery`, `Release Reserve`, `Local Ramp-Up`, `Dispose` with QA sign-off badge), and (d) Expected `Food Saved (kg)` + `Days of Cover Gained`.
3. **Provenance Discipline**: Every numeric readout on screen must display its provenance pill (`MEASURED`, `CALCULATED`, `PREDICTED`, `OPTIMIZED`, `AI-EXPLAINED`, or `SYNTHETIC`).
4. **Typography**: Use Rubik for display headings and Roboto for interface text and metrics. Do not use monospaced typefaces, slash-zero treatments, or unnecessary all-caps labels.
5. **Motion**: Keep transitions short and purposeful. Reserve animation for navigation or meaningful state changes; avoid count-up, glow, and looping decorative effects.
