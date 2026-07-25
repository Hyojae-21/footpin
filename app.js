(function () {
  "use strict";

  var photos = (window.PHOTOS || []).slice();
  var flowView = document.getElementById("flowView");
  var gridView = document.getElementById("gridView");
  var modeBtn = document.getElementById("modeBtn");
  var counter = document.getElementById("counter");
  var hint = document.getElementById("hint");

  var lightbox = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbTitle = document.getElementById("lbTitle");
  var lbMeta = document.getElementById("lbMeta");
  var lbClose = document.getElementById("lbClose");
  var lbPrev = document.getElementById("lbPrev");
  var lbNext = document.getElementById("lbNext");

  var current = -1;
  var laneCount = 0;

  counter.textContent = String(photos.length).padStart(2, "0");

  function makeCard(photo, index) {
    var fig = document.createElement("figure");
    fig.className = "card";
    fig.dataset.index = index;
    fig.tabIndex = 0;

    var img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = photo.title || "사진";
    img.src = photo.src;
    img.addEventListener("load", function () {
      img.classList.add("loaded");
    });

    var cap = document.createElement("figcaption");
    var t = document.createElement("span");
    t.textContent = photo.title || "";
    var m = document.createElement("span");
    m.textContent = photo.place || "";
    cap.appendChild(t);
    cap.appendChild(m);

    fig.appendChild(img);
    fig.appendChild(cap);
    return fig;
  }

  function desiredLaneCount() {
    return window.innerWidth >= 720 ? 4 : 2;
  }

  function buildFlow() {
    laneCount = desiredLaneCount();
    flowView.innerHTML = "";
    flowView.style.gridTemplateColumns = "repeat(" + laneCount + ", 1fr)";

    var buckets = [];
    for (var i = 0; i < laneCount; i++) buckets.push([]);
    photos.forEach(function (p, i) {
      buckets[i % laneCount].push(i);
    });

    buckets.forEach(function (indices, laneIdx) {
      var lane = document.createElement("div");
      lane.className = "lane";
      lane.dataset.dir = laneIdx % 2 === 0 ? "up" : "down";

      var track = document.createElement("div");
      track.className = "lane-track";
      // 같은 목록을 두 번 넣어 끊김 없이 반복(-50% 이동)
      for (var pass = 0; pass < 2; pass++) {
        indices.forEach(function (idx) {
          var card = makeCard(photos[idx], idx);
          if (pass === 1) card.setAttribute("aria-hidden", "true");
          track.appendChild(card);
        });
      }
      track.style.setProperty("--dur", 34 + laneIdx * 9 + "s");

      lane.appendChild(track);
      flowView.appendChild(lane);
    });
  }

  function buildGrid() {
    gridView.innerHTML = "";
    photos.forEach(function (p, i) {
      gridView.appendChild(makeCard(p, i));
    });
  }

  /* ---------- 모드 전환 ---------- */
  function setMode(mode) {
    var isGrid = mode === "grid";
    flowView.hidden = isGrid;
    gridView.hidden = !isGrid;
    modeBtn.textContent = isGrid ? "flow" : "grid";
    modeBtn.setAttribute("aria-pressed", isGrid ? "true" : "false");
    hint.textContent = isGrid
      ? "탭하면 크게 봐요"
      : "사진을 길게 누르면 멈춰요 · 탭하면 크게 봐요";
  }

  modeBtn.addEventListener("click", function () {
    setMode(gridView.hidden ? "grid" : "flow");
  });

  /* ---------- 흐름 일시정지 ---------- */
  function pause() { flowView.classList.add("paused"); }
  function resume() { flowView.classList.remove("paused"); }

  flowView.addEventListener("pointerdown", pause);
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (e) {
    flowView.addEventListener(e, resume);
  });
  flowView.addEventListener("mouseenter", pause);
  flowView.addEventListener("mouseleave", resume);

  /* ---------- 라이트박스 ---------- */
  function openLightbox(index) {
    current = ((index % photos.length) + photos.length) % photos.length;
    var p = photos[current];
    lbImg.src = p.src;
    lbImg.alt = p.title || "사진";
    lbTitle.textContent = p.title || "";
    lbMeta.textContent = [p.place, p.date].filter(Boolean).join("  ·  ");
    lightbox.hidden = false;
    document.body.classList.add("lb-open");
    pause();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove("lb-open");
    current = -1;
    resume();
  }

  function cardClick(event) {
    var card = event.target.closest(".card");
    if (!card) return;
    openLightbox(Number(card.dataset.index));
  }

  flowView.addEventListener("click", cardClick);
  gridView.addEventListener("click", cardClick);

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", function () { openLightbox(current - 1); });
  lbNext.addEventListener("click", function () { openLightbox(current + 1); });
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", function (e) {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(current - 1);
    if (e.key === "ArrowRight") openLightbox(current + 1);
  });

  // 라이트박스 스와이프
  var startX = null;
  lightbox.addEventListener("touchstart", function (e) {
    startX = e.touches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) openLightbox(current + (dx < 0 ? 1 : -1));
    startX = null;
  });

  /* ---------- 리사이즈 시 레인 수 재조정 ---------- */
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (desiredLaneCount() !== laneCount) buildFlow();
    }, 200);
  });

  /* ---------- init ---------- */
  buildFlow();
  buildGrid();
  setMode("flow");
  setTimeout(function () { hint.classList.add("hidden"); }, 5000);
})();
