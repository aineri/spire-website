(() => {
  const tolerance = 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('[data-carousel]').forEach(track => {
    const cards = [...track.children];
    if (cards.length < 2) return;

    const label = track.dataset.carousel;
    const hint = document.getElementById(track.getAttribute('aria-describedby'));
    const controls = document.createElement('div');
    controls.className = 'track-controls';
    controls.hidden = true;
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Bla i ' + label);

    const button = (name, arrow) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.textContent = arrow;
      element.setAttribute('aria-label', name + ' i ' + label);
      element.setAttribute('aria-controls', track.id);
      return element;
    };
    const previous = button('Forrige kort', '←');
    const next = button('Neste kort', '→');
    const status = document.createElement('span');
    controls.append(previous, status, next);
    track.before(controls);

    const measure = () => {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      const x = Math.max(0, Math.min(track.scrollLeft, max));
      const left = track.getBoundingClientRect().left + track.clientLeft;
      const padding = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
      return { max, x, left, right: left + track.clientWidth, padding };
    };

    const update = () => {
      const { max, x, left, right } = measure();
      const scrollable = max > tolerance;
      controls.hidden = !scrollable;
      if (hint) hint.hidden = !scrollable;
      track.tabIndex = scrollable ? 0 : -1;
      previous.setAttribute('aria-disabled', String(x <= tolerance));
      next.setAttribute('aria-disabled', String(x >= max - tolerance));

      const geometry = cards.map(card => card.getBoundingClientRect());
      let visible = geometry.map((rect, i) =>
        rect.left >= left - tolerance && rect.right <= right + tolerance ? i + 1 : 0
      ).filter(Boolean);
      if (!visible.length) {
        const overlap = rect => Math.max(0, Math.min(rect.right, right) - Math.max(rect.left, left));
        const mostVisible = geometry.reduce((best, rect, i) =>
          overlap(rect) > overlap(geometry[best]) ? i : best, 0);
        visible = [mostVisible + 1];
      }
      const first = visible[0], last = visible[visible.length - 1];
      status.textContent = 'Kort ' + (first === last ? first : first + '–' + last) + ' av ' + cards.length;
    };

    const move = (direction, edge) => {
      const { max, x, left, padding } = measure();
      if (max <= tolerance) return;
      const positions = cards.map(card =>
        Math.min(max, Math.max(0, track.scrollLeft + card.getBoundingClientRect().left - left - padding))
      );
      const target = edge === 'start' ? 0 : edge === 'end' ? max :
        direction > 0 ? (positions.find(position => position > x + tolerance) ?? max) :
          (positions.slice().reverse().find(position => position < x - tolerance) ?? 0);
      if (Math.abs(target - x) <= tolerance) return;
      track.scrollTo({ left: target, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    };

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('keydown', event => {
      if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          track.scrollWidth - track.clientWidth <= tolerance) return;
      switch (event.key) {
        case 'ArrowLeft': move(-1); break;
        case 'ArrowRight': move(1); break;
        case 'Home': move(0, 'start'); break;
        case 'End': move(0, 'end'); break;
        default: return;
      }
      event.preventDefault();
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
    update();
  });
})();
