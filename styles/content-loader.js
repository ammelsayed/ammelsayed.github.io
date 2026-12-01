/**
 * Unified Content Loader
 * Renders CardRenderer cards for Blog, Projects, Events, and Publications.
 */
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname.toLowerCase();
    let config = null;

    if (path.includes('/blog')) {
        config = {
            dataLoader: () => loadBlogPosts(),
            listElementId: 'content-list',
            groupByYear: true
        };
    } else if (path.includes('/projects')) {
        config = {
            dataUrl: '/data/projects.json',
            listElementId: 'content-list',
            groupByYear: true
        };
    } else if (path.includes('/events')) {
        config = {
            dataUrl: '/data/events.json',
            listElementId: 'content-list',
            groupByYear: true
        };
    } else if (path.includes('/publications')) {
        config = {
            dataUrl: '/data/publications.json',
            listElementId: 'content-list',
            groupByYear: true
        };
    }

    if (config) {
        new CardRenderer(config);
    }
});
