(() => {
  // One set of links across the dashboard, driver profiles, and ticket tools.
  const pages = [
    ['dispatch', 'Dashboard Home', 'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z'],
    ['invite-driver', 'Invite New Driver', 'M14 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 8v6 M16 11h6'],
    ['drivers', 'View All Drivers', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 3.5a4 4 0 0 1 0 7 M22 21v-2a4 4 0 0 0-3-3.9'],
    ['scale-tickets', 'Scale Ticket Viewer', 'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21z M9 8h6 M9 12h6'],
    ['ocr-review', 'OCR Review', 'M3 8V4h5 M16 4h5v4 M21 16v4h-5 M8 20H3v-4 M8 12l3 3 5-6']
  ];
  function icon(path) {
    return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById('sideMenu');
    const trigger = document.querySelector('[aria-controls="sideMenu"]');
    const here = location.pathname.split('/').pop();
    menu.innerHTML = `
      <div class="side-menu-header">
        <img src="riteway-logo.png" alt="Riteway" class="side-menu-logo">
        <button type="button" class="side-menu-close" aria-label="Close menu" autofocus>${icon('M6 6l12 12 M18 6 6 18')}</button>
      </div>
      <h2 class="side-menu-title" id="menuHeading">Dispatch menu</h2>
      <nav aria-label="Dispatch">
        ${pages.map(([key, label, path]) => {
          const target = key + '.html';
          const state = target === here ? ' aria-current="page"' :
            here === 'driver.html' && key === 'drivers' ? ' aria-current="location"' : '';
          return `<a class="side-menu-item" href="${target}"${state}>${icon(path)}<span>${label}</span>${icon('M9 6l6 6-6 6')}</a>`;
        }).join('')}
      </nav>
      <div class="side-menu-footer"></div>`;

    trigger.addEventListener('click', () => {
      if (menu.open) return;
      menu.showModal();
      menu.scrollTop = 0;
      trigger.setAttribute('aria-expanded', 'true');
    });
    menu.querySelector('.side-menu-close').addEventListener('click', () => menu.close());
    menu.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (link) {
        if (link.getAttribute('aria-current') === 'page') event.preventDefault();
        menu.close();
      } else if (event.target === menu && event.clientX >= menu.getBoundingClientRect().right) {
        menu.close();
      }
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') event.stopPropagation();
    });
    menu.addEventListener('close', () => {
      trigger.setAttribute('aria-expanded', 'false');
      if (!menu.open && !document.documentElement.classList.contains('staff-locked')) {
        trigger.focus({preventScroll:true});
      }
    });
    window.addEventListener('pagehide', () => { if (menu.open) menu.close(); });
  });
})();
