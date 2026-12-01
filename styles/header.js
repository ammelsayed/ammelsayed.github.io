
// Removes "index.html" from the current URL path without reloading.
(function stripIndex() {
  const { pathname, search, hash } = window.location;
  if (pathname.endsWith('index.html')) {
    const cleanPath = pathname.slice(0, -'index.html'.length);
    window.history.replaceState(null, '', cleanPath + search + hash);
  }
})();

import { createSiteSearch } from './search.js';

// Upload the headers 
class MyHeader extends HTMLElement {
    connectedCallback() {
        // Check if user is logged in
        const isLoggedIn = sessionStorage.getItem('isAdmin') === 'true';        const loginText = isLoggedIn ? 'Logout' : 'Login';
        const loginHref = isLoggedIn ? 'javascript:logoutFromHeader()' : '/login.html';
        
        const navLinks = `
        <ul>
            <li><a href="/index.html" id="home">Home</a></li>
            <li><a href="/about/index.html" id="about">About</a></li>
            <li><a href="/publications/index.html" id="publications">Publications</a></li>
            <li><a href="/projects/index.html" id="projects">Projects</a></li>
            <li><a href="/blog/index.html" id="blog">Blog</a></li>
            <li><a href="/events/index.html" id="events">Events</a></li>
            <li><a href="/docs/CV.pdf" target="_blank" id="cv_download">My CV</a></li>
            <!-- <li><a href="${loginHref}" id="login">${loginText}</a></li> -->
        </ul>`;

        this.innerHTML = `    
        <header>
            <div class="inner-header">
                <!--Logo goes here-->
                <div class="logo-container">
                    <a href="/index.html">
                        <img src="/images/tap-icon.png" alt="Logo">
                        <h1>&Lambda;MM<span>Elsayed</span></h1>
                    </a>
                </div>

                <!--Navigation links goes here-->
                <div class="navigations">
                    <nav>${navLinks}</nav>
                    <button class="header-searchbtn" id="header-search" type="button" aria-label="Search" aria-expanded="false">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="11" cy="11" r="7"></circle>
                            <line x1="16.5" y1="16.5" x2="21" y2="21"></line>
                        </svg>
                    </button>
                    <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Theme" title="Theme">
                        <svg class="sun-icon" viewBox="0 0 24 24" style="display: none;">
                            <circle cx="12" cy="12" r="5"></circle>
                            <line x1="12" y1="1" x2="12" y2="3"></line>
                            <line x1="12" y1="21" x2="12" y2="23"></line>
                            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                            <line x1="1" y1="12" x2="3" y2="12"></line>
                            <line x1="21" y1="12" x2="23" y2="12"></line>
                            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                        </svg>
                        <svg class="moon-icon" viewBox="0 0 24 24" style="display: none;">
                            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                        </svg>
                        <svg class="system-icon" viewBox="0 0 24 24" style="display: none;">
                            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                            <line x1="8" y1="21" x2="16" y2="21"></line>
                            <line x1="12" y1="17" x2="12" y2="21"></line>
                        </svg>
                    </button>
                </div>

                <!--Menu goes here -->
                <div class="header-menu">
                    <div class="menu-button">
                        <button type="button" aria-label="Menu" aria-expanded="false">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <g class="bread bread-top"><line x1="3" y1="8" x2="21" y2="8"></line></g>
                                <g class="bread bread-bottom"><line x1="3" y1="16" x2="21" y2="16"></line></g>
                            </svg>
                        </button>

                        <div class="menu-navigations">
                            <nav>${navLinks}</nav>
                        </div>
                    </div>
                </div>
            </div>
        </header>`;

        this.highlightActiveLink();
        try {
            this.setupThemeToggle();
        } catch (e) {
            console.error('Theme toggle setup failed', e);
        }
        try {
            this.setupSearch();
        } catch (e) {
            console.error('Header search setup failed', e);
        }
        
        // Add logout function to window so it can be called from the link
        if (!window.logoutFromHeader) {
            window.logoutFromHeader = () => {
                sessionStorage.removeItem('isAdmin');
                window.location.href = '/login.html';
            };
        }
    }

    setupThemeToggle() {
        const toggleBtn = this.querySelector('#theme-toggle');
        if (!toggleBtn) return;
        const sunIcon = toggleBtn.querySelector('.sun-icon');
        const moonIcon = toggleBtn.querySelector('.moon-icon');
        const systemIcon = toggleBtn.querySelector('.system-icon');

        const theme = window.__theme || this._themeFallback();
        const cycle = { light: 'dark', dark: 'system', system: 'light' };
        const labels = { light: 'Light', dark: 'Dark', system: 'System' };

        const refreshIcons = (pref) =>
            this.updateIcons(pref, sunIcon, moonIcon, systemIcon, toggleBtn, labels);

        const persist = (pref) => {
            theme.persist(pref);
            theme.apply(pref);
            refreshIcons(pref);
        };

        let pref = theme.getPreference();
        theme.apply(pref);
        refreshIcons(pref);

        toggleBtn.addEventListener('click', () => {
            // Adopt any preference changed in another tab before advancing the
            // cycle, so a stale captured choice cannot overwrite a newer one.
            pref = theme.getPreference();
            pref = cycle[pref] || 'system';
            persist(pref);
        });

        // Adopt a preference changed in another tab, or an OS follow while in
        // system mode. The bootstrap owns the listeners and calls back here so
        // the captured preference and icons never go stale.
        theme.onPreferenceSync(() => {
            pref = theme.getPreference();
            theme.apply(pref);
            refreshIcons(pref);
        });
    }

    // Minimal standalone theme implementation used only if the early bootstrap
    // failed to load, so the header never throws and the search still works.
    _themeFallback() {
        const VALID = ['light', 'dark', 'system'];
        const listeners = [];
        let memoryPref = null;

        const getPreference = () => {
            if (memoryPref) return memoryPref;
            try {
                const stored = window.localStorage.getItem('theme');
                return VALID.indexOf(stored) !== -1 ? stored : 'system';
            } catch (e) {
                return 'system';
            }
        };
        const prefersDark = () => {
            if (!window.matchMedia) return false;
            try {
                return window.matchMedia('(prefers-color-scheme: dark)').matches;
            } catch (e) {
                return false;
            }
        };
        const resolve = (p) => (p === 'light' || p === 'dark') ? p : (prefersDark() ? 'dark' : 'light');
        const apply = (p) => document.documentElement.setAttribute('data-theme', resolve(p));
        const applyCurrent = () => apply(getPreference());
        const notify = () => listeners.forEach((fn) => fn());

        // Follow the OS while in system mode, and adopt changes from other
        // tabs, mirroring the bootstrap behavior as closely as possible.
        if (window.matchMedia) {
            try {
                const mq = window.matchMedia('(prefers-color-scheme: dark)');
                const onSchemeChange = () => {
                    if (getPreference() === 'system') { applyCurrent(); notify(); }
                };
                if (mq.addEventListener) mq.addEventListener('change', onSchemeChange);
                else if (mq.addListener) mq.addListener(onSchemeChange);
            } catch (e) { /* matchMedia unusable: skip OS follow */ }
        }
        window.addEventListener('storage', (e) => {
            if (e.key !== null && e.key !== 'theme') return;
            memoryPref = null;
            applyCurrent();
            notify();
        });

        return {
            STORAGE_KEY: 'theme',
            getPreference,
            resolveTheme: resolve,
            apply,
            persist(pref) {
                memoryPref = pref;
                try { window.localStorage.setItem('theme', pref); } catch (e) { /* ignore */ }
                apply(pref);
            },
            applyCurrent,
            systemPrefersDark: prefersDark,
            onPreferenceSync: (fn) => listeners.push(fn)
        };
    }

    // The field covers the bar and the results hang under it. Both are what the
    // reader sees while they search; the index behind them covers every page, so
    // the same control works on an article, a list page or the home page. The
    // panel is self-contained and never filters the list underneath it.
    setupSearch() {
        const placeholder = 'Search…';
        const header = this.querySelector('header');
        const trigger = this.querySelector('#header-search');

        const layer = document.createElement('div');
        layer.className = 'header-search';
        layer.hidden = true;
        layer.innerHTML = `
            <form class="header-search-form" role="search">
                <svg class="header-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="11" cy="11" r="7"></circle>
                    <line x1="16.5" y1="16.5" x2="21" y2="21"></line>
                </svg>
                <input class="header-search-field" type="search" autocomplete="off" spellcheck="false">
                <button class="header-search-close" type="button" aria-label="Close search">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                    </svg>
                </button>
            </form>`;
        header.appendChild(layer);

        const field = layer.querySelector('.header-search-field');
        field.placeholder = placeholder;
        field.setAttribute('aria-label', placeholder);

        let results;

        // menu.js owns the panel, the morph and the scroll lock. Delegate to
        // its close routine so the reverse animation and aria state stay in
        // sync; fall back to direct cleanup if that hook is unavailable.
        const closeMenu = () => {
            const menuRoot = this.querySelector('.header-menu');
            if (menuRoot && typeof menuRoot.closeMenu === 'function') {
                menuRoot.closeMenu();
                return;
            }
            const wrap = this.querySelector('.menu-button');
            const panel = this.querySelector('.menu-navigations');
            if (wrap) wrap.classList.remove('active');
            if (wrap) {
                const btn = wrap.querySelector('button');
                if (btn) btn.classList.remove('active');
            }
            if (panel) panel.classList.remove('visible');
            document.body.style.overflow = '';
        };

        const close = () => {
            if (layer.hidden) return;
            layer.hidden = true;
            if (results) results.hide();
            trigger.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
            if (field.value) field.value = '';
            // preventScroll keeps the reader where they were: focusing the icon
            // would otherwise jump the page back to the top.
            trigger.focus({ preventScroll: true });
        };

        results = createSiteSearch(field, { onDismiss: () => close() });

        const open = () => {
            closeMenu();
            layer.hidden = false;
            // The bar is the anchor for both the field and the panel, so its
            // measured height keeps them together on phones and on desktop.
            layer.style.height = `${header.getBoundingClientRect().height}px`;
            trigger.setAttribute('aria-expanded', 'true');
            document.body.style.overflow = 'hidden';
            results.show();
            results.update(field.value);
            field.focus();
        };

        // The field covers the icon while it is open, so the icon only opens it;
        // the close button, Escape and a click outside are what dismiss it.
        trigger.addEventListener('click', open);

        field.addEventListener('input', () => {
            results.update(field.value);
        });
        field.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                e.preventDefault();
                close();
            }
        });
        layer.querySelector('form').addEventListener('submit', e => e.preventDefault());
        layer.querySelector('.header-search-close').addEventListener('click', close);
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !layer.hidden) close();
            // Ctrl/⌘K is the shortcut readers expect for a site search.
            if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) {
                e.preventDefault();
                if (layer.hidden) open();
            }
        });
        window.addEventListener('resize', () => {
            if (layer.hidden) return;
            layer.style.height = `${header.getBoundingClientRect().height}px`;
            results.layout();
        });
    }

    updateIcons(pref, sunIcon, moonIcon, systemIcon, toggleBtn, labels) {
        sunIcon.style.display = pref === 'light' ? 'block' : 'none';
        moonIcon.style.display = pref === 'dark' ? 'block' : 'none';
        systemIcon.style.display = pref === 'system' ? 'block' : 'none';
        const label = labels[pref] || 'System';
        toggleBtn.setAttribute('aria-label', `Theme: ${label}`);
        toggleBtn.setAttribute('title', `Theme: ${label}`);
    }

    highlightActiveLink() {
        const currentPath = window.location.pathname;
        const links = this.querySelectorAll('nav a');
        links.forEach(link => {
            const linkPath = link.getAttribute('href');
            if (currentPath === linkPath || (currentPath === '/' && linkPath === '/index.html')) {
                link.classList.add('active');
            }
        });
    }
}
customElements.define('my-header', MyHeader)