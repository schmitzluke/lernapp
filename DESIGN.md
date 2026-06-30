# LernApp Design System

> Basiert auf Anthropic Claude Cookbook: Prompting for Frontend Aesthetics

## Prinzipien

**Kein AI-Slop.** Keine lila Gradienten auf Weiß, keine Inter/Roboto, keine vorhersehbaren Layouts.
Ziel: Dark, focused, clean — wie ein modernes IDE-Theme trifft Duolingo.

## Typography

**Fonts:**
- Headings: `Syne` — geometrisch, distinktiv, stark
- Body: `Outfit` — modern, klar, sehr gut lesbar (inkl. türkische Sonderzeichen)
- Mono (Codeblöcke etc.): `JetBrains Mono`

**Gewichte:** Extrem-Kontrast — 300/400 vs 700/800. Nie 400 vs 600.
**Größensprünge:** 3x+, nicht 1.5x.

## Color System

```css
--background:  #080810   /* Sehr tiefes Navy-Schwarz */
--surface:     #0f0f1a   /* Karten, Panels */
--surface-2:   #171726   /* Nested surfaces */
--surface-3:   #1f1f32   /* Hover states */
--border:      #ffffff14 /* Subtil, glass-like */
--border-2:    #ffffff22 /* Stärkere Abgrenzung */

--text:        #f2f2f8   /* Haupttext, leicht warm */
--text-muted:  #7878a0   /* Sekundär */
--text-faint:  #4a4a6a   /* Placeholder, disabled */

--accent:      #818cf8   /* Indigo-Violett — kräftig */
--accent-dim:  #6366f114 /* Accent als Background-Tint */
--accent-glow: #6366f140 /* Für glows / shadows */

--success:     #34d399
--warning:     #fbbf24
--danger:      #f87171
--gold:        #f59e0b   /* XP, Streak */
```

## Motion

**Philosophie:** Ein gut orchestrierter Page-Load mit gestaggerten Reveals > viele Micro-Interactions.

**Keyframes:**
- `fadeUp`: opacity 0→1, translateY 12px→0, 0.4s ease-out
- `fadeIn`: opacity 0→1, 0.3s ease
- `scaleIn`: scale 0.95→1, 0.2s ease-out
- `shimmer`: Skeleton-Loading
- `xpPop`: scale 1→1.4→1, 0.5s spring
- `pulse-glow`: box-shadow pulsieren für aktive Elemente

**Stagger Pattern:** Listenelemente mit `animation-delay: calc(var(--i) * 60ms)`

## Backgrounds & Depth

- Kein solid background auf Cards — immer leichter Gradient oder Noise
- Radial gradient im Hero-Bereich: Accent-Farbe bei ~5% opacity, oben rechts
- Glassmorphism für modals: `backdrop-blur(16px)` + `rgba(15,15,26,0.85)`

## Components

**Cards:**
```css
background: var(--surface);
border: 1px solid var(--border);
border-radius: 16px;
transition: border-color 0.2s, transform 0.2s;
/* hover: border-color → var(--border-2), translateY(-2px) */
```

**Buttons (Primary):**
```css
background: var(--accent);
font-weight: 700;
letter-spacing: 0.01em;
border-radius: 12px;
transition: filter 0.15s;
/* hover: brightness(1.1) */
```

**Progress Bars:**
- Track: var(--surface-2)
- Fill: gradient from accent → lighter accent
- Animated fill on mount

## Dont's

- Kein weißes/graues Background
- Kein Inter, Roboto, Arial, System-Fonts
- Kein purple-on-white
- Kein padding-überall-gleich
- Kein flat design ohne Tiefe
