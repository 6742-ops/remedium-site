/* =========================================================
   Re Medium+ — режим редагування
   Відкрийте сайт з #edit у кінці адреси (наприклад index.html#edit),
   клацніть по будь-якому тексту з пунктирною рамкою і змінюйте його.
   ========================================================= */
(function () {
  "use strict";

  var STORAGE_KEY = "remedium-site-edits";
  var fields = function () { return document.querySelectorAll("[data-edit]"); };

  // Поточний рік у підвалі
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Телефон / email: посилання оновлюються з тексту
  function syncLinks() {
    document.querySelectorAll("[data-edit][data-tel]").forEach(function (a) {
      var digits = a.textContent.replace(/[^\d+]/g, "");
      // кнопки з текстом без номера (напр. "Зателефонувати") беруть номер з поля "phone"
      if (digits.replace(/\D/g, "").length < 7) {
        var main = document.querySelector('[data-edit="phone"]');
        digits = main ? main.textContent.replace(/[^\d+]/g, "") : "";
      }
      if (digits) a.setAttribute("href", "tel:" + digits);
    });
    // Телефон у шапці завжди такий самий, як у розділі «Контакти»
    var mainPhone = document.querySelector('[data-edit="phone"]');
    if (mainPhone) {
      document.querySelectorAll("[data-phone-copy]").forEach(function (a) {
        a.textContent = mainPhone.textContent.trim();
        a.setAttribute("href", "tel:" + mainPhone.textContent.replace(/[^\d+]/g, ""));
      });
    }
    document.querySelectorAll("[data-edit][data-mail]").forEach(function (a) {
      a.setAttribute("href", "mailto:" + a.textContent.trim());
    });
  }

  // Завантажити збережені зміни (якщо є)
  function loadSaved() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      fields().forEach(function (el) {
        var key = el.getAttribute("data-edit");
        if (Object.prototype.hasOwnProperty.call(saved, key)) el.innerHTML = saved[key];
      });
    } catch (e) { /* ігноруємо пошкоджені дані */ }
    syncLinks();
  }

  loadSaved();
  setupPhonePopup();

  // Плашка з номером для кнопок з атрибутом data-phone-popup
  function setupPhonePopup() {
    var pop = document.createElement("div");
    pop.className = "phone-pop";
    pop.setAttribute("data-runtime", "");
    pop.setAttribute("hidden", "");
    pop.innerHTML =
      '<div class="phone-pop__box" role="dialog" aria-modal="true" aria-labelledby="phone-pop-title">' +
      '<button type="button" class="phone-pop__close" aria-label="Закрити">×</button>' +
      '<p class="eyebrow">Запис на прийом</p>' +
      '<h3 id="phone-pop-title">Зателефонуйте нам</h3>' +
      '<p class="phone-pop__note">Адміністратор підбере для вас зручний час.</p>' +
      '<a class="phone-pop__number" href="#"></a>' +
      '<p class="phone-pop__hours"></p>' +
      '<div class="phone-pop__actions">' +
      '<a class="btn" data-pop-call href="#">Зателефонувати</a>' +
      '<button type="button" class="btn btn--ghost" data-pop-copy>Скопіювати номер</button>' +
      '</div></div>';
    document.body.appendChild(pop);

    var numberEl = pop.querySelector(".phone-pop__number");
    var callBtn = pop.querySelector("[data-pop-call]");
    var copyBtn = pop.querySelector("[data-pop-copy]");
    var hoursEl = pop.querySelector(".phone-pop__hours");
    var lastFocus = null;

    function open() {
      var phone = document.querySelector('[data-edit="phone"]');
      var hours = document.querySelector('[data-edit="hours"]');
      var text = phone ? phone.textContent.trim() : "";
      var href = "tel:" + text.replace(/[^\d+]/g, "");
      numberEl.textContent = text;
      numberEl.setAttribute("href", href);
      callBtn.setAttribute("href", href);
      hoursEl.innerHTML = hours ? hours.innerHTML : "";
      copyBtn.textContent = "Скопіювати номер";
      lastFocus = document.activeElement;
      pop.removeAttribute("hidden");
      document.body.classList.add("pop-open");
      copyBtn.focus();
    }
    function close() {
      pop.setAttribute("hidden", "");
      document.body.classList.remove("pop-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener("click", function (e) {
      var trigger = e.target.closest && e.target.closest("[data-phone-popup]");
      if (!trigger || document.body.classList.contains("is-editing")) return;
      e.preventDefault();
      open();
    });
    pop.addEventListener("click", function (e) {
      if (e.target === pop || e.target.closest(".phone-pop__close")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !pop.hasAttribute("hidden")) close();
    });
    copyBtn.addEventListener("click", function () {
      var text = numberEl.textContent;
      var done = function () { copyBtn.textContent = "Скопійовано ✓"; };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (err) { /* ні */ }
        ta.remove();
      }
    });
  }

  var wantsEdit = /(^|[#?&])edit\b/.test(location.hash + location.search);
  if (wantsEdit) startEditing();
  window.addEventListener("hashchange", function () {
    if (location.hash === "#edit" && !document.body.classList.contains("is-editing")) startEditing();
  });

  function startEditing() {
    var dirty = false;
    document.body.classList.add("is-editing");

    fields().forEach(function (el) {
      el.setAttribute("contenteditable", "true");
      el.setAttribute("spellcheck", "true");
    });

    // Не переходити за посиланнями, поки редагуємо
    document.addEventListener("click", onLinkClick, true);

    // Enter = новий рядок, вставка — лише чистий текст
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("input", function (e) {
      if (e.target.closest && e.target.closest("[data-edit]")) { dirty = true; syncLinks(); setMsg("Є незбережені зміни"); }
    });
    window.addEventListener("beforeunload", function (e) {
      if (dirty) { e.preventDefault(); e.returnValue = ""; }
    });

    // Панель
    var bar = document.createElement("div");
    bar.className = "editbar";
    bar.setAttribute("data-editor-ui", "");
    bar.innerHTML =
      '<span class="editbar__title">✎ Редагування</span>' +
      '<button type="button" class="primary" data-act="save">Зберегти</button>' +
      '<button type="button" data-act="download" title="Завантажити index.html зі змінами, щоб замінити ним файл на хостингу">Завантажити HTML</button>' +
      '<button type="button" data-act="reset" title="Повернути початкові тексти">Скинути</button>' +
      '<button type="button" data-act="exit">Вийти</button>' +
      '<span class="editbar__msg">Клацніть по тексту, щоб змінити</span>';
    document.body.appendChild(bar);
    var msg = bar.querySelector(".editbar__msg");
    function setMsg(t) { msg.textContent = t; }

    bar.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-act");

      if (act === "save") {
        var data = {};
        fields().forEach(function (el) { data[el.getAttribute("data-edit")] = el.innerHTML.trim(); });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        syncLinks();
        dirty = false;
        setMsg("Збережено ✓ (у цьому браузері)");
      }

      if (act === "download") {
        syncLinks();
        downloadHtml();
        setMsg("Файл index.html завантажено");
      }

      if (act === "reset") {
        if (!confirm("Видалити всі збережені зміни і повернути початкові тексти?")) return;
        localStorage.removeItem(STORAGE_KEY);
        dirty = false;
        location.hash = "";
        location.reload();
      }

      if (act === "exit") {
        if (dirty && !confirm("Є незбережені зміни. Вийти без збереження?")) return;
        dirty = false;
        history.replaceState(null, "", location.pathname + location.search.replace(/[?&]edit\b/, ""));
        location.reload();
      }
    });
  }

  function onLinkClick(e) {
    var a = e.target.closest && e.target.closest("a");
    if (a && !e.target.closest("[data-editor-ui]")) e.preventDefault();
  }

  function onKey(e) {
    if (e.key === "Enter" && e.target.closest && e.target.closest("[data-edit]")) {
      e.preventDefault();
      document.execCommand("insertLineBreak");
    }
  }

  function onPaste(e) {
    if (!(e.target.closest && e.target.closest("[data-edit]"))) return;
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData("text/plain");
    document.execCommand("insertText", false, text);
  }

  // Зберегти сторінку як готовий файл index.html (без режиму редагування)
  function downloadHtml() {
    var clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll("[data-editor-ui], [data-runtime]").forEach(function (n) { n.remove(); });
    clone.querySelectorAll("[contenteditable]").forEach(function (n) {
      n.removeAttribute("contenteditable");
      n.removeAttribute("spellcheck");
    });
    var body = clone.querySelector("body");
    body.classList.remove("is-editing", "pop-open");
    if (!body.getAttribute("class")) body.removeAttribute("class");

    var html = "<!DOCTYPE html>\n" + clone.outerHTML;
    var blob = new Blob([html], { type: "text/html;charset=utf-8" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "index.html";
    document.body.appendChild(link);
    link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); link.remove(); }, 500);
  }
})();
