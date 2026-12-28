// turns pasted braille dot art (the kind emojicombos.com shares) into a stamp drawn in the card's ink.
// each braille character is a 2x4 grid of dots, and its code point says which of the eight dots are raised.
const Stickers = (() => {
  const BRAILLE_START = 0x2800;
  const BRAILLE_END = 0x28ff;
  const MAX_LETTERS = 6000;
  // which bit of the code point raises which dot, by column and row inside the cell
  const DOTS = [
    [0, 0, 0x01], [0, 1, 0x02], [0, 2, 0x04], [1, 0, 0x08],
    [1, 1, 0x10], [1, 2, 0x20], [0, 3, 0x40], [1, 3, 0x80],
  ];

  const isBraille = (letter) => {
    const code = letter.codePointAt(0);
    return code >= BRAILLE_START && code <= BRAILLE_END;
  };

  // reads pasted text into a list of raised dots; anything that isn't braille counts as blank space
  function parse(text) {
    const lines = String(text || "").slice(0, MAX_LETTERS).replace(/\r/g, "").split("\n");
    const dots = [];
    lines.forEach((line, lineIndex) => {
      [...line].forEach((letter, letterIndex) => {
        if (!isBraille(letter)) return;
        const pattern = letter.codePointAt(0) - BRAILLE_START;
        for (const [col, row, bit] of DOTS) {
          if (pattern & bit) dots.push({ col: letterIndex * 2 + col, row: lineIndex * 4 + row });
        }
      });
    });
    return dots;
  }

  function looksLikeDotArt(text) {
    return parse(text).length >= 12;
  }

  // keeps only the braille, trimmed, so a combo pasted with emoji or words around it still works
  function clean(text) {
    return String(text || "")
      .slice(0, MAX_LETTERS)
      .replace(/\r/g, "")
      .split("\n")
      .map((line) => [...line].map((letter) => (isBraille(letter) ? letter : "\u2800")).join("").replace(/\u2800+$/, ""))
      .join("\n")
      .replace(/^\n+|\n+$/g, "");
  }

  // a small seeded random, so the same art always loses the same dots
  function seededRandom(text) {
    let seed = 7;
    for (const letter of text) seed = (seed * 31 + letter.codePointAt(0)) >>> 0;
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  const cache = new Map();

  // draws the art as round ink dots with braille spacing; a few dots drop out and the rest vary a little,
  // like ink from a rubber stamp. returns the picture and its shape (height over width).
  function draw(text, ink) {
    const key = `${ink}|${text}`;
    if (cache.has(key)) return cache.get(key);
    const dots = parse(text);
    if (!dots.length) return null;
    const firstCol = Math.min(...dots.map((dot) => dot.col));
    const lastCol = Math.max(...dots.map((dot) => dot.col));
    const firstRow = Math.min(...dots.map((dot) => dot.row));
    const lastRow = Math.max(...dots.map((dot) => dot.row));
    // braille dots sit a little further apart down than across
    const pitchY = 1.15;
    const dotsWide = lastCol - firstCol + 1;
    const dotsTall = (lastRow - firstRow + 1) * pitchY;
    const scale = Math.min(12, 640 / Math.max(dotsWide, dotsTall));
    const width = Math.ceil(dotsWide * scale);
    const height = Math.ceil(dotsTall * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.fillStyle = ink;
    const random = seededRandom(text);
    for (const dot of dots) {
      if (random() < 0.08) continue;
      context.globalAlpha = 0.72 + random() * 0.28;
      const radius = scale * (0.3 + random() * 0.08);
      context.beginPath();
      context.arc((dot.col - firstCol + 0.5) * scale, (dot.row - firstRow + 0.5) * pitchY * scale, radius, 0, Math.PI * 2);
      context.fill();
    }
    const result = { url: canvas.toDataURL("image/png"), ratio: height / width };
    cache.set(key, result);
    return result;
  }

  return { draw, clean, looksLikeDotArt };
})();
