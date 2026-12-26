/* Re Medium+ — анімації та натискання */
(function () {
  "use strict";
  var root = document.documentElement;

  // Поточний рік у підвалі
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  if (!root.classList.contains("js")) return;           // режим редагування — без анімацій

  var motion = root.classList.contains("motion");
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var span = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var ease = function (t) { return t * t * (3 - 2 * t); };

  /* ===== Натискання ===== */

  // Плашка з номером для кнопок з атрибутом data-phone-popup
  setupPhonePopup();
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
    var lastFocus = null, closing = 0, behind = document.querySelectorAll(".header, main, .footer");

    function open() {
      var phone = document.querySelector('[data-edit="phone"]');
      var hours = document.querySelector('[data-edit="hours"]');
      var text = phone ? phone.textContent.trim() : "";
      var href = "tel:" + text.replace(/[^\d+]/g, "");
      numberEl.textContent = text;
      numberEl.setAttribute("href", href);
      callBtn.setAttribute("href", href);
      hoursEl.textContent = "";
      if (hours) hours.childNodes.forEach(function (n) { hoursEl.appendChild(n.cloneNode(true)); });
      copyBtn.textContent = "Скопіювати номер";
      lastFocus = document.activeElement;
      clearTimeout(closing);
      pop.classList.remove("is-closing");
      pop.removeAttribute("hidden");
      behind.forEach(function (el) { el.inert = true; });
      document.body.classList.add("pop-open");
      copyBtn.focus();
    }
    function close() {
      if (pop.classList.contains("is-closing")) return;
      pop.classList.add("is-closing");
      closing = setTimeout(function () { pop.setAttribute("hidden", ""); pop.classList.remove("is-closing"); }, document.documentElement.classList.contains("motion") ? 280 : 0);
      document.body.classList.remove("pop-open");
      behind.forEach(function (el) { el.inert = false; });
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener("click", function (e) {
      var trigger = e.target.closest && e.target.closest("[data-phone-popup]");
      if (!trigger) return;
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

  // Панелі послуг
  var panels = $$(".panel");
  panels.forEach(function (panel) {
    $(".panel__hit", panel).addEventListener("click", function () {
      panels.forEach(function (p) {
        var on = p === panel;
        p.classList.toggle("is-open", on);
        $(".panel__hit", p).setAttribute("aria-expanded", on);
      });
    });
  });

  // Лампи в рецепції
  var stage = $(".stage");
  var lamps = $$(".lamp");
  function setLamp(lamp, on) {
    lamp.setAttribute("aria-pressed", on);
    stage.style.setProperty("--lit", lamps.filter(function (l) { return l.getAttribute("aria-pressed") === "true"; }).length);
  }
  lamps.forEach(function (lamp) {
    lamp.addEventListener("click", function () { setLamp(lamp, lamp.getAttribute("aria-pressed") !== "true"); });
  });

  // Плашка розкривається з місця натискання і знає, яку послугу обрали
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-phone-popup]");
    if (!t) return;
    var r = t.getBoundingClientRect(), pop = $(".phone-pop");
    pop.style.setProperty("--px", (e.clientX || r.left + r.width / 2) + "px");
    pop.style.setProperty("--py", (e.clientY || r.top + r.height / 2) + "px");
    var service = t.dataset.service && document.getElementById(t.dataset.service);
    $(".eyebrow", pop).textContent = service ? service.textContent : "Запис на прийом";
  }, true);

  if (!motion) return root.classList.add("ready");

  // Хвиля на кнопках
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".btn");
    if (!b) return;
    var r = b.getBoundingClientRect(), i = document.createElement("i");
    i.className = "ripple";
    i.style.cssText = "left:" + (e.clientX - r.left) + "px;top:" + (e.clientY - r.top) + "px;width:" + r.width * 2.2 + "px;height:" + r.width * 2.2 + "px";
    b.appendChild(i);
    i.animate([{ transform: "translate(-50%,-50%) scale(0)", opacity: .35 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], { duration: 650, easing: "ease-out" }).onfinish = function () { i.remove(); };
  });

  // Сердечка й молекули розлітаються
  var HEART = '<svg viewBox="0 0 105 98" fill="#e8231a"><path d="M52.5 19C47 7 37 0 26 0 11 0 0 12 0 28c0 29 30 51 52.5 70C75 79 105 57 105 28 105 12 94 0 79 0 68 0 58 7 52.5 19z"/></svg>';
  // Молекула з логотипу
  var ATOM = '<svg viewBox="0 0 322 284" fill="#0aa0a4"><path fill="none" stroke="#0aa0a4" stroke-width="13" d="M86 24l95 103L290 32M19 127h162l121 59M181 127l10 132"/><circle cx="181" cy="127" r="32"/><circle cx="86" cy="24" r="24"/><circle cx="191" cy="259" r="24"/><circle cx="290" cy="32" r="19"/><circle cx="19" cy="127" r="19"/><circle cx="302" cy="186" r="19"/></svg>';
  function burst(x, y) {
    for (var n = 0; n < 16; n++) (function (n) {
      var s = document.createElement("span");
      s.className = "spark";
      s.innerHTML = n % 3 ? HEART : ATOM;
      s.style.left = x + "px"; s.style.top = y + "px";
      document.body.appendChild(s);
      var a = n / 16 * Math.PI * 2 + Math.random() * .4, d = 90 + Math.random() * 130;
      var dx = Math.cos(a) * d, dy = Math.sin(a) * d - 40, k = .6 + Math.random() * .9;
      s.animate([
        { transform: "scale(0)", opacity: 1 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(" + k + ") rotate(" + (dx > 0 ? 80 : -80) + "deg)", opacity: 1, offset: .55 },
        { transform: "translate(" + dx * 1.15 + "px," + (dy + 130) + "px) scale(" + k * .6 + ") rotate(" + (dx > 0 ? 190 : -190) + "deg)", opacity: 0 }
      ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.15,.7,.4,1)" }).onfinish = function () { s.remove(); };
    })(n);
  }
  function burstFrom(el) { var r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }

  var heart = $(".logo__heart"), calm;
  heart.addEventListener("click", function () {
    burstFrom(heart);
    heart.classList.add("is-fast");
    clearTimeout(calm);
    calm = setTimeout(function () { heart.classList.remove("is-fast"); }, 2600);
  });
  $("[data-pop-copy]").addEventListener("click", function () { burstFrom(this); });

  // Кнопки тягнуться до курсора, логотип нахиляється
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$(".btn").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5) * 12 + "px");
        b.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5) * 10 + "px");
      });
      b.addEventListener("pointerleave", function () { b.style.removeProperty("--mx"); b.style.removeProperty("--my"); });
    });
    var tilt = $(".logo__tilt");
    $(".hero").addEventListener("pointermove", function (e) {
      tilt.style.setProperty("--ry", (e.clientX / innerWidth - .5) * 18 + "deg");
      tilt.style.setProperty("--rx", (.5 - e.clientY / innerHeight) * 14 + "deg");
    });
  }

  /* ===== Підготовка ===== */

  // Розбити текст на слова (сам текст лишається в сторінці для читачів екрана)
  function split(el, make) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) return walk(n);
        if (n.nodeType !== 3) return;
        var f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) return f.appendChild(document.createTextNode(" "));
          f.appendChild(make(part, i++));
        });
        node.replaceChild(f, n);
      });
    })(el);
  }
  $$("[data-split]").forEach(function (el) {
    split(el, function (word, i) {
      var w = document.createElement("span"), s = document.createElement("span");
      w.className = "w"; s.textContent = word; s.style.setProperty("--i", i);
      w.appendChild(s);
      return w;
    });
  });
  var litEl = $("[data-lit]");
  split(litEl, function (word) {
    var s = document.createElement("span");
    s.className = "lit"; s.textContent = word;
    return s;
  });
  var lit = $$(".lit", litEl);

  // Молекули з логотипу на фоні
  var atoms = [[6, 10.5, 54, .5, -20], [46, 84, 40, .9, 30], [92, 20, 46, .35, 70], [94, 88, 58, .75, -50], [33, 12, 30, 1.1, 140]].map(function (d) {
    var t = document.createElement("div");
    t.innerHTML = ATOM;
    var l = t.firstChild;
    l.setAttribute("class", "atom");
    l.style.cssText = "left:" + d[0] + "%;top:" + d[1] + "%;width:" + d[2] + "px";
    $(".hero__atoms").appendChild(l);
    return { el: l, speed: d[3], rot: d[4] };
  });

  // Поява один раз, коли елемент видно
  function count(el) {
    var m = el.textContent.match(/^(\d+)(.*)$/);
    if (!m) return;
    var end = +m[1], start = performance.now();
    (function tick(now) {
      var t = clamp((now - start) / 1300);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3))) + m[2];
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add("is-in");
      if (e.target.hasAttribute("data-count")) count(e.target);
    });
  }, { rootMargin: "0px 0px -14% 0px" });
  panels.forEach(function (p, i) { p.style.setProperty("--n", i); });
  $$("[data-split], .panels, .checks li, .row, [data-count]").forEach(function (el) { io.observe(el); });


  /* ===== Прокрутка =====
     Розміри вимірюються лише коли сторінка змінюється, а під час прокрутки
     код тільки рухає готові шари (transform та opacity). */
  var hero = $(".hero"), reception = $(".reception"), note = $(".reception__note"), cta = $(".cta");
  var progress = $(".progress"), panel = $(".cta__panel"), plus = $(".cta__plus");
  var links = $$(".nav a").map(function (a) { return { a: a, sec: $(a.getAttribute("href")) }; });
  var vh, page, box = {}, litOn = 0;
  var win = $(".window"), lean = { x: 0, y: 0 }, leanTo = { x: 0, y: 0 };

  function measure() {
    var y = scrollY;
    var at = function (el) { var r = el.getBoundingClientRect(); return { top: r.top + y, h: r.height }; };
    vh = innerHeight;
    page = root.scrollHeight - vh;
    box = { rec: at(reception), cta: at(cta), lit: at(litEl) };
    links.forEach(function (l) { l.box = at(l.sec); });
    wake();
  }

  var p = -1, z = -1, last = 0, running = false;
  // Плавно наздоганяє прокрутку, тому кроки коліщатка миші не смикають картинку
  function follow(now, to, dt) {
    var next = now + (to - now) * (1 - Math.exp(-dt / 110));
    return Math.abs(to - next) < .0004 ? to : next;
  }

  function frame(t) {
    var dt = last ? Math.min(50, t - last) : 16, y = scrollY, busy = false;
    last = t;
    progress.style.transform = "scaleX(" + clamp(y / page) + ")";

    if (y < vh * 1.2) atoms.forEach(function (l) {
      l.el.style.transform = "translate3d(0," + -y * l.speed + "px,0) rotate(" + (l.rot + y * .12 * l.speed) + "deg)";
    });

    // Рецепція: фото виїжджає збоку, підпис назустріч, фото нахиляється за курсором
    var inView = y + vh > box.rec.top && y < box.rec.top + box.rec.h;
    var pTo = span(y + vh - box.rec.top, vh * .1, vh * .75);
    if (inView || p !== pTo) {
      p = inView && p >= 0 ? follow(p, pTo, dt) : pTo;
      lean.x = follow(lean.x, leanTo.x, dt);
      lean.y = follow(lean.y, leanTo.y, dt);
      busy = p !== pTo || lean.x !== leanTo.x || lean.y !== leanTo.y;
      var k = ease(p);
      win.style.transform = "translate3d(" + (1 - k) * -90 + "px,0,0) rotateY(" + lean.x * 12 + "deg) rotateX(" + -lean.y * 9 + "deg)";
      stage.style.transform = "scale(" + (1.18 - k * .14) + ")";
      note.style.opacity = k;
      note.style.transform = "translate3d(" + (1 - k) * 90 + "px,0,0)";
    }

    // Слова засвічуються
    var lt = box.lit.top - y;
    var n = Math.max(0, Math.min(lit.length, Math.round((vh * .82 - lt) / (box.lit.h + vh * .25) * lit.length)));
    while (litOn < n) lit[litOn++].classList.add("on");
    while (litOn > n) lit[--litOn].classList.remove("on");

    // Запис: зелене тло розсувається, плюс повертається
    var zTo = span(y + vh - box.cta.top, vh * .15, Math.min(vh * .9, box.cta.h));
    if (z !== zTo) {
      z = z < 0 ? zTo : follow(z, zTo, dt);
      busy = busy || z !== zTo;
      var m = 1 - ease(z);
      panel.style.clipPath = m ? "inset(" + m * 22 + "% " + m * 26 + "% round " + m * 60 + "px)" : "none";
      plus.style.transform = "rotate(" + z * 90 + "deg) scale(" + (.55 + z * .45) + ")";
      cta.classList.toggle("is-shut", z > .5);
    }

    links.forEach(function (l) {
      var on = l.box.top < y + vh * .45 && l.box.top + l.box.h > y + vh * .45;
      if (on !== l.on) { l.on = on; l.a.classList.toggle("is-active", on); }
    });

    if (busy || y !== scrollY) requestAnimationFrame(frame); else running = false;
  }
  function wake() { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } }

  // Фото рецепції нахиляється за курсором миші
  var pin = $(".reception__pin");
  pin.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    leanTo = { x: e.clientX / root.clientWidth - .5, y: e.clientY / vh - .5 };
    wake();
  });
  pin.addEventListener("pointerleave", function () { leanTo = { x: 0, y: 0 }; wake(); });

  // Коли головний екран не видно, його анімації стоять
  new IntersectionObserver(function (e) { hero.classList.toggle("is-off", !e[0].isIntersecting); }).observe(hero);

  measure();
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.body);
  root.classList.add("ready");
})();
