(() => {
  const sections = [...document.querySelectorAll('[data-account-section]')];
  const links = [...document.querySelectorAll('[data-account-section-link]')];
  let initialized = false;

  function showSection() {
    const requested = location.hash.slice(1);
    const matchesSection = sections.some((section) => section.dataset.accountSection === requested);
    if (initialized && requested && !matchesSection) return;
    const active = matchesSection ? requested : 'profile';
    sections.forEach((section) => { section.hidden = section.dataset.accountSection !== active; });
    links.forEach((link) => {
      if (link.dataset.accountSectionLink === active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    initialized = true;
    if (matchesSection) requestAnimationFrame(() => window.scrollTo(0, 0));
  }

  window.addEventListener('hashchange', showSection);
  window.addEventListener('load', () => {
    if (sections.some((section) => `#${section.dataset.accountSection}` === location.hash)) {
      window.setTimeout(() => window.scrollTo(0, 0), 0);
    }
  }, { once: true });
  showSection();
})();
