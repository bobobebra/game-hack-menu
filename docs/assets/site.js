/* Game Hack Menu — gallery and player shell
   No dependencies, no build step. Every URL here is relative so the site works
   from a GitHub Pages project path such as /game-hack-menu/. */

(() => {
  "use strict";

  const SITE_TITLE = "Game Hack Menu";

  const CATEGORIES = {
    arcade: { label: "Arcade", tone: "tangerine" },
    racing: { label: "Racing & sports", tone: "butter" },
    puzzle: { label: "Puzzle", tone: "aqua" },
    online: { label: "Online", tone: "lilac" },
    idle: { label: "Idle & rhythm", tone: "cobalt" },
  };
  const CATEGORY_ORDER = ["arcade", "racing", "puzzle", "online", "idle"];

  // Order here is the order of the public index. Category names and feature
  // labels come from the game READMEs; helpers for online games are labelled
  // as helpers, not as server-side edits.
  const GAMES = [
    {
      slug: "snow-rider-3d",
      title: "Snow Rider 3D",
      category: "arcade",
      mono: "SR",
      pattern: "stripes",
      tags: ["God mode", "Time warp", "Save editor"],
    },
    {
      slug: "geometry-dash-lite",
      title: "Geometry Dash Lite",
      category: "arcade",
      mono: "GD",
      pattern: "checker",
      tags: ["God mode", "Time warp", "Unlock everything"],
    },
    {
      slug: "slope",
      title: "Slope",
      category: "arcade",
      mono: "SL",
      pattern: "stripes",
      tags: ["God mode", "Time warp", "High score editor"],
    },
    {
      slug: "run-3",
      title: "Run 3",
      category: "arcade",
      mono: "R3",
      pattern: "grid",
      tags: ["God mode", "Time warp", "Restart level"],
    },
    {
      slug: "moto-x3m",
      title: "Moto X3M",
      category: "racing",
      mono: "MX",
      pattern: "checker",
      tags: ["God mode", "Time warp", "Unlock all levels"],
    },
    {
      slug: "tunnel-rush",
      title: "Tunnel Rush",
      category: "arcade",
      mono: "TR",
      pattern: "rings",
      tags: ["God mode", "Time warp", "Unlock levels"],
    },
    {
      slug: "drift-boss",
      title: "Drift Boss",
      category: "racing",
      mono: "DB",
      pattern: "stripes",
      tags: ["God mode", "Time warp", "Score editor"],
    },
    {
      slug: "2048",
      title: "2048",
      category: "puzzle",
      mono: "2048",
      pattern: "grid",
      tags: ["God mode", "Undo history", "2048 tile"],
    },
    {
      slug: "chrome-dino",
      title: "Chrome Dino",
      category: "arcade",
      mono: "CD",
      pattern: "dots",
      tags: ["God mode", "Time warp", "Clear obstacles"],
    },
    {
      slug: "ovo",
      title: "OvO",
      category: "arcade",
      mono: "OV",
      pattern: "dots",
      tags: ["God mode", "Time warp", "Unlock all levels"],
    },
    {
      slug: "fireboy-and-watergirl",
      title: "Fireboy and Watergirl",
      category: "puzzle",
      mono: "FW",
      pattern: "checker",
      tags: ["God mode", "Time warp", "Unlock all levels"],
    },
    {
      slug: "slither-io",
      title: "Slither.io",
      category: "online",
      mono: "SI",
      pattern: "rings",
      tags: ["Camera zoom", "Boost toggle", "Helper mode"],
    },
    {
      slug: "agar-io",
      title: "Agar.io",
      category: "online",
      mono: "AG",
      pattern: "dots",
      tags: ["Camera zoom", "Display toggles", "Input macros"],
    },
    {
      slug: "cookie-clicker",
      title: "Cookie Clicker",
      category: "idle",
      mono: "CC",
      pattern: "dots",
      tags: ["Add cookies", "Time warp", "Unlock everything"],
    },
    {
      slug: "friday-night-funkin",
      title: "Friday Night Funkin'",
      category: "idle",
      mono: "FN",
      pattern: "waves",
      tags: ["Auto play", "Song speed", "Complete song"],
    },
    {
      slug: "stickman-hook",
      title: "Stickman Hook",
      category: "arcade",
      mono: "SH",
      pattern: "stripes",
      tags: ["God mode", "Time warp", "Level select"],
    },
    {
      slug: "paper-io-2",
      title: "Paper.io 2",
      category: "online",
      mono: "P2",
      pattern: "grid",
      tags: ["Camera zoom", "Hide HUD", "Helper mode"],
    },
    {
      slug: "retro-bowl",
      title: "Retro Bowl",
      category: "racing",
      mono: "RB",
      pattern: "checker",
      tags: ["Infinite credits", "Time warp", "Fan rating 100%"],
    },
    {
      slug: "basketball-stars",
      title: "Basketball Stars",
      category: "racing",
      mono: "BS",
      pattern: "rings",
      tags: ["Game speed", "Freeze clock", "Score buttons"],
    },
    {
      slug: "little-alchemy-2",
      title: "Little Alchemy 2",
      category: "puzzle",
      mono: "LA",
      pattern: "grid",
      tags: ["Unlock all elements", "Time warp", "Recipe lookup"],
    },
  ];

  const bySlug = new Map(GAMES.map((game) => [game.slug, game]));

  const state = {
    filter: "all",
    preview: null,
    playing: null,
    loadId: 0,
    loadTimer: 0,
    savedScroll: 0,
    returnFocusSlug: null,
    frame: null,
  };

  const rowEntries = [];

  const $ = (id) => document.getElementById(id);
  const refs = {
    html: document.documentElement,
    gallery: $("gallery"),
    player: $("player"),
    playerTitle: $("player-title"),
    playerBack: $("player-back"),
    statusBack: $("status-back"),
    reloadBtn: $("reload-btn"),
    fullscreenBtn: $("fullscreen-btn"),
    playerStage: $("player-stage"),
    stageStatus: $("stage-status"),
    statusFallback: $("status-fallback"),
    statusMono: $("status-mono"),
    statusTitle: $("status-title"),
    statusDetail: $("status-detail"),
    statusActions: $("status-actions"),
    retryBtn: $("retry-btn"),
    filters: $("filters"),
    gameList: $("game-list"),
    resultCount: $("result-count"),
    previewFallback: $("preview-fallback"),
    previewMono: $("preview-mono"),
    previewImg: $("preview-img"),
    previewCat: $("preview-cat"),
    previewTitle: $("preview-title"),
    previewTags: $("preview-tags"),
    previewPlay: $("preview-play"),
    previewPlayLabel: $("preview-play-label"),
  };

  const SVG_NS = "http://www.w3.org/2000/svg";

  function icon(id) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", `#${id}`);
    svg.appendChild(use);
    return svg;
  }

  function gameUrl(slug) {
    return `play/${slug}/index.html`;
  }

  function thumbUrl(slug) {
    return `thumbs/${slug}.png`;
  }

  function paintFallback(fallback, mono, game) {
    const category = CATEGORIES[game.category];
    fallback.dataset.tone = category.tone;
    fallback.dataset.pattern = game.pattern;
    fallback.dataset.len = String(game.mono.length);
    mono.textContent = game.mono;
  }

  // Keep the CSS fallback visible underneath; a missing thumb simply hides
  // the <img> so the tile stays complete without any placeholder swap.
  function loadArtImage(img, src, alt) {
    img.alt = alt;
    img.classList.remove("is-missing");
    img.onload = () => img.classList.remove("is-missing");
    img.onerror = () => img.classList.add("is-missing");
    img.src = src;
  }

  function tagNodes(tags) {
    return tags.map((label) => {
      const li = document.createElement("li");
      li.className = "tag";
      li.textContent = label;
      return li;
    });
  }

  function selectPreview(slug) {
    const game = bySlug.get(slug);
    if (!game || state.preview === slug) return;
    state.preview = slug;
    const category = CATEGORIES[game.category];

    paintFallback(refs.previewFallback, refs.previewMono, game);
    loadArtImage(refs.previewImg, thumbUrl(game.slug), `${game.title} preview`);

    refs.previewCat.dataset.tone = category.tone;
    refs.previewCat.textContent = category.label;
    refs.previewTitle.textContent = game.title;
    refs.previewTags.replaceChildren(...tagNodes(game.tags));
    refs.previewPlay.href = `#/play/${game.slug}`;
    refs.previewPlayLabel.textContent = `Play ${game.title}`;

    rowEntries.forEach(({ anchor, game: rowGame }) => {
      anchor.classList.toggle("is-preview", rowGame.slug === slug);
    });
  }

  function buildList() {
    const fragment = document.createDocumentFragment();

    GAMES.forEach((game) => {
      const category = CATEGORIES[game.category];

      const item = document.createElement("li");
      item.className = "game-item";

      const anchor = document.createElement("a");
      anchor.className = "game-row";
      anchor.href = `#/play/${game.slug}`;
      anchor.dataset.slug = game.slug;
      anchor.dataset.category = game.category;

      const art = document.createElement("div");
      art.className = "row-art art";
      const fallback = document.createElement("div");
      fallback.className = "art-fallback";
      fallback.setAttribute("aria-hidden", "true");
      const mono = document.createElement("span");
      mono.className = "art-mono";
      paintFallback(fallback, mono, game);
      fallback.appendChild(mono);

      const img = document.createElement("img");
      img.className = "art-img";
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 640;
      img.height = 360;
      loadArtImage(img, thumbUrl(game.slug), "");
      art.append(fallback, img);

      const body = document.createElement("div");
      body.className = "row-body";

      const text = document.createElement("div");
      text.className = "row-text";

      const head = document.createElement("div");
      head.className = "row-head";
      const title = document.createElement("h3");
      title.className = "row-title";
      title.textContent = game.title;
      const pill = document.createElement("span");
      pill.className = "cat-pill";
      pill.dataset.tone = category.tone;
      pill.textContent = category.label;
      head.append(title, pill);

      const tags = document.createElement("ul");
      tags.className = "row-tags";
      tags.append(...tagNodes(game.tags));
      text.append(head, tags);

      const cta = document.createElement("span");
      cta.className = "row-cta";
      cta.append(icon("icon-play"), document.createTextNode("Play"));
      body.append(text, cta);

      anchor.append(art, body);

      anchor.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") selectPreview(game.slug);
      });
      anchor.addEventListener("focus", () => selectPreview(game.slug));

      item.appendChild(anchor);
      fragment.appendChild(item);
      rowEntries.push({ anchor, item, game });
    });

    refs.gameList.replaceChildren(fragment);
  }

  function buildFilters() {
    const definitions = [
      { id: "all", label: "All", count: GAMES.length },
      ...CATEGORY_ORDER.map((id) => ({
        id,
        label: CATEGORIES[id].label,
        count: GAMES.filter((game) => game.category === id).length,
      })),
    ];

    const fragment = document.createDocumentFragment();
    definitions.forEach((definition) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-btn";
      button.dataset.filter = definition.id;
      button.setAttribute("aria-pressed", String(definition.id === "all"));

      const visible = document.createElement("span");
      visible.className = "filter-content";
      const label = document.createElement("span");
      label.textContent = definition.label;
      const count = document.createElement("span");
      count.className = "filter-count";
      count.textContent = String(definition.count);
      visible.append(label, " ", count);

      const suffix = document.createElement("span");
      suffix.className = "sr-only";
      suffix.textContent = " games";
      button.append(visible, suffix);

      button.addEventListener("click", () => applyFilter(definition.id));
      fragment.appendChild(button);
    });

    refs.filters.replaceChildren(fragment);
  }

  function applyFilter(filterId) {
    if (filterId !== "all" && !CATEGORIES[filterId]) return;
    state.filter = filterId;

    refs.filters.querySelectorAll(".filter-btn").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === filterId));
    });

    let visibleCount = 0;
    let firstVisible = null;

    rowEntries.forEach(({ item, game }) => {
      const show = filterId === "all" || game.category === filterId;
      item.hidden = !show;
      if (show) {
        visibleCount += 1;
        if (!firstVisible) firstVisible = game.slug;
      }
    });

    refs.resultCount.textContent =
      filterId === "all"
        ? `Showing all ${GAMES.length} games`
        : `Showing ${visibleCount} games in ${CATEGORIES[filterId].label}`;

    const current = state.preview ? bySlug.get(state.preview) : null;
    const currentVisible =
      current && (filterId === "all" || current.category === filterId);
    if (!currentVisible && firstVisible) selectPreview(firstVisible);
  }

  function setStatus(status, game) {
    refs.stageStatus.hidden = false;
    refs.stageStatus.dataset.state = status;
    paintFallback(refs.statusFallback, refs.statusMono, game);

    if (status === "loading") {
      refs.statusTitle.textContent = `Loading ${game.title}…`;
      refs.statusDetail.textContent = "";
      refs.statusDetail.hidden = true;
      refs.statusActions.hidden = true;
    } else {
      refs.statusTitle.textContent = `${game.title} couldn't load.`;
      refs.statusDetail.textContent = `The game page wasn't found at ${gameUrl(game.slug)}. Check that it is in place, then reload.`;
      refs.statusDetail.hidden = false;
      refs.statusActions.hidden = false;
    }
  }

  function hideStatus() {
    refs.stageStatus.hidden = true;
  }

  // A fresh iframe is created with its src already set and removed when the
  // player closes. Reusing one iframe and navigating it through about:blank
  // would add iframe entries to the browser's joint session history, which
  // makes the browser Back button stop leaving the player.
  function clearFrame() {
    if (!state.frame) return;
    state.frame.remove();
    state.frame = null;
  }

  function attachFrame(token, url, game) {
    clearFrame();

    const frame = document.createElement("iframe");
    frame.id = "game-frame";
    frame.className = "game-frame";
    frame.title = `${game.title} game`;
    frame.setAttribute("allow", "autoplay; fullscreen; gamepad");

    frame.addEventListener("load", () => {
      if (token !== state.loadId) return;
      clearTimeout(state.loadTimer);
      hideStatus();
    });

    frame.src = url;
    state.frame = frame;
    refs.playerStage.insertBefore(frame, refs.stageStatus);

    // If a wrapper never fires load, reveal whatever the frame has after a
    // short grace period rather than covering the game indefinitely.
    state.loadTimer = window.setTimeout(() => {
      if (token === state.loadId) hideStatus();
    }, 12000);
  }

  function beginLoad(slug) {
    const game = bySlug.get(slug);
    if (!game) return;

    const token = ++state.loadId;
    clearTimeout(state.loadTimer);
    clearFrame();

    setStatus("loading", game);

    const url = gameUrl(slug);

    if (window.location.protocol === "file:") {
      attachFrame(token, url, game);
      return;
    }

    fetch(url, { method: "HEAD", cache: "no-store" })
      .then((response) => {
        if (token !== state.loadId) return;
        if (!response.ok) {
          setStatus("missing", game);
          return;
        }
        attachFrame(token, url, game);
      })
      .catch(() => {
        if (token === state.loadId) setStatus("missing", game);
      });
  }

  function openPlayer(slug) {
    const game = bySlug.get(slug);
    if (!game) return;

    const active = document.activeElement;
    const activeRow =
      active && typeof active.closest === "function"
        ? active.closest(".game-row")
        : null;

    if (!state.playing) {
      state.savedScroll = window.scrollY;
      state.returnFocusSlug = activeRow ? activeRow.dataset.slug : state.preview;
    }

    state.playing = slug;
    refs.gallery.hidden = true;
    refs.player.hidden = false;
    refs.html.classList.add("is-playing");
    refs.playerTitle.textContent = game.title;
    document.title = `${game.title} — ${SITE_TITLE}`;
    window.scrollTo(0, 0);

    window.requestAnimationFrame(() => {
      if (state.playing === slug) {
        refs.playerBack.focus({ preventScroll: true });
      }
    });

    beginLoad(slug);
  }

  function closePlayer() {
    if (!state.playing) {
      refs.player.hidden = true;
      refs.gallery.hidden = false;
      refs.html.classList.remove("is-playing");
      document.title = SITE_TITLE;
      return;
    }

    state.loadId += 1;
    clearTimeout(state.loadTimer);
    clearFrame();
    refs.stageStatus.hidden = true;
    state.playing = null;

    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      const leavingFullscreen = document.exitFullscreen();
      if (leavingFullscreen && typeof leavingFullscreen.catch === "function") {
        leavingFullscreen.catch(() => {});
      }
    }

    refs.player.hidden = true;
    refs.gallery.hidden = false;
    refs.html.classList.remove("is-playing");
    document.title = SITE_TITLE;

    const savedScroll = state.savedScroll;
    const focusSlug = state.returnFocusSlug;
    state.returnFocusSlug = null;

    window.requestAnimationFrame(() => {
      // Return to the same index position in one jump.
      window.scrollTo({ top: savedScroll, left: 0, behavior: "instant" });
      if (focusSlug) {
        const row = refs.gameList.querySelector(`.game-row[data-slug="${focusSlug}"]`);
        if (row && !row.closest(".game-item").hidden) {
          row.focus({ preventScroll: true });
        }
      }
    });
  }

  function returnToGallery(event) {
    if (event) event.preventDefault();
    if (!state.playing) return;
    // Replace the player entry with the gallery entry instead of pushing a new
    // one, so pressing browser Back after leaving the player never bounces
    // straight back into the game. Works for deep links as well.
    window.history.replaceState(null, "", "#/");
    handleRoute();
  }

  function parseRoute() {
    const hash = window.location.hash || "";
    const match = hash.match(/^#\/play\/([^/?#]+)\/?$/);
    if (!match) return { view: "gallery" };
    let slug = match[1];
    try {
      slug = decodeURIComponent(slug);
    } catch (error) {
      // Keep the raw segment; it will fail the slug lookup below.
    }
    return { view: "player", slug };
  }

  function handleRoute() {
    const route = parseRoute();

    if (route.view === "player") {
      if (!bySlug.has(route.slug)) {
        window.history.replaceState(null, "", "#/");
        if (state.playing) closePlayer();
        return;
      }
      if (state.playing === route.slug) return;
      openPlayer(route.slug);
      return;
    }

    if (state.playing) {
      closePlayer();
    } else {
      refs.player.hidden = true;
      refs.gallery.hidden = false;
      refs.html.classList.remove("is-playing");
      document.title = SITE_TITLE;
    }
  }

  function fullscreenSupported() {
    return Boolean(
      document.fullscreenEnabled &&
        typeof refs.player.requestFullscreen === "function"
    );
  }

  function syncFullscreenButton() {
    const active = document.fullscreenElement === refs.player;
    refs.fullscreenBtn.setAttribute("aria-pressed", String(active));
    refs.fullscreenBtn.title = active ? "Exit fullscreen" : "Enter fullscreen";
  }

  function init() {
    buildList();
    buildFilters();
    selectPreview(GAMES[0].slug);
    applyFilter("all");

    refs.playerBack.addEventListener("click", returnToGallery);
    refs.statusBack.addEventListener("click", returnToGallery);
    refs.reloadBtn.addEventListener("click", () => {
      if (state.playing) beginLoad(state.playing);
    });
    refs.retryBtn.addEventListener("click", () => {
      if (state.playing) beginLoad(state.playing);
    });
    refs.fullscreenBtn.addEventListener("click", () => {
      if (!fullscreenSupported()) return;
      const request = document.fullscreenElement
        ? document.exitFullscreen()
        : refs.player.requestFullscreen();
      if (request && typeof request.catch === "function") {
        request.catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", syncFullscreenButton);

    if (!fullscreenSupported()) {
      refs.fullscreenBtn.hidden = true;
    } else {
      syncFullscreenButton();
    }

    window.addEventListener("hashchange", handleRoute);
    handleRoute();
  }

  init();
})();
