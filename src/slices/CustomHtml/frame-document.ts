/**
 * Builds the page that runs inside the Custom HTML slice's sandboxed iframe (its `srcdoc`).
 *
 * The editor's code runs in a sandbox without `allow-same-origin`, so the browser gives it a
 * blank origin of its own: it can't read the site's cookies, storage or Prismic preview session,
 * or reach into the page around it. A small script added first:
 * - reports the content's height to the page, so "Fit the content" frames grow and shrink with it;
 * - swaps in in-memory localStorage/sessionStorage, because in a sandbox the real ones throw an
 *   error and would stop tools that use them (saved settings then last until the page reloads).
 */

/** Allowed inside the frame. Never add `allow-same-origin`: together with scripts it removes the sandbox. */
export const FRAME_SANDBOX = [
  'allow-scripts',
  'allow-forms',
  'allow-modals',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-downloads',
  'allow-top-navigation-by-user-activation',
].join(' ');

export const FRAME_ALLOW = 'autoplay; fullscreen; clipboard-write';

/** Message the frame sends with its height, and the one the page sends to ask for it again. */
export const HEIGHT_KEY = 'lgcEmbedHeight';
export const PING_KEY = 'lgcEmbedPing';

const SITE_FONTS =
  'https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700;800;900&family=Inter+Tight:wght@400;500;600;700&display=swap';

const HELPER_SCRIPT = `(function(){
function mem(){var d={};return{getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[String(k)]=String(v)},removeItem:function(k){delete d[String(k)]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}
['localStorage','sessionStorage'].forEach(function(n){try{window[n].length}catch(e){try{Object.defineProperty(window,n,{value:mem(),configurable:true})}catch(_){}}});
var last=-1,q=0;
function measure(){var b=document.body;if(!b)return 0;var s=getComputedStyle(b);return Math.ceil(Math.max(b.scrollHeight,b.getBoundingClientRect().height)+(parseFloat(s.marginTop)||0)+(parseFloat(s.marginBottom)||0))}
function send(){var h=measure();if(Math.abs(h-last)<1)return;last=h;var m={};m['${HEIGHT_KEY}']=h;parent.postMessage(m,'*')}
function soon(){if(q)return;q=requestAnimationFrame(function(){q=0;send()})}
window.addEventListener('message',function(e){if(e.source===parent&&e.data&&e.data['${PING_KEY}']){last=-1;soon()}});
function watch(){if(window.ResizeObserver){var r=new ResizeObserver(soon);r.observe(document.body);r.observe(document.documentElement)}if(window.MutationObserver){new MutationObserver(soon).observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true})}soon()}
if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch);
window.addEventListener('load',soon);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(soon);
})();`;

const safeColor = (c: unknown) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : 'transparent');

export function buildFrameDocument(code: string, opts: { siteFonts: boolean; background?: string | null }): string {
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light">',
    // Links in the tool open like normal links on the page (add target="_blank" for a new tab)
    '<base target="_top">',
    opts.siteFonts ? `<link rel="stylesheet" href="${SITE_FONTS}">` : '',
    `<style>html,body{margin:0;padding:0;background:${safeColor(opts.background)}}body{font-family:'Inter Tight',system-ui,-apple-system,'Segoe UI',sans-serif;color:#1c1917;line-height:1.5}img,svg,video,canvas{max-width:100%}</style>`,
    `<script>${HELPER_SCRIPT}</script>`,
  ].join('');

  // A whole page pasted in (<html>, <head>): add our part at the top of its <head>
  const headTag = /<head(\s[^>]*)?>/i;
  const htmlTag = /<html(\s[^>]*)?>/i;
  const doctype = /^\s*<!doctype/i.test(code) ? '' : '<!doctype html>';
  if (headTag.test(code)) return doctype + code.replace(headTag, (m) => m + head);
  if (htmlTag.test(code)) return doctype + code.replace(htmlTag, (m) => `${m}<head>${head}</head>`);
  // Just a snippet (the usual case)
  return `<!doctype html><html lang="en"><head>${head}</head><body>${code}</body></html>`;
}
