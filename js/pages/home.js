/*
 home.js
 Apparitions au chargement et au défilement
 */

// --- Constantes ---

const REVEAL_TRIGGER = 0.86;

const STAGGER_GROUPS = [
  { selector: '.hero-logo-piece', step: 40, base: 260 },
  { selector: '.polaroid', step: 150, base: 0 },
  { selector: '.dream-copy p', step: 120, base: 0 },
  { selector: '.dream-doodle', step: 0, base: 90 },
  { selector: '.hello-copy p', step: 110, base: 0 },
  { selector: '.snapshot', step: 80, base: 0 },
  { selector: '.hello-line', step: 60, base: 140 },
  { selector: '.hello-project-points li', step: 90, base: 40 },
  { selector: '.generations-body', step: 0, base: 100 },
  { selector: '.audience-card', step: 140, base: 0 },
  { selector: '.follow-item', step: 75, base: 0 },
];

const REVEAL_DELAYS = [
  ['.hero-mark', 70],
  ['.hero-nav', 130],
  ['.hero-ticker', 220],
  ['.hero-tagline', 920],
  ['.generations-photo--elders', 120],
  ['.generations-star', 200],
  ['.generations-photo--selfie', 40],
  ['.generations-photo--group', 40],
  ['.embark-text', 40],
  ['.embark-link', 90],
  ['.embark-script', 150],
  ['.audience-script', 60],
  ['.kit', 40],
  ['.follow-email', 80],
  ['.follow-script', 160],
];

// --- Fonctions ---

function setRevealDelay($el, delay) {
  $el.style.setProperty('--reveal-delay', `${delay}ms`);
}

function applyStagger() {
  STAGGER_GROUPS.forEach((group) => {
    document.querySelectorAll(group.selector).forEach(($el, index) => {
      setRevealDelay($el, group.base + index * group.step);
    });
  });
}

function applyDelays() {
  REVEAL_DELAYS.forEach(([selector, delay]) => {
    const $el = document.querySelector(selector);

    if ($el) setRevealDelay($el, delay);
  });
}

/**
 * Prolonge la carte de Générations dans l'invitation,
 * pour que les courbes se suivent d'une section à l'autre.
 */
function alignEmbarkMap() {
  const $source = document.querySelector('.generations-map img');
  const $sourceBox = document.querySelector('.generations-map');
  const $target = document.querySelector('.embark-map img');
  const $targetBox = document.querySelector('.embark-map');

  if (!$source || !$sourceBox || !$target || !$targetBox || !$source.naturalWidth) return;

  const sourceRect = $sourceBox.getBoundingClientRect();
  const targetRect = $targetBox.getBoundingClientRect();
  const [positionX, positionY] = objectPositionRatio(getComputedStyle($source).objectPosition);
  const scale = Math.max(
    sourceRect.width / $source.naturalWidth,
    sourceRect.height / $source.naturalHeight,
  );
  const renderedWidth = $source.naturalWidth * scale;
  const renderedHeight = $source.naturalHeight * scale;
  const imageLeft = sourceRect.left + (sourceRect.width - renderedWidth) * positionX;
  const imageTop = sourceRect.top + (sourceRect.height - renderedHeight) * positionY;

  $target.style.width = `${renderedWidth}px`;
  $target.style.height = `${renderedHeight}px`;
  $target.style.left = `${imageLeft - targetRect.left}px`;
  $target.style.top = `${imageTop - targetRect.top}px`;
}

function objectPositionRatio(value) {
  const keyword = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
  const parts = value.trim().split(/\s+/);
  const ratios = parts.map((part) => {
    if (part.endsWith('%')) return Number.parseFloat(part) / 100;
    return keyword[part] ?? 0.5;
  });

  return [ratios[0] ?? 0.5, ratios[1] ?? 0.5];
}

function watchEmbarkMap() {
  const $source = document.querySelector('.generations-map img');
  const $generations = document.querySelector('.generations');
  const $embark = document.querySelector('.embark');

  if (!$source || !$generations || !$embark) return;

  const align = () => {
    alignEmbarkMap();
  };

  if ($source.complete) align();
  else $source.addEventListener('load', align, { once: true });

  const observer = new ResizeObserver(align);
  observer.observe($generations);
  observer.observe($embark);
  window.addEventListener('resize', align);
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function showReveal($el) {
  $el.classList.add('is-in');
}

function revealAll($elements) {
  $elements.forEach(($el) => {
    showReveal($el);
  });
}

/**
 * Montre les éléments dont le haut a passé la ligne de déclenchement.
 * Le test suit le cadre visuel, même dans les sections mises à l'échelle.
 * @param {Set<Element>} $pending
 */
function revealIfEntered($pending) {
  const triggerLine = window.innerHeight * REVEAL_TRIGGER;

  $pending.forEach(($el) => {
    if ($el.getBoundingClientRect().top < triggerLine) {
      showReveal($el);
      $pending.delete($el);
    }
  });
}

function playIntro($hero, $loadReveals) {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if ($hero) $hero.classList.add('is-ready');
      revealAll($loadReveals);
    });
  });
}

/**
 * Surveille le défilement tant qu'il reste des éléments à révéler.
 * @param {Element[]} $scrollReveals
 * @param {() => void} onCheck
 */
function watchScroll($scrollReveals, onCheck) {
  const $pending = new Set($scrollReveals);
  let isTicking = false;

  function requestCheck() {
    if (isTicking) return;
    isTicking = true;

    window.requestAnimationFrame(() => {
      isTicking = false;
      revealIfEntered($pending);

      if ($pending.size === 0) {
        window.removeEventListener('scroll', requestCheck);
        window.removeEventListener('resize', requestCheck);
      }
    });
  }

  document.addEventListener('focusin', (event) => {
    const $reveal = event.target.closest('.reveal');

    if (!$reveal || !$pending.has($reveal)) return;

    showReveal($reveal);
    $pending.delete($reveal);
  });

  onCheck(requestCheck);
  window.addEventListener('scroll', requestCheck, { passive: true });
  window.addEventListener('resize', requestCheck);
  window.addEventListener('load', requestCheck, { once: true });
}

function init() {
  const $reveals = document.querySelectorAll('.reveal');
  const $hero = document.querySelector('.hero');

  if (!$reveals.length) return;

  try {
    applyStagger();
    applyDelays();

    const $loadReveals = document.querySelectorAll('[data-reveal-on="load"]');
    const $scrollReveals = document.querySelectorAll('.reveal:not([data-reveal-on="load"])');

    if (prefersReducedMotion()) {
      if ($hero) $hero.classList.add('is-ready');
      revealAll($reveals);
      return;
    }

    playIntro($hero, $loadReveals);
    watchScroll($scrollReveals, (requestCheck) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(requestCheck);
      });
    });
  } catch (error) {
    console.error('Animations:', error);
    if ($hero) $hero.classList.add('is-ready');
    revealAll($reveals);
  }
}

// --- Initialisation ---

document.addEventListener('DOMContentLoaded', () => {
  watchEmbarkMap();
  init();
});
