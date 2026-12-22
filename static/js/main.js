// Play videos only while they are on screen, and respect a manual pause.
(function () {
  const videos = document.querySelectorAll('.card video');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reducedMotion) {
    const state = new Map();

    const update = (video) => {
      const s = state.get(video);
      if (s.visible && !s.userPaused && !document.hidden) {
        if (video.paused) video.play().catch(() => {});
      } else if (!s.visible && !video.paused) {
        s.autoPausing = true;
        video.pause();
      }
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        state.get(entry.target).visible = entry.isIntersecting;
        update(entry.target);
      });
    }, { threshold: 0.15 });

    videos.forEach((video) => {
      const s = { visible: false, userPaused: false, autoPausing: false };
      state.set(video, s);
      video.addEventListener('pause', () => {
        if (!s.autoPausing && !document.hidden) s.userPaused = true;
        s.autoPausing = false;
      });
      video.addEventListener('play', () => { s.userPaused = false; });
      observer.observe(video);
    });

    document.addEventListener('visibilitychange', () => videos.forEach(update));
  }

  // Highlight the current section in the table of contents.
  const links = [...document.querySelectorAll('.toc li a')];
  const targets = links.map((link) => document.getElementById(link.hash.slice(1)));
  let queued = false;
  let clicked = -1; // a clicked entry stays highlighted until the reader scrolls
  const highlight = () => {
    queued = false;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let current = -1;
    targets.forEach((target, i) => {
      if (target.getBoundingClientRect().top <= window.innerHeight * 0.3) current = i;
    });
    if (atEnd) current = links.length - 1;
    if (clicked >= 0) current = clicked;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  const queueHighlight = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(highlight);
    }
  };
  window.addEventListener('scroll', queueHighlight, { passive: true });
  window.addEventListener('resize', queueHighlight);
  links.forEach((link, i) => link.addEventListener('click', () => {
    clicked = i;
    queueHighlight();
  }));
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((type) => {
    window.addEventListener(type, () => { clicked = -1; }, { passive: true });
  });
  highlight();

  const button = document.querySelector('.copy-button');
  if (button && navigator.clipboard) {
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(document.querySelector('#bibtex-code').textContent.trim());
        button.textContent = 'Copied';
      } catch (e) {
        button.textContent = 'Copy failed';
      }
      setTimeout(() => { button.textContent = 'Copy'; }, 1800);
    });
  }
})();
