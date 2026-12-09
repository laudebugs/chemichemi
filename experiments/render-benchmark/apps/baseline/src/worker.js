import pages from './pages.js';

export default {
  fetch(request) {
    const appName = new URL(request.url).pathname.slice(1);
    const page = pages[appName];
    if (page === undefined) return new Response('unknown page', { status: 404 });
    return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  },
};
