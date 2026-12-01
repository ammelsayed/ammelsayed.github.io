document.addEventListener("DOMContentLoaded", function() {
  // Get references (keep simple, similar style)
  var headerMenu = document.querySelector('.header-menu');
  if (!headerMenu) return;

  var menuWrap = headerMenu.querySelector('.menu-button');      // wrapper div
  var btn = menuWrap.querySelector('button');                 // the actual button
  var menu = menuWrap.querySelector('.menu-navigations');       // the full-screen panel

  // Match the bread-line transition duration in header.css
  var CLOSE_ANIMATION = 240;
  var closeTimer = null;

  function openMenu() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    menuWrap.classList.remove('closing');
    btn.classList.remove('closing');
    menuWrap.classList.add('active');
    btn.classList.add('active');
    menu.classList.add('visible');
    btn.setAttribute('aria-expanded', 'true');
    // lock page scroll when open
    document.body.style.overflow = 'hidden';
  }

  function finishClose() {
    menuWrap.classList.remove('active');
    btn.classList.remove('active');
    menu.classList.remove('visible');
    menuWrap.classList.remove('closing');
    btn.classList.remove('closing');
    closeTimer = null;
    // release the scroll lock only once the panel has fully closed
    document.body.style.overflow = '';
  }

  // Play the reverse morph first, then clear the open state once it finishes.
  function closeMenu() {
    if (!menuWrap.classList.contains('active') || closeTimer) return;
    menuWrap.classList.add('closing');
    btn.classList.add('closing');
    btn.setAttribute('aria-expanded', 'false');
    closeTimer = window.setTimeout(finishClose, CLOSE_ANIMATION);
  }

  // Exposed for the header search handler, which closes the menu before
  // opening the search layer so the reverse morph and aria state stay in sync.
  headerMenu.closeMenu = closeMenu;

  // Toggle menu open/close on click (morph button + show panel)
  btn.addEventListener('click', function () {
    // a tap during the close animation cancels the pending close and reopens
    if (closeTimer) { openMenu(); return; }
    if (menuWrap.classList.contains('active')) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  // close when clicking a link inside the menu (good UX on mobile)
  var links = menu.querySelectorAll('a');
  Array.prototype.forEach.call(links, function(link) {
    link.addEventListener('click', closeMenu);
  });

  // close when clicking on the overlay area (outside the list)
  menu.addEventListener('click', function(e) {
    if (e.target === menu) closeMenu();
  });

  // close with Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && menu.classList.contains('visible')) closeMenu();
  });
});
