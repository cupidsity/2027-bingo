(() => {
  const SIZE = 5;
  const FREE = 12;
  const STORAGE_KEY = "bingo-2027";
  const MAX_LETTERS = 40;

  const grid = document.getElementById("grid");
  const card = document.getElementById("card");
  const playerInput = document.getElementById("player");
  const modes = document.querySelector(".modes");
  const modeButtons = [...document.querySelectorAll(".mode")];
  const saveButton = document.getElementById("save");
  const hint = document.getElementById("hint");
  const status = document.getElementById("status");
  const bingoStamp = document.getElementById("bingo-stamp");
  const barcode = document.getElementById("barcode");

  const INKS = ["cobalt", "pink", "red", "purple", "green", "brown"];
  const inkButtons = [...document.querySelectorAll(".ink")];
  const filters = document.getElementById("filters");
  const filterBoxes = [...filters.querySelectorAll("input")];
  const decoratePanel = document.getElementById("decorate");
  const tray = document.getElementById("tray");
  const stickerLayer = document.getElementById("sticker-layer");
  const stickerTools = document.getElementById("sticker-tools");
  let selectedSticker = null;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let heartImage = "";

  const blankCard = () => ({
    player: "",
    ink: "cobalt",
    stickers: [],
    designs: [],
    filters: [],
    squares: Array.from({ length: SIZE * SIZE }, (unused, index) => ({ text: "", done: index === FREE })),
  });

  // storage can be missing or full (private tabs, some in-app browsers), so the card still works without it
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.squares) && saved.squares.length === SIZE * SIZE) return saved;
    } catch (problem) {
      // nothing saved yet, or it couldn't be read
    }
    return blankCard();
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (problem) {
      // the card keeps working; it just won't be there next visit
    }
  }

  const state = load();
  state.squares[FREE].done = true;
  if (!INKS.includes(state.ink)) state.ink = "cobalt";
  // stickers from before pasting existed have no art, so they're dropped
  state.stickers = Array.isArray(state.stickers) ? state.stickers.filter((sticker) => typeof sticker.art === "string") : [];
  if (!Array.isArray(state.designs)) state.designs = [];
  if (!Array.isArray(state.filters)) state.filters = [];
  let mode = state.squares.some((square, index) => index !== FREE && square.text) ? "play" : "edit";
  let bingoCount = 0;
  let editing = null;

  function lines() {
    const all = [];
    for (let row = 0; row < SIZE; row++) all.push([...Array(SIZE)].map((unused, col) => row * SIZE + col));
    for (let col = 0; col < SIZE; col++) all.push([...Array(SIZE)].map((unused, row) => row * SIZE + col));
    all.push([...Array(SIZE)].map((unused, step) => step * SIZE + step));
    all.push([...Array(SIZE)].map((unused, step) => step * SIZE + (SIZE - 1 - step)));
    return all;
  }
  const LINES = lines();

  function completedLines() {
    return LINES.filter((line) => line.every((index) => state.squares[index].done));
  }

  // long goals shrink a little to stay inside their square, but never below a readable size;
  // the extra room is for the saved picture, which measures text a touch wider than the page
  function fitText(square) {
    const words = square.querySelector(".words");
    if (!words) return;
    let size = 13;
    square.style.setProperty("--fit", `${size}px`);
    while (size > 10 && (words.scrollHeight > square.clientHeight - 8 || words.scrollWidth > square.clientWidth - 10)) {
      size -= 0.5;
      square.style.setProperty("--fit", `${size}px`);
    }
  }

  function render() {
    const winning = new Set(completedLines().flat());
    grid.replaceChildren(
      ...state.squares.map((square, index) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "square";
        cell.dataset.index = index;
        cell.setAttribute("role", "gridcell");
        const isFree = index === FREE;
        if (isFree) cell.classList.add("free");
        if (square.done) cell.classList.add("done");
        if (square.done && winning.has(index)) cell.classList.add("in-line");
        if (!square.text && !isFree) cell.classList.add("empty");

        const stamp = document.createElement("span");
        stamp.className = "stamp";
        stamp.style.backgroundImage = `url(${heartImage})`;
        cell.append(stamp);

        const label = isFree ? "free" : square.text;
        if (label) {
          const words = document.createElement("span");
          words.className = "words";
          words.textContent = label;
          cell.append(words);
        }

        const name = isFree ? "free square" : square.text || "empty square";
        const done = square.done ? ", stamped" : "";
        cell.setAttribute("aria-label", `${name}${done}`);
        return cell;
      }),
    );
    requestAnimationFrame(() => grid.querySelectorAll(".square").forEach(fitText));
    updateTotals();
  }

  function updateTotals() {
    const goals = state.squares.filter((square, index) => index !== FREE && square.text).length;
    const done = state.squares.filter((square, index) => index !== FREE && square.text && square.done).length;
    const bingos = completedLines().length;
    document.getElementById("total-goals").textContent = `${goals}/24`;
    document.getElementById("total-done").textContent = done;
    document.getElementById("total-bingos").textContent = bingos;
    if (bingos > bingoCount) celebrate(bingos);
    bingoCount = bingos;
    drawBarcode();
  }

  const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function drawBarcode() {
    barcode.style.backgroundImage = `url(${Dither.barcode(state.player, cssColor("--ink"))})`;
    barcode.style.backgroundSize = "100% 100%";
  }

  // switching ink swaps the page's colors, then redraws the pixel art in the new ink
  function applyInk(name, shouldRender) {
    state.ink = name;
    document.documentElement.dataset.ink = name;
    inkButtons.forEach((button) => button.setAttribute("aria-checked", String(button.dataset.ink === name)));
    const ink = cssColor("--ink");
    heartImage = Dither.heart(ink);
    document.querySelector(".sparkle-top").style.backgroundImage = `url(${Dither.sparkle(ink)})`;
    document.querySelector(".sparkle-side").style.backgroundImage = `url(${Dither.sparkle(ink, 22, 4)})`;
    themeColor.setAttribute("content", cssColor("--night"));
    renderTray();
    renderStickers();
    if (shouldRender) render();
  }

  inkButtons.forEach((button) => button.addEventListener("click", () => {
    applyInk(button.dataset.ink, true);
    save();
  }));

  let stampTimer = null;
  function celebrate(count) {
    bingoStamp.textContent = count > 1 ? `bingo ×${count}` : "bingo!";
    bingoStamp.classList.add("show");
    clearTimeout(stampTimer);
    stampTimer = setTimeout(() => bingoStamp.classList.remove("show"), 1800);
  }

  function setMode(next) {
    finishEditing(true);
    mode = next;
    modes.dataset.mode = mode;
    modeButtons.forEach((button) => button.setAttribute("aria-checked", String(button.dataset.mode === mode)));
    filters.hidden = mode !== "edit";
    decoratePanel.hidden = mode !== "decorate";
    card.classList.toggle("decorating", mode === "decorate");
    if (mode !== "decorate") selectSticker(null);
    const hints = {
      edit: "tap a square to write a goal. drag the card to tilt it.",
      play: "tap a goal when you do it. get five in a row for bingo.",
      decorate: "paste dot art, then drag the stamp anywhere on the card.",
    };
    hint.textContent = hints[mode];
    renderStickers();
  }

  function startEditing(cell) {
    const index = Number(cell.dataset.index);
    if (index === FREE) return;
    finishEditing(true);
    const field = document.createElement("textarea");
    field.className = "square-edit";
    field.maxLength = MAX_LETTERS;
    field.value = state.squares[index].text;
    field.setAttribute("aria-label", "goal for this square");
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        finishEditing(true);
      } else if (event.key === "Escape") {
        finishEditing(false);
      }
    });
    field.addEventListener("blur", () => finishEditing(true));
    cell.append(field);
    editing = { index, field };
    field.focus();
    field.select();
  }

  function finishEditing(keep) {
    if (!editing) return;
    const { index, field } = editing;
    editing = null;
    if (keep) {
      const text = field.value.replace(/\s+/g, " ").trim().slice(0, MAX_LETTERS);
      const before = state.squares[index].text;
      state.squares[index].text = text;
      if (text !== before) delete state.squares[index].pack;
      if (!text) state.squares[index].done = false;
      save();
    }
    render();
    grid.querySelector(`[data-index="${index}"]`)?.focus({ preventScroll: true });
  }

  function toggle(cell) {
    const index = Number(cell.dataset.index);
    if (index === FREE) return;
    const square = state.squares[index];
    if (!square.text) {
      say("write a goal here first: switch to write.");
      return;
    }
    square.done = !square.done;
    save();
    render();
    grid.querySelector(`[data-index="${index}"]`)?.focus({ preventScroll: true });
  }

  function say(message) {
    status.textContent = message;
  }

  grid.addEventListener("click", (event) => {
    const cell = event.target.closest(".square");
    if (!cell || dragMoved || event.target.closest(".square-edit")) return;
    // a space typed in the open editor can reach its square as a click, which would close the editor mid-word
    if (editing && editing.index === Number(cell.dataset.index)) return;
    if (mode === "edit") startEditing(cell);
    else if (mode === "play") toggle(cell);
  });

  modeButtons.forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));

  playerInput.value = state.player;
  playerInput.addEventListener("input", () => {
    state.player = playerInput.value.slice(0, 22);
    save();
    drawBarcode();
  });

  // each ticked kind fills empty squares in turn; a square filled this way remembers its kind, so unticking
  // takes back only the ideas it added and never a goal someone typed or already stamped
  function applyFilters() {
    const ticked = filterBoxes.filter((box) => box.checked).map((box) => box.value);
    state.filters = ticked;
    // ideas added by ticking, in squares not yet stamped, are handed out again so every ticked kind gets a share;
    // ideas already on the card are used first, so ticking one more kind swaps out as few squares as it can
    const before = state.squares.map((square) => square.text);
    const kept = {};
    let removed = 0;
    state.squares.forEach((square, index) => {
      if (index === FREE || !square.pack || square.done) return;
      if (ticked.includes(square.pack)) (kept[square.pack] ||= []).push(square.text);
      else removed++;
      square.text = "";
      delete square.pack;
    });
    const used = new Set(state.squares.map((square) => square.text));
    const pools = ticked.map((name) => {
      const mine = kept[name] || [];
      const fresh = IDEA_PACKS[name].filter((idea) => !used.has(idea) && !mine.includes(idea)).sort(() => Math.random() - 0.5);
      return { name, ideas: [...fresh, ...mine.reverse()] };
    });
    let turn = 0;
    state.squares.forEach((square, index) => {
      if (index === FREE || square.text) return;
      for (let tries = 0; tries < pools.length; tries++) {
        const pool = pools[(turn + tries) % pools.length];
        if (pool.ideas.length) {
          square.text = pool.ideas.pop();
          square.pack = pool.name;
          turn = (turn + tries + 1) % pools.length;
          break;
        }
      }
    });
    const filled = state.squares.filter((square, index) => square.text && square.text !== before[index]).length;
    save();
    render();
    return { filled, removed };
  }

  filterBoxes.forEach((box) => box.addEventListener("change", () => {
    const { filled, removed } = applyFilters();
    const plural = (count) => (count === 1 ? "square" : "squares");
    if (box.checked && filled) say(`added ${box.value} ideas to ${filled} ${plural(filled)}. tap any to change it.`);
    else if (box.checked) say("no squares to fill: they're all your own goals or stamped.");
    else if (removed) say(`took ${box.value} ideas off the card${filled ? ` and refilled ${filled} ${plural(filled)}` : ""}.`);
    else say(`${box.value} is off. its stamped squares stay.`);
  }));

  // drag to tilt: the card leans toward your finger and settles back when you let go
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let dragStart = null;
  let dragMoved = false;

  function tilt(acrossDeg, downDeg) {
    card.style.setProperty("--tilt-y", `${acrossDeg}deg`);
    card.style.setProperty("--tilt-x", `${downDeg}deg`);
  }

  card.addEventListener("pointerdown", (event) => {
    if (reduceMotion.matches || mode === "decorate" || event.target.closest(".square-edit, input")) return;
    dragStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    dragMoved = false;
  });

  card.addEventListener("pointermove", (event) => {
    if (reduceMotion.matches || mode === "decorate") return;
    if (dragStart && event.pointerId === dragStart.id) {
      const across = event.clientX - dragStart.x;
      const down = event.clientY - dragStart.y;
      if (!dragMoved && Math.hypot(across, down) > 8) {
        dragMoved = true;
        card.classList.add("dragging");
        card.setPointerCapture(event.pointerId);
      }
      if (dragMoved) tilt(Math.max(-28, Math.min(28, across / 5)), Math.max(-18, Math.min(18, -down / 7)));
    } else if (event.pointerType === "mouse") {
      // with a mouse, the card leans a little toward the pointer even without dragging
      const box = card.getBoundingClientRect();
      const across = (event.clientX - box.left) / box.width - 0.5;
      const down = (event.clientY - box.top) / box.height - 0.5;
      tilt(across * 8, -down * 6);
    }
  });

  function endDrag() {
    if (!dragStart) return;
    dragStart = null;
    card.classList.remove("dragging");
    tilt(0, 0);
    // let the click that ends a drag pass without stamping or opening a square
    setTimeout(() => { dragMoved = false; }, 0);
  }

  card.addEventListener("pointerup", endDrag);
  card.addEventListener("pointercancel", endDrag);
  card.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !dragStart) tilt(0, 0);
  });

  // decorating: designs come from dot art people paste (from emojicombos.com or anywhere), drawn in the card's ink.
  // stickers are placed by their middle, as a share of the card's width and height, so they stay put at any size
  const MAX_DESIGNS = 24;
  const pasteBox = document.getElementById("paste");
  const addArtButton = document.getElementById("add-art");

  function renderTray() {
    const ink = cssColor("--ink");
    // the starter designs come first, then anything pasted, newest first
    const designs = [
      ...STARTER_DESIGNS.map((design) => ({ art: design.art, label: `stamp ${design.label}` })),
      ...state.designs.map((art, index) => ({ art, label: `stamp pasted design ${index + 1} again` })),
    ];
    tray.replaceChildren(...designs.map(({ art, label }) => {
      const picture = Stickers.draw(art, ink);
      if (!picture) return document.createComment("empty design");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "design";
      button.setAttribute("aria-label", label);
      const image = document.createElement("img");
      image.alt = "";
      image.src = picture.url;
      button.append(image);
      button.addEventListener("click", () => addSticker(art));
      return button;
    }));
  }

  function renderStickers() {
    const ink = cssColor("--ink");
    stickerLayer.replaceChildren(...state.stickers.map((sticker) => {
      const picture = Stickers.draw(sticker.art, ink);
      if (!picture) return document.createComment("empty sticker");
      const piece = document.createElement("button");
      piece.type = "button";
      piece.className = "sticker";
      piece.dataset.id = sticker.id;
      piece.tabIndex = mode === "decorate" ? 0 : -1;
      piece.setAttribute("aria-label", "dot art stamp");
      piece.style.left = `${sticker.x * 100}%`;
      piece.style.top = `${sticker.y * 100}%`;
      piece.style.setProperty("--size", sticker.size);
      piece.style.setProperty("--turn", `${sticker.turn}deg`);
      piece.style.setProperty("--shape", String(1 / picture.ratio));
      if (sticker.id === selectedSticker) piece.classList.add("selected");
      const image = document.createElement("img");
      image.alt = "";
      image.src = picture.url;
      piece.append(image);
      return piece;
    }));
  }

  function selectSticker(id) {
    selectedSticker = id;
    stickerTools.hidden = !id;
    stickerLayer.querySelectorAll(".sticker").forEach((piece) => piece.classList.toggle("selected", piece.dataset.id === id));
  }

  function addSticker(art) {
    const sticker = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      art,
      x: 0.3 + Math.random() * 0.4,
      y: 0.12 + Math.random() * 0.15,
      size: 0.34,
      turn: Math.round((Math.random() - 0.5) * 16),
    };
    state.stickers.push(sticker);
    save();
    renderStickers();
    selectSticker(sticker.id);
    say("stamped. drag it where you want it.");
  }

  addArtButton.addEventListener("click", () => {
    const art = Stickers.clean(pasteBox.value);
    if (!Stickers.looksLikeDotArt(art)) {
      say("that doesn't look like dot art. copy a design made of braille dots, like ⣿⣶⡀.");
      return;
    }
    state.designs = [art, ...state.designs.filter((saved) => saved !== art)].slice(0, MAX_DESIGNS);
    pasteBox.value = "";
    addSticker(art);
    renderTray();
  });

  function changeSticker(tool) {
    const index = state.stickers.findIndex((item) => item.id === selectedSticker);
    if (index < 0) return;
    const sticker = state.stickers[index];
    if (tool === "smaller") sticker.size = Math.max(0.1, sticker.size * 0.85);
    if (tool === "bigger") sticker.size = Math.min(0.75, sticker.size * 1.18);
    if (tool === "turn") sticker.turn = (sticker.turn + 15) % 360;
    if (tool === "remove") {
      state.stickers.splice(index, 1);
      selectedSticker = null;
      stickerTools.hidden = true;
      say("removed the stamp.");
    }
    save();
    renderStickers();
  }

  stickerTools.addEventListener("click", (event) => {
    const button = event.target.closest(".tool");
    if (button) changeSticker(button.dataset.tool);
  });

  // dragging a sticker: it follows the finger, and may hang a little past the card's edges
  let stickerDrag = null;
  stickerLayer.addEventListener("pointerdown", (event) => {
    const piece = event.target.closest(".sticker");
    if (!piece || mode !== "decorate") return;
    event.preventDefault();
    selectSticker(piece.dataset.id);
    stickerDrag = { id: piece.dataset.id, piece, pointer: event.pointerId };
    // capture keeps the drag going if the finger slides off the sticker; it can be refused, and the drag still works
    try { piece.setPointerCapture(event.pointerId); } catch (problem) { /* keep dragging without it */ }
  });

  stickerLayer.addEventListener("pointermove", (event) => {
    if (!stickerDrag || event.pointerId !== stickerDrag.pointer) return;
    const box = card.getBoundingClientRect();
    const sticker = state.stickers.find((item) => item.id === stickerDrag.id);
    if (!sticker) return;
    sticker.x = Math.max(-0.08, Math.min(1.08, (event.clientX - box.left) / box.width));
    sticker.y = Math.max(-0.04, Math.min(1.04, (event.clientY - box.top) / box.height));
    stickerDrag.piece.style.left = `${sticker.x * 100}%`;
    stickerDrag.piece.style.top = `${sticker.y * 100}%`;
  });

  function endStickerDrag() {
    if (!stickerDrag) return;
    stickerDrag = null;
    save();
  }

  stickerLayer.addEventListener("pointerup", endStickerDrag);
  stickerLayer.addEventListener("pointercancel", endStickerDrag);

  // with a keyboard: arrows nudge the chosen sticker, plus and minus resize it, delete removes it
  stickerLayer.addEventListener("keydown", (event) => {
    const piece = event.target.closest(".sticker");
    if (!piece || mode !== "decorate") return;
    selectSticker(piece.dataset.id);
    const sticker = state.stickers.find((item) => item.id === piece.dataset.id);
    const nudge = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[event.key];
    if (nudge) {
      event.preventDefault();
      sticker.x = Math.max(-0.08, Math.min(1.08, sticker.x + nudge[0]));
      sticker.y = Math.max(-0.04, Math.min(1.04, sticker.y + nudge[1]));
      save();
      renderStickers();
      stickerLayer.querySelector(`[data-id="${sticker.id}"]`)?.focus();
    } else if (event.key === "+" || event.key === "=") {
      changeSticker("bigger");
      stickerLayer.querySelector(`[data-id="${sticker.id}"]`)?.focus();
    } else if (event.key === "-") {
      changeSticker("smaller");
      stickerLayer.querySelector(`[data-id="${sticker.id}"]`)?.focus();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      changeSticker("remove");
    }
  });

  // save image: the card lies flat for the picture, then it's shared on phones or downloaded elsewhere
  saveButton.addEventListener("click", async () => {
    finishEditing(true);
    if (!window.modernScreenshot) {
      say("couldn't load the picture maker. try again in a moment.");
      return;
    }
    saveButton.disabled = true;
    saveButton.textContent = "making it…";
    const stage = document.querySelector(".stage");
    card.classList.add("capturing");
    stage.classList.add("capturing");
    // the picture maker draws placeholders even when css hides them, so an empty name is left blank instead
    const placeholder = playerInput.placeholder;
    playerInput.placeholder = "";
    tilt(0, 0);
    try {
      await document.fonts.ready;
      const blob = await modernScreenshot.domToBlob(stage, {
        scale: 3,
        backgroundColor: cssColor("--night"),
        type: "image/png",
      });
      const file = new File([blob], "2027-bingo.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ files: [file] });
        say("");
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 4000);
        say("saved as 2027-bingo.png");
      }
    } catch (problem) {
      if (problem && problem.name === "AbortError") say("");
      else say("couldn't make the picture. try a screenshot instead.");
    } finally {
      card.classList.remove("capturing");
      stage.classList.remove("capturing");
      playerInput.placeholder = placeholder;
      saveButton.disabled = false;
      saveButton.textContent = "save image";
    }
  });

  // a card that already has bingos shouldn't celebrate again every time it opens
  bingoCount = completedLines().length;
  applyInk(state.ink, false);
  filterBoxes.forEach((box) => { box.checked = state.filters.includes(box.value); });
  setMode(mode);
  render();
})();
