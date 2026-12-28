# 2027 bingo

Make your own 2027 bingo card, then stamp it all year.

- **Write:** tap a square and type a goal, or fill the empty squares with ideas. The ideas come in packs, like engineering, art, travel and cozy.
- **Stamp:** tap a goal when you do it. Five in a row, across, down or corner to corner, is a bingo.
- **Decorate:** add dithered dot-art stickers (a bunny, hearts, stars, a moon and more) and drag them anywhere, even off the paper's edge. Each comes in six dot styles: solid, outline, fade, stipple, halo and inverted.
- **Ink:** six colors, each one color on white paper.
- **Save image:** shares the card on phones and downloads it on computers.
- Drag the card to tilt it.

The card is saved in your browser, so it's still there when you come back.

It's plain HTML, CSS and JavaScript with no build step. To run it locally:

```sh
python3 -m http.server 8000
```

then open http://localhost:8000.

## Credits

- [Mochiy Pop One](https://github.com/fontdasu/Mochiypop) and [Space Mono](https://github.com/googlefonts/spacemono), both under the SIL Open Font License (`fonts/OFL.txt`).
- [modern-screenshot](https://github.com/qq15725/modern-screenshot) for saving the image, MIT (`vendor/modern-screenshot-LICENSE.txt`).
- The sparkles, stamp, barcode and stickers are drawn in code (`dither.js`, `stickers.js`). The heart and star shapes follow Inigo Quilez's distance functions.
