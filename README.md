# 2027 bingo

Make your own 2027 bingo card, then stamp it all year.

- **Write:** tap a square and type a goal, or fill the empty squares with ideas.
- **Stamp:** tap a goal when you do it. Five in a row, across, down or corner to corner, is a bingo.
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
- The sparkles, stamp and barcode are drawn in code (`dither.js`).
