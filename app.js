(() => {
  const SIZE = 5;
  const FREE = 12;
  // the key keeps its first name so cards people already made still load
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

  const INKS = ["cobalt", "pink", "red", "purple", "green", "brown"];
  const inkButtons = [...document.querySelectorAll(".ink")];
  const filters = document.getElementById("filters");
  const ideaTabs = document.getElementById("idea-tabs");
  const ideaChips = document.getElementById("idea-chips");
  let ideaKind = Object.keys(IDEA_PACKS)[0];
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
  delete state.filters;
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
    if (typeof syncIdeaTicks === "function") syncIdeaTicks();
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
  }

  const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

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
      decorate: "tap a design or paste your own. drag to move, drag the corner dot or pinch to resize.",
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
      state.squares[index].text = text;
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
  });

  // every idea is its own chip, one kind at a time: tapping puts it in the first empty square,
  // tapping again takes it off unless that square is already stamped
  function buildIdeaTabs() {
    ideaTabs.replaceChildren(...Object.keys(IDEA_PACKS).map((kind) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "idea-tab";
      tab.setAttribute("role", "tab");
      tab.dataset.kind = kind;
      const name = document.createElement("span");
      name.textContent = kind;
      const badge = document.createElement("span");
      badge.className = "idea-badge";
      tab.append(name, badge);
      return tab;
    }));
  }

  function showIdeas(kind) {
    ideaKind = kind;
    ideaChips.replaceChildren(...IDEA_PACKS[kind].map((idea) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "idea-chip";
      chip.dataset.idea = idea;
      chip.textContent = idea;
      return chip;
    }));
    syncIdeaTicks();
  }

  // chips and counts follow the card, so a typed goal that matches an idea shows as added too
  function syncIdeaTicks() {
    const onCard = new Set(state.squares.map((square) => square.text));
    ideaTabs.querySelectorAll(".idea-tab").forEach((tab) => {
      const count = IDEA_PACKS[tab.dataset.kind].filter((idea) => onCard.has(idea)).length;
      tab.querySelector(".idea-badge").textContent = count ? String(count) : "";
      tab.setAttribute("aria-selected", String(tab.dataset.kind === ideaKind));
    });
    ideaChips.querySelectorAll(".idea-chip").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(onCard.has(chip.dataset.idea)));
    });
  }

  // randomize fills every square that's empty or holds an idea from the list with a random idea from any kind;
  // goals someone typed and squares already stamped are left alone, so pressing it again just re-rolls
  const ALL_IDEAS = [...new Set(Object.values(IDEA_PACKS).flat())];
  document.getElementById("randomize").addEventListener("click", () => {
    const listed = new Set(ALL_IDEAS);
    const open = state.squares
      .map((square, index) => index)
      .filter((index) => index !== FREE && !state.squares[index].done && (!state.squares[index].text || listed.has(state.squares[index].text)));
    if (!open.length) {
      say("every square is your own goal or stamped already.");
      return;
    }
    const kept = new Set(state.squares.filter((square, index) => !open.includes(index)).map((square) => square.text));
    const pool = ALL_IDEAS.filter((idea) => !kept.has(idea));
    for (let place = pool.length - 1; place > 0; place--) {
      const swap = Math.floor(Math.random() * (place + 1));
      [pool[place], pool[swap]] = [pool[swap], pool[place]];
    }
    open.forEach((index, turn) => { state.squares[index].text = pool[turn] || ""; });
    save();
    render();
    say(`rolled ${open.length} random ${open.length === 1 ? "idea" : "ideas"}. tap any square to change it.`);
  });

  const ideaToggle = document.getElementById("idea-toggle");
  const ideaBrowser = document.getElementById("idea-browser");
  ideaToggle.addEventListener("click", () => {
    const opening = ideaBrowser.hidden;
    ideaBrowser.hidden = !opening;
    ideaToggle.setAttribute("aria-expanded", String(opening));
    ideaToggle.textContent = opening ? "hide ideas" : "browse ideas";
  });

  ideaTabs.addEventListener("click", (event) => {
    const tab = event.target.closest(".idea-tab");
    if (!tab) return;
    showIdeas(tab.dataset.kind);
    ideaChips.scrollLeft = 0;
  });

  ideaChips.addEventListener("click", (event) => {
    const chip = event.target.closest(".idea-chip");
    if (!chip) return;
    const idea = chip.dataset.idea;
    const square = state.squares.find((spot, index) => index !== FREE && spot.text === idea);
    if (!square) {
      const index = state.squares.findIndex((spot, place) => place !== FREE && !spot.text);
      if (index < 0) {
        say("the card is full. tap an added idea to take it off, or clear a square.");
        return;
      }
      state.squares[index].text = idea;
      say(`added “${idea}”.`);
    } else if (square.done) {
      say(`“${idea}” is already stamped, so it stays.`);
      return;
    } else {
      square.text = "";
      say(`took off “${idea}”.`);
    }
    save();
    render();
  });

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
      const handle = document.createElement("span");
      handle.className = "resize-handle";
      handle.setAttribute("aria-hidden", "true");
      piece.append(image, handle);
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
    if (tool === "bigger") sticker.size = Math.min(1, sticker.size * 1.18);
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
  // one finger on a sticker moves it; the corner handle or a second finger resizes it.
  // a resize keeps the ratio between the finger's distance from the middle (or between two fingers) and the size
  const MIN_SIZE = 0.1;
  const MAX_SIZE = 1;
  const fingers = new Map();

  function stickerAt(id) {
    return state.stickers.find((item) => item.id === id);
  }

  function middleOf(piece) {
    const box = piece.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }

  function startResize(piece, from, distance) {
    const sticker = stickerAt(piece.dataset.id);
    stickerDrag = { id: piece.dataset.id, piece, resize: { from, distance: Math.max(distance, 8), size: sticker.size } };
  }

  stickerLayer.addEventListener("pointerdown", (event) => {
    const piece = event.target.closest(".sticker");
    if (!piece || mode !== "decorate") return;
    event.preventDefault();
    selectSticker(piece.dataset.id);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // capture keeps the gesture going if the finger slides off the sticker; it can be refused, and it still works
    try { piece.setPointerCapture(event.pointerId); } catch (problem) { /* keep going without it */ }
    const middle = middleOf(piece);
    if (event.target.closest(".resize-handle")) {
      startResize(piece, "middle", Math.hypot(event.clientX - middle.x, event.clientY - middle.y));
    } else if (fingers.size === 2 && stickerDrag && stickerDrag.id === piece.dataset.id) {
      const [first, second] = [...fingers.values()];
      startResize(piece, "fingers", Math.hypot(first.x - second.x, first.y - second.y));
    } else {
      stickerDrag = { id: piece.dataset.id, piece, pointer: event.pointerId };
    }
  });

  stickerLayer.addEventListener("pointermove", (event) => {
    if (!stickerDrag || !fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const sticker = stickerAt(stickerDrag.id);
    if (!sticker) return;
    const { resize, piece } = stickerDrag;
    if (resize) {
      let distance;
      if (resize.from === "fingers" && fingers.size >= 2) {
        const [first, second] = [...fingers.values()];
        distance = Math.hypot(first.x - second.x, first.y - second.y);
      } else {
        const middle = middleOf(piece);
        distance = Math.hypot(event.clientX - middle.x, event.clientY - middle.y);
      }
      sticker.size = Math.max(MIN_SIZE, Math.min(MAX_SIZE, resize.size * (distance / resize.distance)));
      piece.style.setProperty("--size", sticker.size);
      return;
    }
    if (event.pointerId !== stickerDrag.pointer) return;
    const box = stickerLayer.getBoundingClientRect();
    sticker.x = Math.max(-0.08, Math.min(1.08, (event.clientX - box.left) / box.width));
    sticker.y = Math.max(-0.04, Math.min(1.04, (event.clientY - box.top) / box.height));
    piece.style.left = `${sticker.x * 100}%`;
    piece.style.top = `${sticker.y * 100}%`;
  });

  function endStickerDrag(event) {
    fingers.delete(event.pointerId);
    if (!stickerDrag || fingers.size) return;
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
      const blob = await storyPicture(stage);
      const file = new File([blob], "2026-bingo.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ files: [file] });
        say("");
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 4000);
        say("saved as 2026-bingo.png");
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

  // the saved picture is an instagram story (1080 by 1920): the card is centered on the night sky,
  // kept clear of the top and bottom where the app puts its own buttons
  const STORY_WIDTH = 1080;
  const STORY_HEIGHT = 1920;
  const STORY_SIDE = 70;
  const STORY_TOP = 230;
  const STORY_BOTTOM = 260;

  async function storyPicture(stage) {
    const shot = await modernScreenshot.domToCanvas(stage, { scale: 3, backgroundColor: null });
    const story = document.createElement("canvas");
    story.width = STORY_WIDTH;
    story.height = STORY_HEIGHT;
    const context = story.getContext("2d");
    context.fillStyle = cssColor("--night");
    context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    const glow = context.createRadialGradient(STORY_WIDTH * 0.2, 0, 0, STORY_WIDTH * 0.2, 0, STORY_HEIGHT * 0.7);
    glow.addColorStop(0, cssColor("--glow-a"));
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    const room = { width: STORY_WIDTH - STORY_SIDE * 2, height: STORY_HEIGHT - STORY_TOP - STORY_BOTTOM };
    const fit = Math.min(room.width / shot.width, room.height / shot.height);
    const width = shot.width * fit;
    const height = shot.height * fit;
    context.drawImage(shot, (STORY_WIDTH - width) / 2, STORY_TOP + (room.height - height) / 2, width, height);
    return new Promise((resolve, reject) => story.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png"));
  }

  // a card that already has bingos shouldn't celebrate again every time it opens
  bingoCount = completedLines().length;
  applyInk(state.ink, false);
  buildIdeaTabs();
  showIdeas(ideaKind);
  setMode(mode);
  render();
})();
