// pixel art made in code: each shape is a soft brightness map, and a 4x4 ordered dither turns
// it into chunky ink dots, so the edges get that printed, halftoned look instead of a smooth blur
const Dither = (() => {
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  function paint(size, dot, ink, brightnessAt) {
    const canvas = document.createElement("canvas");
    canvas.width = size * dot;
    canvas.height = size * dot;
    const context = canvas.getContext("2d");
    context.fillStyle = ink;
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        // positions run from -1 to 1 across the sprite, so every shape can be written the same way
        const across = (col + 0.5) / size * 2 - 1;
        const down = (row + 0.5) / size * 2 - 1;
        const brightness = brightnessAt(across, down);
        const threshold = (BAYER[row % 4][col % 4] + 0.5) / 16;
        if (brightness > threshold) context.fillRect(col * dot, row * dot, dot, dot);
      }
    }
    return canvas.toDataURL("image/png");
  }

  // a four-point sparkle: thin arms that fade out, with a brighter middle
  function sparkle(ink, size = 30, dot = 4) {
    return paint(size, dot, ink, (across, down) => {
      const reach = Math.pow(Math.abs(across), 0.5) + Math.pow(Math.abs(down), 0.5);
      const arms = 1.25 - reach * 1.1;
      const core = 1 - Math.hypot(across, down) * 2.2;
      return Math.max(arms, core);
    });
  }

  // a heart for stamped squares, solid in the middle and speckled at the edge
  function heart(ink, size = 22, dot = 4) {
    return paint(size, dot, ink, (across, down) => {
      const side = across * 1.25;
      const up = -down * 1.25 + 0.25;
      const shape = Math.pow(side * side + up * up - 1, 3) - side * side * up * up * up;
      return shape < 0 ? Math.min(1, -shape * 9 + 0.35) : 0;
    });
  }

  // barcode bars come from the player's name, so every card gets its own
  function barcode(text, ink, width = 320, height = 52) {
    const canvas = document.createElement("canvas");
    const scale = 2;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    context.scale(scale, scale);
    context.fillStyle = ink;
    let seed = 2027;
    for (const letter of text || "2027 bingo") seed = (seed * 31 + letter.charCodeAt(0)) >>> 0;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let position = 0;
    while (position < width) {
      const bar = 1 + Math.floor(next() * 3.4);
      const gap = 1 + Math.floor(next() * 2.6);
      context.fillRect(position, 0, bar, height);
      position += bar + gap;
    }
    return canvas.toDataURL("image/png");
  }

  return { sparkle, heart, barcode };
})();
