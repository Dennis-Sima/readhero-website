(function () {
  "use strict";

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var AUTO_INTERVAL = 3000;

  // 1. Mobile Navigation Drawer
  var navToggle = document.getElementById("navToggle");
  var mobileDrawer = document.getElementById("mobileDrawer");

  function closeDrawer() {
    if (!navToggle || !mobileDrawer) return;
    mobileDrawer.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    mobileDrawer.setAttribute("aria-hidden", "true");
  }

  if (navToggle && mobileDrawer) {
    navToggle.addEventListener("click", function () {
      var isOpen = mobileDrawer.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    });

    mobileDrawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeDrawer);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) closeDrawer();
    });
  }

  // 2. Scroll Reveal (with safe fallback)
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });

    requestAnimationFrame(function () {
      revealEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 80) {
          el.classList.add("is-visible");
          observer.unobserve(el);
        }
      });
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  // 3. Horizontal Feature Carousel (always-on 3s auto-advance, resets timer on click/touch)
  var carousel = document.getElementById("featureCarousel");
  var prevBtn = document.getElementById("carouselPrev");
  var nextBtn = document.getElementById("carouselNext");

  if (carousel && prevBtn && nextBtn) {
    var cards = Array.prototype.slice.call(carousel.querySelectorAll(".feature-card"));
    var carouselTimer = null;

    function getMaxScroll() {
      return Math.max(0, carousel.scrollWidth - carousel.clientWidth);
    }

    function updateCarouselButtons() {
      var maxScroll = getMaxScroll();
      prevBtn.disabled = carousel.scrollLeft <= 4;
      nextBtn.disabled = carousel.scrollLeft >= maxScroll - 4;
    }

    function scrollToNextCard(wrap) {
      var maxScroll = getMaxScroll();
      if (maxScroll <= 4 || !cards.length) return;

      if (carousel.scrollLeft >= maxScroll - 6) {
        if (wrap) {
          carousel.scrollTo({ left: 0, behavior: "smooth" });
        }
        return;
      }

      var targetLeft = maxScroll;
      for (var i = 0; i < cards.length; i++) {
        var cardLeft = cards[i].offsetLeft - carousel.offsetLeft;
        if (cardLeft > carousel.scrollLeft + 6) {
          targetLeft = Math.min(cardLeft, maxScroll);
          break;
        }
      }
      carousel.scrollTo({ left: targetLeft, behavior: "smooth" });
    }

    function scrollToPrevCard() {
      var maxScroll = getMaxScroll();
      if (maxScroll <= 4 || !cards.length) return;

      var targetLeft = 0;
      for (var i = cards.length - 1; i >= 0; i--) {
        var cardLeft = cards[i].offsetLeft - carousel.offsetLeft;
        if (cardLeft < carousel.scrollLeft - 6) {
          targetLeft = Math.max(0, cardLeft);
          break;
        }
      }
      carousel.scrollTo({ left: targetLeft, behavior: "smooth" });
    }

    function stopCarouselAuto() {
      if (carouselTimer) {
        window.clearInterval(carouselTimer);
        carouselTimer = null;
      }
    }

    function startCarouselAuto() {
      if (prefersReducedMotion) return;
      stopCarouselAuto();
      carouselTimer = window.setInterval(function () {
        if (document.hidden) return;
        scrollToNextCard(true);
      }, AUTO_INTERVAL);
    }

    prevBtn.addEventListener("click", function () {
      scrollToPrevCard();
      startCarouselAuto();
    });

    nextBtn.addEventListener("click", function () {
      scrollToNextCard(false);
      startCarouselAuto();
    });

    carousel.addEventListener(
      "touchend",
      function () {
        startCarouselAuto();
      },
      { passive: true }
    );
    carousel.addEventListener(
      "touchcancel",
      function () {
        startCarouselAuto();
      },
      { passive: true }
    );

    carousel.addEventListener("scroll", updateCarouselButtons, { passive: true });
    window.addEventListener("resize", updateCarouselButtons);
    updateCarouselButtons();
    startCarouselAuto();
  }

  // 4. Interactive Deep-Dive Showcase Tabs (always-on 3s auto-advance, never pauses on hover/focus)
  document.querySelectorAll("[data-showcase]").forEach(function (block) {
    var tabs = Array.prototype.slice.call(block.querySelectorAll(".showcase-tab"));
    var images = block.querySelectorAll(".showcase-img");
    if (!tabs.length) return;

    var currentIndex = Math.max(
      0,
      tabs.findIndex(function (t) {
        return t.classList.contains("is-active");
      })
    );
    var timer = null;

    // Preload inactive showcase screenshots once section approaches viewport
    if ("IntersectionObserver" in window) {
      var preloadObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              images.forEach(function (img) {
                img.loading = "eager";
              });
              preloadObserver.disconnect();
            }
          });
        },
        { rootMargin: "400px 0px" }
      );
      preloadObserver.observe(block);
    }

    function clearTimer() {
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function restartProgress(tab) {
      tabs.forEach(function (t) {
        t.classList.remove("is-progressing");
      });
      if (prefersReducedMotion || !tab) return;
      void tab.offsetWidth;
      tab.classList.add("is-progressing");
    }

    function scheduleTick() {
      if (prefersReducedMotion) return;
      clearTimer();
      if (document.hidden) return;
      timer = window.setTimeout(function () {
        timer = null;
        if (!document.hidden) {
          activateTab(currentIndex + 1);
        }
      }, AUTO_INTERVAL);
    }

    function activateTab(index) {
      currentIndex = (index + tabs.length) % tabs.length;
      var activeTab = tabs[currentIndex];
      var target = activeTab.getAttribute("data-target");

      tabs.forEach(function (t) {
        var active = t === activeTab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });

      images.forEach(function (img) {
        img.classList.toggle("is-active", img.getAttribute("data-panel") === target);
      });

      restartProgress(activeTab);
      scheduleTick();
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        activateTab(idx);
      });
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        clearTimer();
      } else {
        restartProgress(tabs[currentIndex]);
        scheduleTick();
      }
    });

    activateTab(currentIndex);
  });

  // 5. FAQ Accordion
  document.querySelectorAll(".faq-trigger").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      if (!item) return;
      var willOpen = !item.classList.contains("is-open");

      var list = item.parentElement;
      if (list && willOpen) {
        list.querySelectorAll(".faq-item.is-open").forEach(function (openItem) {
          if (openItem !== item) {
            openItem.classList.remove("is-open");
            var otherBtn = openItem.querySelector(".faq-trigger");
            if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
          }
        });
      }

      item.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });
})();
