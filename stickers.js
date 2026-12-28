// dithered stickers: each design is a shape (a signed distance, negative inside), and each style
// decides which dots light up around it. the dots are round, like braille cells, and drawn in the card's ink.
const Stickers = (() => {
  const GRID = 32;
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const length = (across, down) => Math.hypot(across, down);
  const circle = (across, down, radius) => length(across, down) - radius;
  const ellipse = (across, down, wide, tall) => (length(across / wide, down / tall) - 1) * Math.min(wide, tall);
  const box = (across, down, halfWide, halfTall) => {
    const outsideX = Math.abs(across) - halfWide;
    const outsideY = Math.abs(down) - halfTall;
    return length(Math.max(outsideX, 0), Math.max(outsideY, 0)) + Math.min(Math.max(outsideX, outsideY), 0);
  };
  const turn = (across, down, degrees) => {
    const angle = degrees * Math.PI / 180;
    return [across * Math.cos(angle) - down * Math.sin(angle), across * Math.sin(angle) + down * Math.cos(angle)];
  };

  // a five-point star, after Inigo Quilez's star distance
  function star(across, down, radius, inner) {
    const sides = 5;
    const step = Math.PI / sides;
    let angle = Math.atan2(across, -down);
    angle = ((angle % (2 * step)) + 2 * step) % (2 * step) - step;
    const reach = length(across, down);
    const pointX = reach * Math.cos(angle);
    const pointY = Math.abs(reach * Math.sin(angle));
    const tipX = radius, tipY = 0;
    const dipX = inner * Math.cos(step), dipY = inner * Math.sin(step);
    const edgeX = dipX - tipX, edgeY = dipY - tipY;
    const along = Math.max(0, Math.min(1, ((pointX - tipX) * edgeX + (pointY - tipY) * edgeY) / (edgeX * edgeX + edgeY * edgeY)));
    const gap = length(pointX - tipX - edgeX * along, pointY - tipY - edgeY * along);
    const side = (pointX - tipX) * edgeY - (pointY - tipY) * edgeX;
    return side < 0 ? -gap : gap;
  }

  const SHAPES = {
    bunny: (across, down) => {
      const [leftEarX, leftEarY] = turn(across + 0.52, down + 0.5, 12);
      const [rightEarX, rightEarY] = turn(across + 0.22, down + 0.55, -14);
      return Math.min(
        ellipse(across - 0.12, down - 0.28, 0.62, 0.42),
        circle(across + 0.42, down - 0.02, 0.32),
        ellipse(leftEarX, leftEarY, 0.11, 0.36),
        ellipse(rightEarX, rightEarY, 0.11, 0.36),
        circle(across - 0.76, down - 0.2, 0.12),
      );
    },
    // after Inigo Quilez's heart distance, scaled so the heart fills the sticker with its tip at the bottom
    heart: (across, down) => {
      const scale = 1.62;
      const side = Math.abs(across) / scale;
      const up = (0.86 - down) / scale;
      if (side + up > 1) return (Math.hypot(side - 0.25, up - 0.75) - Math.SQRT2 / 4) * scale;
      const toTop = Math.hypot(side, up - 1);
      const along = Math.max(side + up, 0) * 0.5;
      const toEdge = Math.hypot(side - along, up - along);
      return Math.min(toTop, toEdge) * Math.sign(side - up) * scale;
    },
    star: (across, down) => star(across, down + 0.05, 0.92, 0.42),
    sparkle: (across, down) => (Math.sqrt(Math.abs(across)) + Math.sqrt(Math.abs(down)) - 0.95) * 0.45,
    moon: (across, down) => Math.max(circle(across, down, 0.8), -circle(across - 0.38, down - 0.22, 0.66)),
    flower: (across, down) => {
      const angle = Math.atan2(down, across);
      const petals = 0.58 + 0.3 * Math.cos(5 * angle);
      return Math.min(length(across, down) - petals, circle(across, down, 0.3)) * 0.8;
    },
    cloud: (across, down) => Math.min(
      circle(across + 0.42, down - 0.12, 0.38),
      circle(across - 0.05, down + 0.14, 0.5),
      circle(across - 0.5, down - 0.1, 0.36),
      box(across, down - 0.28, 0.75, 0.2),
    ),
    planet: (across, down) => {
      const [ringX, ringY] = turn(across, down, -18);
      const ring = Math.abs(ellipse(ringX, ringY, 0.84, 0.24)) - 0.05;
      return Math.min(circle(across, down, 0.48), ring);
    },
    bow: (across, down) => {
      const [leftX, leftY] = turn(across + 0.42, down, 25);
      const [rightX, rightY] = turn(across - 0.42, down, -25);
      return Math.min(
        ellipse(leftX, leftY, 0.42, 0.3),
        ellipse(rightX, rightY, 0.42, 0.3),
        circle(across, down, 0.18),
        box(...turn(across + 0.2, down - 0.45, 20), 0.07, 0.32),
        box(...turn(across - 0.2, down - 0.45, -20), 0.07, 0.32),
      );
    },
    butterfly: (across, down) => {
      const side = Math.abs(across);
      const [upperX, upperY] = turn(side - 0.42, down + 0.25, 20);
      const [lowerX, lowerY] = turn(side - 0.32, down - 0.38, -15);
      return Math.min(ellipse(upperX, upperY, 0.42, 0.36), ellipse(lowerX, lowerY, 0.3, 0.27), box(across, down, 0.06, 0.6));
    },
    note: (across, down) => Math.min(
      ellipse(...turn(across + 0.25, down - 0.55, -20), 0.32, 0.22),
      box(across - 0.04, down + 0.05, 0.06, 0.62),
      box(...turn(across - 0.3, down + 0.55, 25), 0.28, 0.07),
    ),
    cherry: (across, down) => Math.min(
      circle(across + 0.36, down - 0.45, 0.3),
      circle(across - 0.36, down - 0.4, 0.3),
      box(...turn(across + 0.14, down + 0.15, -22), 0.04, 0.42),
      box(...turn(across - 0.16, down + 0.12, 20), 0.04, 0.42),
      ellipse(...turn(across - 0.2, down + 0.62, -25), 0.26, 0.11),
    ),
  };

  // each style turns the distance into how bright a spot is; the dither decides which dots that lights
  const STYLES = {
    solid: (distance) => (distance < 0 ? 1 : 0),
    outline: (distance) => (Math.abs(distance) < 0.055 ? 1 : 0),
    fade: (distance, across, down) => (distance < 0 ? 1.05 - (down + 1) * 0.42 : 0),
    stipple: (distance) => (distance < 0 ? 0.3 : Math.abs(distance) < 0.04 ? 0.7 : 0),
    halo: (distance) => (distance < 0 ? 1 : Math.max(0, 0.42 - distance * 1.3)),
    inverted: (distance, across, down) => (length(across, down) < 0.97 && distance > 0.03 ? 0.92 : 0),
  };

  const cache = new Map();

  function draw(shape, style, ink, size = 240) {
    const key = `${shape}|${style}|${ink}|${size}`;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    context.fillStyle = ink;
    // dots sit in braille cells, two across and four down, with a small gap between cells
    const cellGapX = 0.45, cellGapY = 0.9;
    const pitch = size / (GRID + (GRID / 2 - 1) * cellGapX);
    const offsetY = (size - pitch * (GRID + (GRID / 4 - 1) * cellGapY)) / 2;
    const brightnessFor = STYLES[style];
    const distanceFor = SHAPES[shape];
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const across = (col + 0.5) / GRID * 2.1 - 1.05;
        const down = (row + 0.5) / GRID * 2.1 - 1.05;
        // inverted cuts the shape out of a round badge, so the shape shrinks to leave a rim around it
        const shrink = style === "inverted" ? 1.45 : 1;
        const distance = distanceFor(across * shrink, down * shrink) / shrink;
        const brightness = brightnessFor(distance, across, down);
        const threshold = (BAYER[row % 4][col % 4] + 0.5) / 16;
        if (brightness > threshold) {
          const dotX = (col + 0.5 + Math.floor(col / 2) * cellGapX) * pitch;
          const dotY = offsetY + (row + 0.5 + Math.floor(row / 4) * cellGapY) * pitch;
          context.beginPath();
          context.arc(dotX, dotY, pitch * 0.44, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
    const url = canvas.toDataURL("image/png");
    cache.set(key, url);
    return url;
  }

  return { draw, shapes: Object.keys(SHAPES), styles: Object.keys(STYLES) };
})();
