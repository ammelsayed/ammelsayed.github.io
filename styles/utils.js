/**
 * Shared utility for rendering cards for Blog, Projects, Events, and Publications.
 * Supports a unified content schema for easy scaling across different sections.
 */
async function ensureYamlParser() {
    if (window.jsyaml) return;

    await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Unable to load YAML parser'));
        document.head.appendChild(script);
    });
}

async function loadStructuredData(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    const text = await response.text();
    const cleanUrl = url.split('?')[0];
    const ext = cleanUrl.split('.').pop()?.toLowerCase();

    if (ext === 'json') {
        return JSON.parse(text);
    }

    if (ext === 'yaml' || ext === 'yml') {
        await ensureYamlParser();
        return window.jsyaml.load(text);
    }

    throw new Error(`Unsupported data format: ${ext || 'unknown'}`);
}

async function parseFrontMatter(text) {
    const match = text.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)([\s\S]*)$/);
    if (!match) return { data: {}, content: text };
    await ensureYamlParser();
    return { data: window.jsyaml.load(match[1]) || {}, content: match[2] };
}

async function loadBlogPosts() {
    return loadStructuredData('/data/blogs.generated.json');
}

window.loadStructuredData = loadStructuredData;
window.loadBlogPosts = loadBlogPosts;
window.parseFrontMatter = parseFrontMatter;

// The data files carry an emoji per metadata entry. Drawing those as outline
// icons keeps the byline calm and identical across platforms, where the emoji
// itself would render in a different font on every system.
const META_ICONS = {
    '🗓': 'calendar',
    '📅': 'calendar',
    '📍': 'pin',
    '👁': 'eye',
    '🕮': 'book',
    '📖': 'book',
    '📄': 'file',
    '📝': 'file',
    '🌐': 'code',
    '⏱': 'clock',
    '🕒': 'clock',
    '🏆': 'award',
    '💻': 'monitor',
    '🖥': 'monitor',
    '🔬': 'atom',
    '⚛': 'atom',
    '📊': 'chart',
    '📈': 'chart'
};

const ICON_PATHS = {
    calendar: '<rect x="3" y="5" width="18" height="15" rx="3"></rect><line x1="8" y1="3.5" x2="8" y2="7"></line><line x1="16" y1="3.5" x2="16" y2="7"></line><line x1="3" y1="10.5" x2="21" y2="10.5"></line>',
    pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"></path><circle cx="12" cy="10" r="2.6"></circle>',
    eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"></path><circle cx="12" cy="12" r="2.6"></circle>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"></path><line x1="8" y1="7" x2="16" y2="7"></line>',
    file: '<path d="M13.5 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"></path><line x1="13.5" y1="3" x2="13.5" y2="8.5"></line><line x1="19" y1="8.5" x2="13.5" y2="8.5"></line><line x1="9" y1="13" x2="15" y2="13"></line><line x1="9" y1="17" x2="15" y2="17"></line>',
    code: '<path d="M14.5 6.5 20 12l-5.5 5.5"></path><path d="M9.5 6.5 4 12l5.5 5.5"></path>',
    clock: '<circle cx="12" cy="12" r="9"></circle><line x1="12" y1="7.5" x2="12" y2="12"></line><line x1="12" y1="12" x2="16" y2="14"></line>',
    award: '<circle cx="12" cy="8" r="5"></circle><path d="M8.8 12.4 8 21l4-2 4 2-.8-8.6"></path>',
    monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2.5"></rect><line x1="12" y1="16.5" x2="12" y2="20"></line><line x1="8" y1="20" x2="16" y2="20"></line>',
    chart: '<line x1="6" y1="20" x2="6" y2="14"></line><line x1="12" y1="20" x2="12" y2="8"></line><line x1="18" y1="20" x2="18" y2="11"></line>',
    atom: '<circle cx="12" cy="12" r="1.6"></circle><ellipse cx="12" cy="12" rx="9.5" ry="4.6" transform="rotate(45 12 12)"></ellipse><ellipse cx="12" cy="12" rx="9.5" ry="4.6" transform="rotate(-45 12 12)"></ellipse>'
};

// Icons are parsed from their markup rather than assigned through innerHTML,
// and the result is cached: a list page asks for the same handful of shapes.
const iconCache = new Map();

function metaIconFor(icon) {
    if (!icon) return null;
    // Emoji in the data files are written with an emoji variation selector,
    // which never matches a plain key in the table above.
    const key = String(icon).replace(/\uFE0F|\u200D/g, '');
    const name = META_ICONS[key];
    if (!name) return null;
    if (iconCache.has(name)) return iconCache.get(name).cloneNode(true);

    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="meta-icon" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
    const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    iconCache.set(name, parsed);
    return parsed.cloneNode(true);
}

// One row of "icon + text" pairs. Metadata never prints an emoji: an entry whose
// emoji has no shape here keeps its text and loses the mark, so a row can't fall
// back to a coloured glyph in the middle of an outline set.
function appendMetaItems(target, meta) {
    if (!meta || !Array.isArray(meta)) return;
    meta.forEach(entry => {
        const span = document.createElement('span');
        span.className = 'meta-item';
        const icon = metaIconFor(entry.icon);
        if (icon) span.appendChild(icon);
        span.appendChild(document.createTextNode(entry.text == null ? '' : String(entry.text)));
        target.appendChild(span);
    });
}

// A byline label that is an actual date: a full or abbreviated month name
// followed by a four-digit year. A bare "Word YYYY" tag (e.g. a venue) must
// not be mistaken for a date.
const DATE_LABEL_RE = /^(January|Jan|February|Feb|March|Mar|April|Apr|May|June|Jun|July|Jul|August|Aug|September|Sep|October|Oct|November|Nov|December|Dec)\s+\d{4}$/i;

// Resolve a metadata emoji to its outline-icon name, mirroring metaIconFor.
function metaIconName(icon) {
    if (!icon) return null;
    const key = String(icon).replace(/\uFE0F|\u200D/g, '');
    return META_ICONS[key] || null;
}

// Whether a metadata entry already carries a date: any calendar outline icon
// or a real "Month YYYY" label, matching the byline detection used on posts.
function metaHasDate(meta) {
    return Array.isArray(meta) && meta.some(m =>
        metaIconName(m.icon) === 'calendar' || DATE_LABEL_RE.test(String(m.text || '').trim())
    );
}

// Format an ISO "YYYY-MM-DD" date as "Month YYYY" in UTC, matching the blog
// byline. Out-of-range dates (e.g. Feb 30) are rejected instead of being
// rolled over to the next month, and anything unparseable returns an empty
// string.
function formatYearMonth(value) {
    if (!value) return '';
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(value).trim());
    if (!match) return '';
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// Date-aware metadata: a card that carries an ISO date but no date entry in
// its meta gets a calendar byline item, so projects show their date like
// publications, events, and blog posts do. Existing date entries are kept
// as-is and are never duplicated.
function metaWithDate(item) {
    const meta = Array.isArray(item.meta) ? item.meta.slice() : [];
    if (metaHasDate(meta)) return meta;
    const label = formatYearMonth(item.date);
    if (!label) return meta;
    meta.unshift({ icon: '🗓️', text: label });
    return meta;
}

window.metaIconFor = metaIconFor;

// Descriptions in data/*.yaml are authored HTML (press links, bold labels).
// They are parsed and copied through a small allow-list instead of being handed
// to innerHTML, so authored text can never land inside a tag or an attribute.
const RICH_TEXT_TAGS = new Set(['A', 'B', 'STRONG', 'EM', 'I', 'BR', 'SPAN', 'CODE', 'U', 'SMALL', 'SUP', 'SUB']);
// Only absolute http(s), mailto, in-page anchors and root-relative paths. A
// protocol-relative "//host" is rejected: it would take the visitor to another
// host on the page's own scheme.
const SAFE_URL = /^(?:https?:|mailto:|#|\/(?!\/))/i;

// Any card link (author, DOI, description) goes through this before it is
// assigned, so a javascript: or data: URL in the data can never become a
// clickable link. A backslash is refused too: the browser folds "\" into "/",
// so "/\host" would resolve as protocol-relative and leave this origin.
function safeHref(value, fallback) {
    const url = typeof value === 'string' ? value.trim() : '';
    if (!url || url.includes('\\')) return fallback;
    return SAFE_URL.test(url) ? url : fallback;
}

// A block element outside the allow-list is reduced to its text, with a space at
// its boundaries so <p>First</p><p>Second</p> does not read as "FirstSecond".
const BLOCK_TAGS = new Set(['P', 'DIV', 'LI', 'UL', 'OL', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'TR', 'SECTION', 'ARTICLE']);

function separateWords(target) {
    const last = target.lastChild;
    if (!last) return;
    const text = last.nodeType === Node.TEXT_NODE ? last.nodeValue : last.textContent;
    if (text && !/\s$/.test(text)) target.appendChild(document.createTextNode(' '));
}

// Card images are assigned their url only once they are in the document and near
// the viewport: a detached <img src> starts downloading immediately, and
// loading="lazy" only applies to an element the browser has laid out.
let cardImageObserver = null;

function loadCardImage(image) {
    const src = image.getAttribute('data-src');
    if (!src) return;
    image.removeAttribute('data-src');
    image.src = src;
}

function observeCardImage(image) {
    if (!('IntersectionObserver' in window)) {
        loadCardImage(image);
        return;
    }
    if (!cardImageObserver) {
        cardImageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                observer.unobserve(entry.target);
                // A queued entry can outlive the card it describes: a search may
                // have replaced the list between the scroll and this callback.
                if (!entry.target.isConnected) return;
                loadCardImage(entry.target);
            });
        }, { rootMargin: '200px 0px' });
    }
    cardImageObserver.observe(image);
}

// Cards that are about to be thrown away must be unobserved, or the observer
// keeps the detached images (and their urls) alive across every search.
function forgetCardImages(root) {
    if (!cardImageObserver || !root) return;
    root.querySelectorAll('img').forEach(image => cardImageObserver.unobserve(image));
}

function copySanitizedChildren(source, target) {
    source.childNodes.forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
            target.appendChild(document.createTextNode(child.nodeValue || ''));
            return;
        }
        if (child.nodeType !== Node.ELEMENT_NODE) return;

        const tag = child.tagName.toUpperCase();
        if (!RICH_TEXT_TAGS.has(tag)) {
            // Unknown wrapper: keep its text, drop the element itself.
            const isBlock = BLOCK_TAGS.has(tag);
            if (isBlock) separateWords(target);
            copySanitizedChildren(child, target);
            if (isBlock) separateWords(target);
            return;
        }

        if (tag === 'A') {
            const href = safeHref(child.getAttribute('href'), '');
            if (!href) {
                // Unusable link: keep the label, drop the anchor.
                copySanitizedChildren(child, target);
                return;
            }
            const link = document.createElement('a');
            link.setAttribute('href', href);
            const targetAttr = child.getAttribute('target');
            if (targetAttr) link.setAttribute('target', targetAttr);
            // An authored rel is only added to, token by token: noopener is always
            // present, so a new tab can never reach back into this page through
            // window.opener. Tested as a whole token, not as a substring: "x-noopenerx"
            // is not noopener.
            const relTokens = (child.getAttribute('rel') || '').toLowerCase().split(/\s+/).filter(Boolean);
            if (!relTokens.includes('noopener')) relTokens.push('noopener');
            if (!relTokens.includes('noreferrer')) relTokens.push('noreferrer');
            link.setAttribute('rel', relTokens.join(' '));
            copySanitizedChildren(child, link);
            target.appendChild(link);
            return;
        }

        const el = document.createElement(tag.toLowerCase());
        copySanitizedChildren(child, el);
        target.appendChild(el);
    });
}

// A formula can hold a "<" or an "&", and a description is parsed as HTML before
// it is typeset, so those characters are escaped inside a formula first: the text
// node then carries exactly what the author wrote.
const HTML_SPECIAL = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

function appendRichText(target, html) {
    if (html == null || html === '') return;
    const safe = String(html).replace(MATH_SOURCE, run => run.replace(/[&<>]/g, ch => HTML_SPECIAL[ch]));
    const parsed = new DOMParser().parseFromString(safe, 'text/html');
    copySanitizedChildren(parsed.body, target);
}

// A title or an abstract in the data may be authored in TeX, the way a post is:
// "at $\sqrt{s}=13.6$ TeV". KaTeX ships a pass that reads the text nodes of a
// finished block of html and draws what is between the dollars, so nothing here
// rewrites the string, keeps a second copy of it, or decides what a formula is -
// the same module the article page has always used. It is fetched on the first
// list that actually contains a dollar, and a card that never gets one keeps its
// text as typed.
const MATH_SOURCE = /\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/;
// Two hosts, the pair the article page already uses: a host that refuses would
// leave a card on raw TeX for the rest of the visit.
// Named for the card, not for the page: the article page declares its own host
// list, and both files are plain scripts sharing one global scope - a second
// `const KATEX_HOSTS` there would stop the whole article script from parsing.
const CARD_KATEX_HOSTS = [
    'https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/',
    'https://unpkg.com/katex@0.16.8/dist/'
];
let katexLoading = null;

// One file from a host, and whether it arrived: a request that neither loads nor
// fails is what a stalled connection looks like, so it gives up after ten seconds
// and the caller tries the other host.
function loadCardKatexFile(url) {
    return new Promise(resolve => {
        const tag = document.createElement('script');
        const timer = setTimeout(() => {
            tag.remove();
            resolve(false);
        }, 10000);
        tag.src = url;
        tag.onload = () => {
            clearTimeout(timer);
            resolve(true);
        };
        tag.onerror = () => {
            clearTimeout(timer);
            tag.remove();
            resolve(false);
        };
        document.head.append(tag);
    });
}

// Both files, and the stylesheet that positions the glyphs: a host that serves the
// script but not the styles is not good enough, because the formula would be drawn
// unpositioned. Three answers have to be yes before that host is used.
function loadCardKatex() {
    const attempt = async base => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `${base}katex.min.css`;
        const styled = await new Promise(resolve => {
            link.onload = () => resolve(true);
            link.onerror = () => resolve(false);
            document.head.append(link);
        });
        if (!styled) {
            link.remove();
            return false;
        }
        if (!await loadCardKatexFile(`${base}katex.min.js`)) return false;
        if (!window.katex || typeof window.katex.renderToString !== 'function') return false;
        await loadCardKatexFile(`${base}contrib/auto-render.min.js`);
        return typeof window.renderMathInElement === 'function';
    };
    return attempt(CARD_KATEX_HOSTS[0]).then(ok => ok || attempt(CARD_KATEX_HOSTS[1]));
}

function typesetMath(root) {
    if (!root || !MATH_SOURCE.test(root.textContent || '')) return;
    const run = () => window.renderMathInElement(root, {
        delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
        ],
        throwOnError: false,
        // Code in a card is quoted source, not a formula.
        ignoredTags: ['script', 'style', 'pre', 'code', 'textarea']
    });
    if (typeof window.renderMathInElement === 'function') {
        run();
        return;
    }
    katexLoading = katexLoading || loadCardKatex();
    katexLoading.then(drawn => {
        if (drawn) run();
    });
}

window.typesetMath = typesetMath;
window.appendRichText = appendRichText;

class CardRenderer {
    constructor(options) {
        this.dataUrl = options.dataUrl;
        this.dataLoader = options.dataLoader || (() => loadStructuredData(this.dataUrl));
        this.listElementId = options.listElementId;
        this.groupByYear = !!options.groupByYear;

        // Custom rendering function (optional, fallback to default)
        this.renderCardFn = options.renderCardFn || this.defaultRenderCard.bind(this);
        
        this.allData = [];
        this.init();
    }

    async init() {
        try {
            this.allData = await this.dataLoader();
            
            // Sort by date if available (latest first). Items with a missing
            // or unparseable date sink to the bottom, after every valid date.
            this.allData.sort((a, b) => {
                const av = a.date ? new Date(a.date).getTime() : NaN;
                const bv = b.date ? new Date(b.date).getTime() : NaN;
                const aBad = Number.isNaN(av);
                const bBad = Number.isNaN(bv);
                if (aBad && bBad) return 0;
                if (aBad) return 1;
                if (bBad) return -1;
                return bv - av;
            });

            this.displayItems(this.allData);
            // Only stamp the title count after the list rendered successfully,
            // so a render failure that falls back to the error message does
            // not leave a count for items that were never shown.
            this.updateTitleCount(this.allData.length);
        } catch (error) {
            console.error(`Error loading data from ${this.dataUrl}:`, error);
            const listEl = document.getElementById(this.listElementId);
            if (listEl) {
                const errorP = document.createElement('p');
                errorP.style.color = 'red';
                errorP.textContent = `Failed to load content: ${error.message}`;
                listEl.replaceChildren(errorP);
            }
        }
    }

    displayItems(data) {
        const listEl = document.getElementById(this.listElementId);
        if (!listEl) return;

        forgetCardImages(listEl);
        listEl.replaceChildren();

        if (this.groupByYear) {
            this.appendYearGroups(listEl, data);
        } else {
            data.forEach(item => {
                // Keep the callback signature (item, term, highlighter) that custom
                // renderers were built against; the built-in list passes no term.
                const card = this.renderCardFn(item, '', this.highlightText.bind(this));
                listEl.appendChild(card);
            });
        }

        // One pass over the finished list, not one per card: a formula in a title
        // or in an abstract is drawn once the text is where the reader sees it.
        typesetMath(listEl);
    }

    // Year a card belongs to, derived from its ISO date. Cards without a
    // parseable date fall through to a single trailing "Undated" group. The
    // year is read in UTC so a date-only value isn't shifted to the previous
    // year for viewers west of UTC.
    itemYear(item) {
        if (!item || !item.date) return null;
        const parsed = new Date(item.date);
        return Number.isNaN(parsed.getTime()) ? null : String(parsed.getUTCFullYear());
    }

    appendYearGroups(listEl, data) {
        const groups = [];
        const byYear = new Map();

        data.forEach(item => {
            const year = this.itemYear(item);
            let bucket = byYear.get(year);
            if (!bucket) {
                bucket = [];
                byYear.set(year, bucket);
                groups.push({ year, items: bucket });
            }
            bucket.push(item);
        });

        groups.forEach(group => {
            const section = document.createElement('section');
            section.className = 'year-group' + (group.year == null ? ' year-group--undated' : '');

            const heading = document.createElement('h2');
            heading.className = 'year-heading';

            const yearLabel = document.createElement('span');
            yearLabel.className = 'year-label';
            yearLabel.textContent = group.year == null ? 'Undated' : group.year;

            const yearCount = document.createElement('span');
            yearCount.className = 'year-count';
            yearCount.textContent = `(${group.items.length})`;

            heading.append(yearLabel, yearCount);

            const entries = document.createElement('div');
            entries.className = 'year-entries';
            group.items.forEach(item => {
                entries.appendChild(this.renderCardFn(item, '', this.highlightText.bind(this)));
            });

            section.append(heading, entries);
            listEl.appendChild(section);
        });
    }

    // Append the total number of listed items to the page title, e.g.
    // "Published Works (5)". The count is a lighter-weight span beside the
    // title, matching the year-count styling in the timeline groups. A
    // previous count is removed first so a re-render never duplicates it.
    updateTitleCount(total) {
        const heading = document.querySelector('.page-top h1');
        if (!heading) return;
        const existing = heading.querySelector('.title-count');
        if (existing) existing.remove();

        const count = document.createElement('span');
        count.className = 'title-count';
        count.textContent = `(${total})`;
        heading.appendChild(count);
    }

    // Kept for custom renderers that pass the highlighter through; with no term
    // it returns the text unchanged.
    highlightText(text, term) {
        if (!term || !text) return text;
        const regex = new RegExp(`(${term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        return String(text).replace(regex, '<span class="highlight">$1</span>');
    }

    /**
     * Default rendering logic for the Unified Content Schema.
     */
    defaultRenderCard(item) {
        const card = document.createElement('div');
        card.className = 'publication'; // Using existing class for styling consistency
        if (item.link) card.style.cursor = 'pointer';

        const content = document.createElement('div');
        content.className = 'content';
        card.appendChild(content);

        if (item.badge) {
            const badgeP = document.createElement('p');
            badgeP.className = 'badge-container';
            const badgeEm = document.createElement('em');
            const badgeB = document.createElement('b');
            badgeB.textContent = item.badge == null ? '' : String(item.badge);
            badgeEm.appendChild(badgeB);
            badgeP.appendChild(badgeEm);
            content.appendChild(badgeP);
        }

        const titleEl = document.createElement('h2');
        titleEl.textContent = item.title == null ? '' : String(item.title);
        content.appendChild(titleEl);

        const meta = metaWithDate(item);

        // Author info (for blogs)
        if (item.author) {
            const authorBox = document.createElement('div');
            authorBox.className = 'author_information';

            if (item.author.image) {
                const avatar = document.createElement('img');
                avatar.className = 'author_image';
                avatar.alt = item.author.name || '';
                avatar.setAttribute('decoding', 'async');
                avatar.src = item.author.image;
                authorBox.appendChild(avatar);
            }

            const nameEm = document.createElement('em');
            nameEm.className = 'author_name';
            nameEm.appendChild(document.createTextNode('By '));
            const nameLink = document.createElement('a');
            nameLink.href = safeHref(item.author.link, '#');
            nameLink.target = '_blank';
            nameLink.rel = 'noopener';
            nameLink.textContent = item.author.name == null ? '' : String(item.author.name);
            nameEm.appendChild(nameLink);
            authorBox.appendChild(nameEm);

            // The date belongs to the byline, not to a line of its own: the card
            // header reads better as one row than as three stacked ones.
            appendMetaItems(authorBox, meta);
            content.appendChild(authorBox);
        } else if (meta.length > 0) {
            const metaRow = document.createElement('div');
            metaRow.className = 'card-meta';
            appendMetaItems(metaRow, meta);
            content.appendChild(metaRow);
        }

        const divider = document.createElement('hr');
        divider.style.margin = '10px 0';
        divider.style.border = 'none';
        divider.style.borderTop = '1px solid var(--border-color)';
        content.appendChild(divider);

        const abstractP = document.createElement('p');
        abstractP.className = 'abstract';
        appendRichText(abstractP, item.description);
        content.appendChild(abstractP);

        if (item.link && item.link.includes('doi.org')) {
            const doiP = document.createElement('p');
            doiP.id = 'doi-link';
            const doiLabel = document.createElement('b');
            doiLabel.textContent = 'DOI:';
            doiP.appendChild(doiLabel);
            doiP.appendChild(document.createTextNode(' '));
            const doiLink = document.createElement('a');
            doiLink.href = safeHref(item.link, '#');
            doiLink.target = '_blank';
            doiLink.rel = 'noopener noreferrer';
            doiLink.textContent = item.link == null ? '' : String(item.link);
            doiP.appendChild(doiLink);
            content.appendChild(doiP);
        }

        // The card image sits below the fold of a list page. When the data carries
        // its dimensions the space is reserved and the url waits in data-src until
        // the card is near the viewport (see observeCardImage). Without dimensions
        // there is nothing to reserve, and a deferred unsized image is exactly what
        // makes the list jump while scrolling, so that record keeps the behaviour
        // it had before this change: lazy hint, url on the element.
        if (item.image) {
            const figure = document.createElement('img');
            figure.className = 'publication-image';
            figure.setAttribute('decoding', 'async');
            if (item.image_width && item.image_height) {
                figure.width = item.image_width;
                figure.height = item.image_height;
                figure.setAttribute('loading', 'lazy');
                figure.dataset.src = item.image;
                card.appendChild(figure);
                observeCardImage(figure);
            } else {
                // No dimensions, so nothing tells us how tall the box will be: the
                // browser's own lazy loading defers the request instead, and the
                // card is never resized after insertion.
                figure.setAttribute('loading', 'lazy');
                figure.src = item.image;
                card.appendChild(figure);
            }
        }

        // A phone has no double click, so one tap opens the card. A publication
        // card points at its DOI, and a DOI is not a page to open by accident,
        // so those keep their own link and leave the card inert.
        const openOnTap = item.link && !item.link.includes('doi.org');
        if (openOnTap) {
            const destination = safeHref(item.link, '');
            if (destination) {
                card.addEventListener('click', (event) => {
                    if (event.target.closest('a')) return;
                    // A plain click leaves a collapsed caret inside the card,
                    // so only a non-empty selection counts as selecting text.
                    const selection = window.getSelection();
                    if (selection && !selection.isCollapsed && card.contains(selection.anchorNode)) return;
                    window.location.href = destination;
                });
            }
        }

        return card;
    }
}

window.CardRenderer = CardRenderer;

/**
 * Scroll to top functionality
 */
document.addEventListener('DOMContentLoaded', () => {
    const scrollBtn = document.createElement('button');
    scrollBtn.id = 'scroll-to-top';
    scrollBtn.innerHTML = `
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
    `;
    document.body.appendChild(scrollBtn);

    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            scrollBtn.classList.add('visible');
        } else {
            scrollBtn.classList.remove('visible');
        }
    });

    scrollBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
});
