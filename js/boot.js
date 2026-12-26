/* js — працюють натискання; motion — ще й анімації.
   local — сторінку відкрито з вашого комп'ютера: лише тоді доступне редагування. */
(function (h) {
  "use strict";
  var local = location.protocol === "file:" || location.hostname === "localhost";
  if (local) h.classList.add("local");
  if (local && /(^|[#?&])edit\b/.test(location.hash + location.search)) return;
  h.classList.add("js");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) h.classList.add("motion");
  // Якщо скрипт анімацій не завантажився, показати сторінку без них
  addEventListener("load", function () {
    if (!h.classList.contains("ready")) h.classList.remove("js", "motion");
  });
})(document.documentElement);
