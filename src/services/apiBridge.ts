const STATIC_FRONTEND_HOSTS = new Set(['jitdermtae.com', 'www.jitdermtae.com']);
const BACKEND_API_ORIGIN = 'https://jitdermtae.ai.studio';

let bridgeInstalled = false;

/**
 * When the frontend is hosted on a static site host (such as Cloudflare Pages at jitdermtae.com)
 * where Express /api/* routes are not mounted on the same origin, transparently route relative
 * /api/* calls to the live full-stack backend (jitdermtae.ai.studio) with strict CORS allowlisting.
 */
export function installStaticHostApiBridge(): void {
  if (bridgeInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return;
  }

  const hostname = window.location.hostname.toLowerCase();
  if (!STATIC_FRONTEND_HOSTS.has(hostname)) {
    return;
  }

  bridgeInstalled = true;
  const nativeFetch = window.fetch.bind(window);

  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return nativeFetch(`${BACKEND_API_ORIGIN}${input}`, init);
    }

    if (
      input instanceof URL &&
      input.origin === window.location.origin &&
      input.pathname.startsWith('/api/')
    ) {
      return nativeFetch(`${BACKEND_API_ORIGIN}${input.pathname}${input.search}`, init);
    }

    if (input instanceof Request) {
      const reqUrl = new URL(input.url, window.location.origin);
      if (reqUrl.origin === window.location.origin && reqUrl.pathname.startsWith('/api/')) {
        const rewritten = new Request(
          `${BACKEND_API_ORIGIN}${reqUrl.pathname}${reqUrl.search}`,
          input,
        );
        return nativeFetch(rewritten, init);
      }
    }

    return nativeFetch(input, init);
  };
}
