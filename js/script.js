"use strict";
(function () {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  function injectStyles() {
    const rules = [
      ".gallery-item img:focus-visible{outline:3px solid rgb(209,209,89);outline-offset:2px}",
      ".lb{position:fixed;inset:0;z-index:2000;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(0,0,0,.92)}",
      ".lb.is-open{display:flex}",
      ".lb img{max-width:92vw;max-height:78vh;object-fit:contain;box-shadow:0 0 30px rgba(0,0,0,.6)}",
      ".lb-caption{color:#fff;font-family:Georgia,serif;font-size:18px;margin-top:14px;text-align:center;padding:0 16px}",
      ".lb button{position:absolute;width:46px;height:46px;border-radius:50%;border:1px solid rgb(209,209,89);background:rgba(0,0,0,.5);color:rgb(209,209,89);font-size:26px;line-height:1;cursor:pointer}",
      ".lb-close{top:18px;right:18px}",
      ".lb-prev{left:18px;top:50%;margin-top:-23px}",
      ".lb-next{right:18px;top:50%;margin-top:-23px}",
      ".to-top{position:fixed;right:22px;bottom:22px;z-index:1500;width:48px;height:48px;border-radius:50%;border:2px solid rgb(209,209,89);background:#000;color:rgb(209,209,89);font-size:22px;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .3s ease}",
      ".to-top.is-shown{opacity:1;pointer-events:auto}",
      ".js-reveal{opacity:0;translate:0 30px;transition:opacity .7s ease,translate .7s ease}",
      ".js-reveal.is-visible{opacity:1;translate:0 0}",
      ".foot-contact a{color:inherit;text-decoration:none;border-bottom:1px solid rgb(209,209,89)}",
    ];
    const style = document.createElement("style");
    style.textContent = rules.join("");
    document.head.appendChild(style);
  }
  function setupLightbox() {
    const images = $$(".gallery-item img");
    if (!images.length) return;
    const box = document.createElement("div");
    box.className = "lb";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Image viewer");
    box.innerHTML =
      '<button class="lb-close" aria-label="Close">&times;</button><button class="lb-prev" aria-label="Previous image">&#8249;</button><img alt=""><p class="lb-caption"></p><button class="lb-next" aria-label="Next image">&#8250;</button>';
    document.body.appendChild(box);
    const bigImg = $("img", box);
    const caption = $(".lb-caption", box);
    const closeBtn = $(".lb-close", box);
    const prevBtn = $(".lb-prev", box);
    const nextBtn = $(".lb-next", box);
    let group = [];
    let index = 0;
    let lastFocused = null;
    function show() {
      const img = group[index];
      const landmark = img.closest(".landmark");
      const titleEl = landmark ? $(".landmark-text h1", landmark) : null;
      bigImg.src = img.currentSrc || img.src;
      bigImg.alt = img.alt;
      caption.textContent =
        (titleEl ? titleEl.textContent.trim() + " — " : "") +
        (index + 1) +
        " / " +
        group.length;
    }
    function open(img) {
      group = $$(".gallery-item img", img.closest(".landmark-gallery"));
      index = group.indexOf(img);
      lastFocused = document.activeElement;
      box.classList.add("is-open");
      document.body.style.overflow = "hidden";
      show();
      closeBtn.focus();
    }
    function close() {
      box.classList.remove("is-open");
      document.body.style.overflow = "";
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }
    function step(direction) {
      index = (index + direction + group.length) % group.length;
      show();
    }
    images.forEach(function (img) {
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      img.addEventListener("click", function () {
        open(img);
      });
      img.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open(img);
        }
      });
    });
    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () {
      step(-1);
    });
    nextBtn.addEventListener("click", function () {
      step(1);
    });
    box.addEventListener("click", function (event) {
      if (event.target === box) close();
    });
    document.addEventListener("keydown", function (event) {
      if (!box.classList.contains("is-open")) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
      if (event.key === "Tab") {
        const items = [closeBtn, prevBtn, nextBtn];
        const pos = items.indexOf(document.activeElement);
        const next = event.shiftKey
          ? pos <= 0
            ? items.length - 1
            : pos - 1
          : (pos + 1) % items.length;
        items[next].focus();
        event.preventDefault();
      }
    });
    let touchStartX = 0;
    box.addEventListener(
      "touchstart",
      function (event) {
        touchStartX = event.changedTouches[0].clientX;
      },
      { passive: true },
    );
    box.addEventListener(
      "touchend",
      function (event) {
        const dx = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      },
      { passive: true },
    );
  }
  function setupBackToTop() {
    const button = document.createElement("button");
    button.className = "to-top";
    button.setAttribute("aria-label", "Back to top");
    button.innerHTML = "&uarr;";
    document.body.appendChild(button);
    function update() {
      button.classList.toggle("is-shown", window.scrollY > 500);
    }
    window.addEventListener("scroll", update, { passive: true });
    button.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    update();
  }
  function setupReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const targets = $$(".landmark, .destination-card, .governorate-heading");
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add("is-visible");
          observer.unobserve(el);
          setTimeout(function () {
            el.classList.remove("js-reveal", "is-visible");
          }, 800);
        });
      },
      { threshold: 0.12 },
    );
    targets.forEach(function (el) {
      el.classList.add("js-reveal");
      observer.observe(el);
    });
  }
  function init() {
    injectStyles();
    setupLightbox();
    setupBackToTop();
    setupReveal();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
