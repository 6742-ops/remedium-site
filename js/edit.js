/* =========================================================
   Re Medium+ — режим редагування
   Працює лише коли сторінку відкрито з вашого комп'ютера: відкрийте
   index.html, натисніть «Редагувати», змініть тексти і завантажте HTML.
   На сайті в інтернеті цей файл нічого не робить.
   ========================================================= */
(function () {
  "use strict";
  if (!document.documentElement.classList.contains("local")) return;

  var STORAGE_KEY = "remedium-site-edits";
  var fields = function () { return document.querySelectorAll("[data-edit]"); };

  // Зберігається лише текст і переноси рядків, ніякого HTML
  function getText(el) {
    var out = "";
    (function walk(n) {
      n.childNodes.forEach(function (c) {
        if (c.nodeType === 3) out += c.data;
        else if (c.nodeName === "BR") out += "\n";
        else walk(c);
      });
    })(el);
    return out.trim();
  }
  function setText(el, text) {
    el.textContent = "";
    text.split("\n").forEach(function (line, i) {
      if (i) el.appendChild(document.createElement("br"));
      el.appendChild(document.createTextNode(line));
    });
  }

  // Телефон / email: посилання оновлюються з тексту
  function syncLinks() {
    document.querySelectorAll("[data-tel]").forEach(function (a) {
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
        if (Object.prototype.hasOwnProperty.call(saved, key)) setText(el, String(saved[key]));
      });
    } catch (e) { /* ігноруємо пошкоджені дані */ }
    syncLinks();
  }

  loadSaved();

  if (/(^|[#?&])edit\b/.test(location.hash + location.search)) startEditing();
  else {
    var openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "edit-open";
    openBtn.setAttribute("data-editor-ui", "");
    openBtn.textContent = "✎ Редагувати";
    openBtn.addEventListener("click", function () { location.hash = "edit"; });
    document.body.appendChild(openBtn);
  }
  window.addEventListener("hashchange", function () { if (location.hash === "#edit") location.reload(); });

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
        fields().forEach(function (el) { data[el.getAttribute("data-edit")] = getText(el); });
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
    clone.removeAttribute("class");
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
