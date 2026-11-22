// Who may crawl the site. Search engines (Google, Bing, DuckDuckGo, Yandex, Apple's Applebot) and
// link-preview fetchers (WhatsApp, Telegram, Facebook/X shares) stay welcome; AI-training and
// data-harvesting crawlers are told to stay out in robots.txt and refused outright by the middleware.
// Edge-safe: no Node imports (the middleware runs this).

/** robots.txt user-agent tokens that get `Disallow: /`. */
export const BLOCKED_CRAWLERS = [
  // AI training / AI answer engines
  'GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'Claude-Web', 'anthropic-ai',
  'CCBot', 'PerplexityBot', 'Perplexity-User', 'Bytespider', 'Amazonbot', 'meta-externalagent', 'Meta-ExternalFetcher',
  'FacebookBot', 'Diffbot', 'cohere-ai', 'cohere-training-data-crawler', 'YouBot', 'AI2Bot', 'Ai2Bot-Dolma', 'Timpibot',
  'ImagesiftBot', 'omgili', 'omgilibot', 'webzio-extended', 'PanguBot', 'Kangaroo Bot', 'img2dataset', 'DuckAssistBot',
  'MistralAI-User', 'GoogleOther', 'Google-CloudVertexBot',
  // Opt-out tokens: AI training only, they do not affect Google/Apple search
  'Google-Extended', 'Applebot-Extended',
  // SEO / data-harvesting crawlers
  'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'DataForSeoBot', 'PetalBot', 'SeekportBot', 'magpie-crawler',
  'Sidetrade indexer bot', 'Scrapy',
];

// The middleware's refusal list: the named crawlers above (matched as substrings, case-insensitive)
// plus scraping libraries and headless browsers. Not here on purpose: okhttp (the Android app),
// CFNetwork/Darwin (the iOS app), facebookexternalhit/Twitterbot/WhatsApp/TelegramBot (share previews).
const UA_PATTERNS = [
  ...BLOCKED_CRAWLERS.filter((b) => !/-Extended$/.test(b)),
  'python-requests', 'python-urllib', 'python-httpx', 'aiohttp', 'Go-http-client', 'libwww-perl', 'Java/', 'Apache-HttpClient',
  'node-fetch', 'axios/', 'undici', 'curl/', 'Wget', 'HeadlessChrome', 'PhantomJS', 'colly', 'httrack', 'Zeno', 'heritrix',
].map((s) => s.toLowerCase());

/** True for a user agent we refuse to serve (empty UA included). */
export function isBlockedUserAgent(ua: string | null): boolean {
  if (!ua || !ua.trim()) return true;
  const u = ua.toLowerCase();
  return UA_PATTERNS.some((p) => u.includes(p));
}
