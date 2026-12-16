'use strict';
(() => {
  try {
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return;
    let inFrame = false;
    try { inFrame = window.self !== window.top; } catch (_) { inFrame = true; }
    const ua = navigator.userAgent || '';
    const isBot =
      navigator.webdriver === true ||
      /HeadlessChrome|PhantomJS|SlimerJS|CasperJS|Puppeteer|Playwright|Selenium|Scrapy|python-requests|curl\/|wget\/|HTTrack|MJ12bot|AhrefsBot|SemrushBot|GPTBot|CCBot|ClaudeBot|Bytespider|PetalBot/i.test(ua) ||
      Boolean(window._phantom || window.callPhantom || window.__nightmare || window.__selenium_unwrapped || document.__webdriver_evaluate);
    if (inFrame || isBot) {
      const msg = inFrame
        ? '403 :: External iframe embedding is disabled.'
        : '403 :: Automated scraping and crawler access disabled.';
      document.documentElement.innerHTML =
        '<head><meta name="robots" content="noindex,nofollow,noarchive"><title>403</title></head>' +
        '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#030711;color:#94a3b8;font-family:monospace">' +
        '<div>' + msg + '</div></body>';
      window.stop();
    }
  } catch (_) {}
})();