(function () {
  "use strict";

  var projects = window.PROJECTS || [];
  var grid = document.getElementById("case-grid");
  var empty = document.getElementById("case-empty");
  var filters = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var cards = [];

  // ── Контакты: адреса в одном месте ───────────────
  var CONTACTS = {
    tg: "https://t.me/fedyashev_ag",
    mail: "mailto:fedyashev.ag@ya.ru"
  };

  Array.prototype.forEach.call(document.querySelectorAll("[data-key]"), function (el) {
    var href = CONTACTS[el.dataset.key];
    if (href) el.setAttribute("href", href);
  });

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function thumb(p) {
    var inner = p.image
      ? '<div class="case-thumb">' +
          '<img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async" width="800" height="500">' +
        "</div>"
      : '<div class="case-thumb case-thumb--empty" data-cat="' + esc(p.category) + '" aria-hidden="true">' +
          '<div><span class="case-mark">/</span>' +
          '<p class="case-ph">Скриншот появится позже</p></div>' +
        "</div>";

    return '<button type="button" class="case-thumb-btn" data-open="' + esc(p.id) + '" aria-label="Открыть кейс «' + esc(p.title) + '»">' +
      inner +
      '<span class="case-thumb-hint" aria-hidden="true">Открыть <span>→</span></span>' +
    "</button>";
  }

  function card(p) {
    var el = document.createElement("article");
    el.className = "case-card";
    el.dataset.cat = p.category;
    el.innerHTML =
      thumb(p) +
      '<div class="case-body">' +
        '<span class="case-cat">' + esc(p.categoryLabel) + "</span>" +
        "<h3><button type=\"button\" class=\"case-title\" data-open=\"" + esc(p.id) + "\">" + esc(p.title) + "</button></h3>" +
        '<p class="case-summary">' + esc(p.summary) + "</p>" +
        '<button type="button" class="case-more" data-open="' + esc(p.id) + '">Подробнее <span aria-hidden="true">→</span></button>' +
      "</div>";
    return el;
  }

  function render() {
    projects.forEach(function (p) {
      var el = card(p);
      cards.push(el);
      grid.appendChild(el);
    });
  }

  function applyFilter(value) {
    var shown = 0;
    cards.forEach(function (el) {
      var visible = value === "all" || el.dataset.cat === value;
      el.hidden = !visible;
      if (visible) shown += 1;
    });
    empty.hidden = shown > 0;
  }

  var filterBar = document.querySelector(".filters");

  function filterStaticTop() {
    if (!filterBar) return 0;
    var position = filterBar.style.position;
    var transform = filterBar.style.transform;
    filterBar.style.position = "static";
    filterBar.style.transform = "none";
    var top = filterBar.getBoundingClientRect().top + window.scrollY;
    filterBar.style.position = position;
    filterBar.style.transform = transform;
    return top;
  }

  var filterStickyTop = filterBar ? (parseFloat(getComputedStyle(filterBar).top) || 0) : 0;

  function refreshFilterOffset() {
    if (filterBar) {
      filterStickyTop = parseFloat(getComputedStyle(filterBar).top) || 0;
    }
  }

  var filterLeaveFrame = 0;

  function updateFilterLeave() {
    filterLeaveFrame = 0;
    if (!filterBar) return;
    var rect = filterBar.getBoundingClientRect();
    var cardBottom = filterBar.parentElement.getBoundingClientRect().bottom;
    var atSticky = rect.top <= filterStickyTop + 1;
    var nearEnd = cardBottom - (filterStickyTop + filterBar.offsetHeight) < 80;
    filterBar.classList.toggle("is-leaving", atSticky && (rect.top < filterStickyTop - 1 || nearEnd));
  }

  function requestFilterLeaveUpdate() {
    if (!filterLeaveFrame) {
      filterLeaveFrame = window.requestAnimationFrame(updateFilterLeave);
    }
  }

  if (filterBar) {
    window.addEventListener("scroll", requestFilterLeaveUpdate, { passive: true });
    window.addEventListener("resize", function () {
      refreshFilterOffset();
      requestFilterLeaveUpdate();
    });
    updateFilterLeave();
  }

  var filterMinCard = null;
  var filterMinPrevious = "";
  var filterScrollEnd = null;
  var filterScrollTimer = 0;

  function cancelFilterScroll() {
    if (filterScrollEnd) {
      window.removeEventListener("scrollend", filterScrollEnd);
      filterScrollEnd = null;
    }
    window.clearTimeout(filterScrollTimer);
  }

  function finishFilterScroll() {
    cancelFilterScroll();
    if (filterMinCard) {
      filterMinCard.style.minHeight = filterMinPrevious;
      filterMinCard = null;
    }
  }

  function prepareFilterScroll(card) {
    var sameCard = filterMinCard === card;
    cancelFilterScroll();
    if (!sameCard) {
      if (filterMinCard) {
        filterMinCard.style.minHeight = filterMinPrevious;
      }
      filterMinCard = card;
      filterMinPrevious = card.style.minHeight;
    }
    var height = Math.max(parseFloat(card.style.minHeight) || 0, card.offsetHeight);
    card.style.minHeight = height + "px";
    filterScrollEnd = finishFilterScroll;
    window.addEventListener("scrollend", filterScrollEnd);
    filterScrollTimer = window.setTimeout(finishFilterScroll, 1400);
  }

  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filters.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      var casesSection = document.getElementById("cases");
      if (!casesSection || !filterBar) {
        applyFilter(btn.dataset.filter);
        return;
      }

      var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var targetTop = filterStaticTop() - filterStickyTop;
      var card = casesSection.querySelector(".section-card");

      if (window.scrollY > targetTop + 1) {
        // Фильтр уже прилип: поднимаемся до момента прилипания, а не к началу блока.
        prepareFilterScroll(card);
        applyFilter(btn.dataset.filter);
        window.scrollTo({ top: Math.max(0, targetTop), behavior: reduceMotion ? "auto" : "smooth" });
      } else {
        // Фильтр ещё не прилип — страницу не трогаем.
        applyFilter(btn.dataset.filter);
      }
    });
  });

  // Карточки направлений: открыть портфолио с нужным фильтром
  Array.prototype.forEach.call(document.querySelectorAll(".service[data-filter]"), function (card) {
    card.addEventListener("click", function (event) {
      var btn = filterBar
        ? filterBar.querySelector('.filter[data-filter="' + card.dataset.filter + '"]')
        : null;
      if (!btn) return; // без JS ссылка просто уводит к портфолио

      event.preventDefault();
      btn.click();
      // Фокус на фильтре — только при переходе с клавиатуры, чтобы мышью не рисовать обводку
      if (event.detail === 0) btn.focus({ preventScroll: true });

      var casesSection = document.getElementById("cases");
      if (casesSection) {
        var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        casesSection.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    });
  });

  // ── Модальное окно ──────────────────────────────
  var modal = document.getElementById("case-modal");
  var modalCat = document.getElementById("modal-cat");
  var modalTitle = document.getElementById("modal-title");
  var modalGallery = document.getElementById("modal-gallery");
  var modalDescription = document.getElementById("modal-description");
  var modalTask = document.getElementById("modal-task");
  var modalLink = document.getElementById("modal-link");
  var modalDemo = document.getElementById("modal-demo");
  var demoLogin = document.getElementById("demo-login");
  var demoPassword = document.getElementById("demo-password");
  var closeBtn = document.getElementById("modal-close");
  var modalCard = document.getElementById("modal-card");
  var galleryShots = [];
  var lastFocus = null;

  function setCaseHash(id) {
    try {
      history.replaceState(null, "", "#case-" + id);
    } catch (error) {
      // file:// и старые браузеры могут запретить смену адреса — ссылка просто не появится
    }
  }

  function clearCaseHash() {
    if (location.hash.indexOf("#case-") !== 0) return;
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (error) {
      // без очистки адреса модалка всё равно закрывается
    }
  }

  function caseFromHash() {
    var match = /^#case-(.+)$/.exec(location.hash);
    return match ? decodeURIComponent(match[1]) : null;
  }

  function openCase(id) {
    var p = projects.find(function (item) { return item.id === id; });
    if (!p) return;

    lastFocus = document.activeElement;
    modalCat.textContent = p.categoryLabel;
    modalTitle.textContent = p.title;
    modalDescription.textContent = p.description;
    modalTask.textContent = p.task;

    var images = p.gallery && p.gallery.length ? p.gallery : (p.image ? [p.image] : []);
    galleryShots = images;
    if (images.length) {
      modalGallery.innerHTML = images.map(function (src, i) {
        return '<button type="button" class="modal-shot" data-shot="' + i + '" aria-label="Открыть скриншот ' + (i + 1) + ' из ' + images.length + '">' +
          '<img src="' + esc(src) + '" alt="' + esc(p.title) + ' — изображение ' + (i + 1) + '" loading="lazy" decoding="async">' +
        "</button>";
      }).join("");
      modalGallery.hidden = false;
    } else {
      modalGallery.innerHTML = "";
      modalGallery.hidden = true;
    }

    if (p.link && p.link.url) {
      modalLink.href = p.link.url;
      modalLink.textContent = p.link.label;
      modalLink.hidden = false;
    } else {
      modalLink.hidden = true;
    }

    if (p.demo) {
      demoLogin.textContent = p.demo.login;
      demoPassword.textContent = p.demo.password;
      modalDemo.hidden = false;
    } else {
      modalDemo.hidden = true;
    }

    if (!modal.open) modal.showModal();
    document.body.classList.add("modal-open");
    if (modalCard) modalCard.focus({ preventScroll: true });
    setCaseHash(id);
  }

  function closeModal() {
    if (lightbox && lightbox.open) lightbox.close();
    document.body.classList.remove("modal-open");
    modal.close();
  }

  grid.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-open]");
    if (btn) openCase(btn.dataset.open);
  });

  closeBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", function (event) {
    if (event.target === modal) closeModal();
  });

  modal.addEventListener("close", function () {
    document.body.classList.remove("modal-open");
    clearCaseHash();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  });

  // Ссылка с якорем открывает кейс; смена якоря на раздел закрывает модалку
  window.addEventListener("hashchange", function () {
    var id = caseFromHash();
    if (id) {
      openCase(id);
    } else if (modal.open) {
      modal.close();
    }
  });

  // ── Полноэкранный просмотр скриншотов ───────────
  var lightbox = document.getElementById("lightbox");
  var lightboxImage = document.getElementById("lightbox-image");
  var lightboxCounter = document.getElementById("lightbox-counter");
  var lightboxClose = document.getElementById("lightbox-close");
  var lightboxPrev = document.getElementById("lightbox-prev");
  var lightboxNext = document.getElementById("lightbox-next");
  var shotIndex = 0;
  var shotTrigger = null;

  if (lightbox && lightboxImage && lightboxClose) {
    function showShot() {
      if (!galleryShots.length) return;
      lightboxImage.src = galleryShots[shotIndex];
      lightboxImage.alt = modalTitle.textContent + " — скриншот " + (shotIndex + 1);
      lightboxCounter.textContent = (shotIndex + 1) + " / " + galleryShots.length;
      var single = galleryShots.length < 2;
      lightboxPrev.hidden = single;
      lightboxNext.hidden = single;
    }

    function openLightbox(index, trigger) {
      if (!galleryShots.length) return;
      shotIndex = Math.max(0, Math.min(index, galleryShots.length - 1));
      shotTrigger = trigger || null;
      showShot();
      lightbox.showModal();
      lightbox.focus({ preventScroll: true });
    }

    function stepShot(delta) {
      if (galleryShots.length < 2) return;
      shotIndex = (shotIndex + delta + galleryShots.length) % galleryShots.length;
      showShot();
    }

    modalGallery.addEventListener("click", function (event) {
      var shot = event.target.closest("[data-shot]");
      if (shot) openLightbox(Number(shot.getAttribute("data-shot")), shot);
    });

    lightboxClose.addEventListener("click", function () {
      lightbox.close();
    });

    lightboxPrev.addEventListener("click", function () {
      stepShot(-1);
    });

    lightboxNext.addEventListener("click", function () {
      stepShot(1);
    });

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepShot(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepShot(1);
      }
    });

    lightbox.addEventListener("close", function () {
      if (shotTrigger && typeof shotTrigger.focus === "function") {
        shotTrigger.focus({ preventScroll: true });
      }
      shotTrigger = null;
    });

    var touchX = 0;
    var touchY = 0;

    lightbox.addEventListener("touchstart", function (event) {
      if (event.touches.length !== 1) return;
      touchX = event.touches[0].clientX;
      touchY = event.touches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener("touchend", function (event) {
      if (!event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - touchX;
      var dy = event.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        stepShot(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // ── Мобильное меню ──────────────────────────────
  var menuToggle = document.getElementById("menu-toggle");
  var mobileMenu = document.getElementById("mobile-menu");

  if (menuToggle && mobileMenu) {
    function setMenu(open) {
      mobileMenu.hidden = !open;
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      if (open) {
        var first = mobileMenu.querySelector("a");
        if (first) first.focus();
      }
    }

    menuToggle.addEventListener("click", function (event) {
      event.stopPropagation();
      setMenu(mobileMenu.hidden);
    });

    mobileMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("click", function (event) {
      if (mobileMenu.hidden) return;
      if (event.target.closest("#menu-toggle") || event.target.closest(".mobile-menu")) return;
      setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !mobileMenu.hidden) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 760 && !mobileMenu.hidden) setMenu(false);
    });
  }

  // ── Коммутатор в контактах ──────────────────────
  var patch = document.querySelector(".patch");

  if (patch) {
    var jacks = Array.prototype.slice.call(patch.querySelectorAll(".jack"));
    var cables = Array.prototype.slice.call(patch.querySelectorAll(".cable"));
    var switchName = document.getElementById("switch-name");
    var selectedJack = "tg";

    function drawCable(key) {
      cables.forEach(function (cable) {
        cable.classList.remove("is-live");
      });
      jacks.forEach(function (jack) {
        jack.classList.toggle("is-on", jack.dataset.key === key);
      });
      var cable = patch.querySelector(".cable--" + key);
      if (cable) cable.classList.add("is-live");
    }

    jacks.forEach(function (jack) {
      jack.addEventListener("mouseenter", function () {
        drawCable(jack.dataset.key);
      });
      jack.addEventListener("focus", function () {
        drawCable(jack.dataset.key);
      });
      jack.addEventListener("mouseleave", function () {
        drawCable(selectedJack);
      });
      jack.addEventListener("blur", function () {
        drawCable(selectedJack);
      });
      jack.addEventListener("click", function (event) {
        // Адреса — в CONTACTS в начале файла
        if (jack.getAttribute("href") === "#") event.preventDefault();
        selectedJack = jack.dataset.key;
        if (switchName) switchName.textContent = jack.dataset.name;
        drawCable(selectedJack);
      });
    });

    drawCable(selectedJack);
  }

  render();

  var startCaseId = caseFromHash();
  if (startCaseId) openCase(startCaseId);
})();
