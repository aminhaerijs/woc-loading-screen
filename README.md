<div align="center">

<img src="./crash-head.png" alt="Crash Bandicoot" width="72" />

# Wrath of Cortex Loading Screen

A browser recreation of the animated **LOADING** text from *Crash Bandicoot: The Wrath of Cortex* — blocky orange 3D letters that reveal letter-by-letter, blink, hold, and loop.

</div>

![Loading screen animation](./loading.gif)

## Features

- Faithful letter-by-letter reveal and blink cycle
- Six PAL language strings: English, French, German, Spanish, Italian, Dutch
- Compact layout for longer translations (Spanish)
- Pure HTML, CSS, and JavaScript — no build step
- ~60 FPS animation via `requestAnimationFrame`

## Quick start

Open `index.html` in any modern browser, or serve the folder locally:

```bash
npx serve .
```

Use the language buttons at the bottom to switch between regional loading text.

## Project structure

```
├── index.html     # Page shell
├── styles.css     # 3D orange lettering and layout
├── main.js        # Animation logic and language picker
├── crash-head.png # Small logo
└── loading.gif    # Animated preview
```

## How it works

The animation cycles through four phases:

1. **Reveal** — letters appear one at a time with brief blink gaps
2. **Hold** — full word visible
3. **Pause** — word hidden briefly
4. **Loop** — full word blinks on and off until the cycle restarts

Timing constants in `main.js` control each phase. Spanish (`CARGANDO`) uses a slightly smaller font so longer text still fits the screen.

## License

Fan recreation for educational purposes. *Crash Bandicoot* is a trademark of Activision Publishing, Inc.
