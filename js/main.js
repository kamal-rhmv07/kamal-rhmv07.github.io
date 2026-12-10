const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.textContent = isOpen ? "Close" : "Menu";
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      siteNav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "Menu";
    }
  });
}

const year = document.querySelector("#year");
if (year) {
  year.textContent = String(new Date().getFullYear());
}

// Fade out before following internal links; new pages fade in via CSS.
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target === "_blank" || link.hasAttribute("download")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const url = new URL(link.href, location.href);
  const samePage = url.pathname === location.pathname && url.search === location.search;
  if (url.protocol !== location.protocol || url.host !== location.host) return;
  if (samePage) return;

  event.preventDefault();
  document.body.classList.add("is-leaving");
  setTimeout(() => { location.href = url.href; }, 250);
});

// Restore the page when returning through the back/forward cache.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) document.body.classList.remove("is-leaving");
});

const nameElement = document.querySelector(".hero-name");
const heroPhoto = document.querySelector(".hero-photo");
const heroMeta = document.querySelector(".hero-meta");
const heroScrollContent = document.querySelector(".hero-scroll-content");
const whatCards = document.querySelectorAll(".what-card");

if (nameElement) {
  const name = "KAMAL RAHIMOV";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  nameElement.textContent = "";

  if (reduceMotion) {
    nameElement.textContent = name;
    heroMeta?.classList.add("is-visible");
    heroPhoto?.classList.add("is-visible");
  } else {
    const letters = [...name].map((character, index) => {
      const letter = document.createElement("span");
      letter.className = "name-letter";
      letter.setAttribute("aria-hidden", "true");
      nameElement.appendChild(letter);

      if (character === " ") {
        letter.classList.add("name-space");
        letter.textContent = "\u00a0";
        return letter;
      }

      letter.textContent = character;
      letter.style.animationDelay = `${index * 60}ms`;
      return letter;
    });

    nameElement.setAttribute("aria-label", name);

    window.setTimeout(() => {
      heroMeta?.classList.add("is-visible");
    }, 1250);

    window.setTimeout(() => {
      heroPhoto?.classList.add("is-visible");
    }, 1750);
  }
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let scrollFrame = 0;

const updateHeroOnScroll = () => {
  scrollFrame = 0;

  if (!heroScrollContent || reducedMotion) {
    return;
  }

  const progress = Math.min(window.scrollY / (window.innerHeight * 0.85), 1);
  heroScrollContent.style.transform =
    `translate3d(0, ${-progress * 44}px, 0) scale(${1 - progress * 0.055})`;
  heroScrollContent.style.opacity = String(1 - progress * 0.78);
};

if (heroScrollContent && !reducedMotion) {
  window.addEventListener("scroll", () => {
    if (!scrollFrame) {
      scrollFrame = window.requestAnimationFrame(updateHeroOnScroll);
    }
  }, { passive: true });
  updateHeroOnScroll();
}

if (whatCards.length) {
  if (reducedMotion || !("IntersectionObserver" in window)) {
    whatCards.forEach((card) => card.classList.add("is-visible"));
  } else {
    const cardObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    whatCards.forEach((card) => cardObserver.observe(card));
  }
}

const aboutPage = document.querySelector(".about-page");
const animatePageTitle = (element, letterClass, delayStep) => {
  const text = element.textContent.trim();

  if (reducedMotion) {
    element.textContent = text;
    return;
  }

  element.textContent = "";
  let word = null;

  [...text].forEach((character, index) => {
    if (character === " ") {
      element.appendChild(document.createTextNode(" "));
      word = null;
      return;
    }

    if (!word) {
      word = document.createElement("span");
      word.className = "page-title-word";
      element.appendChild(word);
    }

    const letter = document.createElement("span");
    letter.className = letterClass;
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = character;
    letter.style.animationDelay = `${index * delayStep}ms`;
    word.appendChild(letter);
  });
  element.setAttribute("aria-label", text);
};

if (aboutPage) {
  const aboutTitle = aboutPage.querySelector(".about-title");

  if (aboutTitle) {
    animatePageTitle(aboutTitle, "page-title-letter", 55);
  }

  document.body.classList.add("has-reveal");

  const wordRevealElements = aboutPage.querySelectorAll(".word-reveal");
  wordRevealElements.forEach((element) => {
    const text = element.textContent.trim();
    const words = text.split(/\s+/);
    const accessibleText = document.createElement("span");
    const visualText = document.createElement("span");

    accessibleText.className = "visually-hidden";
    accessibleText.textContent = text;
    visualText.className = "word-reveal-visual";
    visualText.setAttribute("aria-hidden", "true");

    words.forEach((word, index) => {
      const wordElement = document.createElement("span");
      wordElement.className = "word-reveal-word";
      wordElement.style.transitionDelay = `${index * 24}ms`;
      wordElement.textContent = word;
      visualText.appendChild(wordElement);

      if (index < words.length - 1) {
        visualText.appendChild(document.createTextNode(" "));
      }
    });

    element.replaceChildren(accessibleText, visualText);
  });

  aboutPage.querySelectorAll("[data-stagger]").forEach((group) => {
    [...group.children].forEach((item, index) => {
      if (item.classList.contains("reveal-up")) {
        item.style.transitionDelay = `${index * 80}ms`;
      }
    });
  });

  const revealTargets = aboutPage.querySelectorAll(".word-reveal, .reveal-up");

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
  } else {
    const aboutObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    revealTargets.forEach((element) => aboutObserver.observe(element));
  }
}

const projectsPage = document.querySelector(".projects-page");

if (projectsPage) {
  const projectsTitle = projectsPage.querySelector(".projects-title");
  if (projectsTitle) {
    animatePageTitle(projectsTitle, "page-title-letter", 55);
  }

  document.body.classList.add("has-reveal");
  const projectBlocks = projectsPage.querySelectorAll(".project-block");
  projectBlocks.forEach((block, index) => {
    block.style.transitionDelay = `${index * 100}ms`;
  });

  if (reducedMotion || !("IntersectionObserver" in window)) {
    projectBlocks.forEach((block) => block.classList.add("is-visible"));
  } else {
    const projectObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    projectBlocks.forEach((block) => projectObserver.observe(block));
  }
}

// Photo lightbox for the New York gallery
const nyPhotos = [...document.querySelectorAll(".ny-item")];

if (nyPhotos.length) {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Photo viewer");
  box.innerHTML =
    '<button class="lightbox-btn lightbox-close" type="button" aria-label="Close">&times;</button>' +
    '<button class="lightbox-btn lightbox-prev" type="button" aria-label="Previous photo">&#8249;</button>' +
    '<img alt="">' +
    '<p class="lightbox-caption"></p>' +
    '<button class="lightbox-btn lightbox-next" type="button" aria-label="Next photo">&#8250;</button>';
  document.body.appendChild(box);

  const boxImage = box.querySelector("img");
  const boxCaption = box.querySelector(".lightbox-caption");
  let current = 0;
  let opener = null;

  const show = (index) => {
    current = (index + nyPhotos.length) % nyPhotos.length;
    const img = nyPhotos[current].querySelector("img");
    boxImage.src = img.currentSrc || img.src;
    boxImage.alt = img.alt;
    boxCaption.textContent = nyPhotos[current].querySelector("figcaption").textContent;
  };

  const close = () => {
    box.classList.remove("is-open");
    if (opener) opener.focus();
  };

  nyPhotos.forEach((item, index) => {
    item.querySelector(".ny-photo").addEventListener("click", (event) => {
      opener = event.currentTarget;
      show(index);
      box.classList.add("is-open");
      box.querySelector(".lightbox-close").focus();
    });
  });

  box.addEventListener("click", (event) => {
    if (event.target === box || event.target.closest(".lightbox-close")) close();
    else if (event.target.closest(".lightbox-prev")) show(current - 1);
    else if (event.target.closest(".lightbox-next")) show(current + 1);
  });

  document.addEventListener("keydown", (event) => {
    if (!box.classList.contains("is-open")) return;
    if (event.key === "Escape") close();
    else if (event.key === "ArrowLeft") show(current - 1);
    else if (event.key === "ArrowRight") show(current + 1);
  });
}

// Back-to-top button (not on the game page).
if (!document.querySelector(".ada-intro")) {
  const toTop = document.createElement("button");
  toTop.className = "back-to-top";
  toTop.type = "button";
  toTop.setAttribute("aria-label", "Back to top");
  toTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(toTop);

  const updateToTop = () => toTop.classList.toggle("is-visible", window.scrollY > 400);
  window.addEventListener("scroll", updateToTop, { passive: true });
  updateToTop();

  toTop.addEventListener("click", () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
}