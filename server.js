// Custom Next.js server with extended timeout for video generation
// Node.js default server.requestTimeout is 5 minutes (300,000ms)
// We extend it to 10 minutes for long-running fal.ai video generation

const { createServer } = require('http');
const next = require('next');

/**
 * Configure outbound proxy for Node fetch/http(s) in local/server runtime.
 * Priority:
 * 1) AI_PROXY_URL (project-specific)
 * 2) Existing HTTPS_PROXY / HTTP_PROXY
 */
function configureProxyEnv() {
  const proxyUrl = process.env.AI_PROXY_URL || process.env.HTTPS_PROXY || process.env.HTTP_PROXY;

  if (!proxyUrl) {
    return;
  }

  process.env.NODE_USE_ENV_PROXY = '1';

  // If only AI_PROXY_URL is set, map it to standard proxy vars used by Node runtime.
  if (!process.env.HTTPS_PROXY) {
    process.env.HTTPS_PROXY = proxyUrl;
  }
  if (!process.env.HTTP_PROXY) {
    process.env.HTTP_PROXY = proxyUrl;
  }

  console.log('> Proxy enabled for outbound AI/provider requests');
  console.log(`> HTTPS_PROXY=${process.env.HTTPS_PROXY}`);
  console.log(`> HTTP_PROXY=${process.env.HTTP_PROXY}`);
}

configureProxyEnv();

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = process.env.PORT || 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    await handle(req, res);
  });

  // Increase timeout to 10 minutes for long-running video generation
  server.requestTimeout = 600000; // 10 minutes
  server.headersTimeout = 610000; // Slightly longer than requestTimeout

  server.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> Server timeout set to ${server.requestTimeout / 1000 / 60} minutes`);
  });
});
