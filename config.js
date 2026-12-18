// Where the GamingHero backend lives.
// ''  = the same website (Vercel functions in /api, or server/server.js when you run it yourself).
// Later, if you move the backend to a VPS for Applink, put its HTTPS address here,
// e.g. 'https://gaminghero.duckdns.org', and add your Vercel address to CORS_ORIGINS on that server.
const GH_SERVER = '';

window.CH_API_LIST = [GH_SERVER];
window.CH_API = window.CH_API_LIST[0];
