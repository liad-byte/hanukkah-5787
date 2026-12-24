# Hanukkah 5787

A hanukkiah that keeps real time. Each evening of the holiday one more candle joins, and whoever is there in the lighting hour lights it.

**[See it live](https://hanukkah.gux.co.il/)**

![The hanukkiah on the fourth night](docs/screenshot.jpg)

## What it does

- **Real time.** Eight lighting moments on Israel time, the same for every visitor. The times were [checked against Hebcal](docs/clock-verification.md).
- **Light it yourself.** During the 60-minute window, drag the shamash to the new candle, tap it, or use the keyboard.
- **Wax that melts.** Each candle has its own lean, thickness, speed and way of dripping. In the last hour before the next lighting the stubs burn out one by one.
- **Colour game.** Choose the colours of the next evening's candles and share them. The choice travels in the link, not on a server.
- **Reduced motion** is respected, and there is a pause control.

## How it is built

One self-contained HTML page: SVG drawn by code inside a CSS scene. No framework, no dependencies, no backend, no tracking code. Google Fonts are the only remote resource. Choices are kept in the visitor's own browser.

| Path | What |
|---|---|
| `_source/greeting.src.html` | Layout, materials, controls, interaction |
| `_source/scene.js` | The hanukkiah, candles, wax and flames as SVG |
| `_source/clock.js` | The schedule and every candle's state |
| `_source/clock.test.cjs` | Clock and time-zone tests |
| `_source/build.py` | Joins the sources into `site/` |

## Run it

```bash
python3 _source/build.py          # rebuild site/ after an edit
python3 _serve.py                 # http://localhost:8797/preview.html
node --test _source/clock.test.cjs
```

`preview.html` has review controls: pick a night, or play the whole holiday on a slider.

## License

The code is under the [MIT License](LICENSE). The GUX Studio name and logo are not included in it: please replace them in your own version.

Designed and built by [Liad Goldsmith](https://liadgoldsmith.com) with AI coding tools.
