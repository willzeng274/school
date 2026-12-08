/* Course files under /f/ are private: they load only with a valid study key (cookie "sk", set by the site from your saved key).
   STUDY_KEYS = comma-separated SHA-256 hex hashes of allowed keys (same hashing as the AI gateway's keys.json). */
export const config = { matcher: '/f/:path*' };
export default async function middleware(req) {
  const m = /(?:^|;\s*)sk=([^;]+)/.exec(req.headers.get('cookie') || '');
  const key = m ? decodeURIComponent(m[1]) : '';
  const allowed = (process.env.STUDY_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (key && allowed.length) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    const hex = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (allowed.includes(hex)) return new Response(null, { headers: { 'x-middleware-next': '1' } });
  }
  return new Response('Sign in to the study site (Ask → paste your key) to open course files.', { status: 401, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } });
}
