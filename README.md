# 2027 bingo

Make your own 2027 bingo card, then stamp it all year.

- **Write:** tap a square and type a goal, or tick kinds of ideas (engineering, art, travel, cozy and more) to fill the empty squares. Untick one and its ideas come back off the card; goals you typed or stamped stay.
- **Stamp:** tap a goal when you do it. Five in a row, across, down or corner to corner, is a bingo.
- **Decorate:** paste braille dot art (copied from a site like emojicombos.com) and it's stamped onto the paper in your ink, under the words so they stay readable. Drag, resize or turn each stamp.
- **Ink:** six colors, each one color on white paper.
- **Save image:** makes a 1080×1920 picture sized for an Instagram story, then shares it on phones and downloads it on computers.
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
- The sparkles and stamp are drawn in code (`dither.js`). `stickers.js` turns pasted braille characters into ink dots; the designs themselves come from whoever made the art you paste. The starter designs in `designs.js` are from emojicombos.com; the first one is by navystvrs.
