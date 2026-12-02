/*!
 * laravel-spa-engine: zero-config, framework-agnostic SPA navigation.
 * Loaded as the first script in <head> so it can observe every page script from the start.
 */
(function () {
    'use strict';
    if (window.__laravelSpa) return;
    window.__laravelSpa = true;

    /* =========================================================================
     * 0. Config (all optional) + native references the engine itself must use
     * ========================================================================= */

    const selfScript = document.currentScript;
    let user = {};
    try { user = JSON.parse((selfScript && selfScript.dataset.spa) || '{}'); } catch (_) {}
    const cfg = Object.assign({
        progress: true, prefetch: true, transition: true,
        cleanup: true, programmatic: true, selfHeal: true,
        prefetchDelay: 65, cacheTtl: 30000, ignore: [],
    }, user);

    // Captured before patching: engine internals must never be tracked as "page code".
    const nativeAdd = EventTarget.prototype.addEventListener;
    const nativeRemove = EventTarget.prototype.removeEventListener;
    const nST = window.setTimeout.bind(window);
    const nSI = window.setInterval.bind(window);
    const nRAF = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : null;
    const on = (t, type, fn, o) => nativeAdd.call(t, type, fn, o);
    const later = (fn, ms) => nST(fn, ms || 0);

    const BUILTIN_IGNORE = ['/livewire', '/telescope', '/horizon', '/pulse', '/nova', '/log-viewer',
        '/_ignition', '/_debugbar', '/clockwork', '/_spa'];
    // Obvious non-pages are left to the browser: no opt-out attribute needed.
    const NON_PAGE = /\.(pdf|zip|rar|7z|gz|tgz|tar|docx?|xlsx?|pptx?|csv|txt|json|xml|png|jpe?g|gif|svg|webp|avif|ico|mp[34]|m4a|mov|avi|webm|wav|ogg|apk|exe|dmg)$/i;
    const NO_PREFETCH = /(logout|signout|sign-out|delete|destroy|remove|download|export|print|pdf)/i;
    // Body-level overlays that belong to the page being left (kept: toast containers, singletons...).
    const TRANSIENT = '.modal-backdrop,.offcanvas-backdrop,[class*="backdrop"],[class*="overlay"],.tooltip,.popover,' +
        '[data-tippy-root],.dropdown-menu,.select2-container--open,[data-spa-transient]';

    /* =========================================================================
     * 1. Zones: automatic cleanup of what page scripts leave behind
     *    A "zone" belongs to one <script> element. When that element leaves the DOM
     *    (page changed), its window/document listeners, timers, rAF loops and jQuery
     *    bindings are released. Layout scripts that stay put are never touched.
     * ========================================================================= */

    const zoneOfEl = new WeakMap();
    const wrapReg = new WeakMap();          // target -> Map("zoneId|type|capture" -> WeakMap(handler -> wrapper))
    let zoneSeq = 0, active = null, noTrack = 0, suspended = 0, hookedJQ = null;

    function newZone(late, persist) {
        return { id: ++zoneSeq, ac: new AbortController(), timers: new Set(), rafs: new Set(),
            fns: [], jq: [], late: !!late, persist: !!persist, dead: false };
    }
    function zoneFor(el) {
        if (!el || el === selfScript) return null;
        let z = zoneOfEl.get(el);
        if (!z) { z = newZone(false, el.hasAttribute && el.hasAttribute('data-spa-persist')); zoneOfEl.set(el, z); }
        return z;
    }
    function curZone() {
        if (!cfg.cleanup || suspended) return null;
        const z = active || zoneFor(document.currentScript);
        return z && !z.persist ? z : null;
    }
    function inZone(z, fn) {
        const prev = active; active = z;
        try { return fn(); } finally { active = prev; }
    }
    const capOf = o => (o && typeof o === 'object') ? !!o.capture : !!o;
    const isGlobalTarget = t => t === window || t === document || t === document.documentElement || (document.body && t === document.body);

    function wrapperFor(t, type, opts, h, z) {
        let m = wrapReg.get(t);
        if (!m) { m = new Map(); wrapReg.set(t, m); }
        const k = z.id + '|' + type + '|' + capOf(opts);
        let wm = m.get(k);
        if (!wm) { wm = new WeakMap(); m.set(k, wm); }
        let w = wm.get(h);
        if (!w) {
            w = function (e) { return inZone(z, () => typeof h === 'function' ? h.call(this, e) : h.handleEvent(e)); };
            wm.set(h, w);
        }
        return w;
    }

    EventTarget.prototype.addEventListener = function (type, h, opts) {
        const z = noTrack ? null : curZone();
        if (!z || z.dead || h == null || (typeof h !== 'function' && typeof h.handleEvent !== 'function')) {
            return nativeAdd.call(this, type, h, opts);
        }
        // A late (post-navigation) script waiting for events that already happened: run it now.
        if (z.late && ((type === 'DOMContentLoaded' && (this === document || this === window) && document.readyState !== 'loading') ||
                       (type === 'load' && this === window && document.readyState === 'complete'))) {
            const self = this;
            later(() => inZone(z, () => typeof h === 'function' ? h.call(self, new Event(type)) : h.handleEvent(new Event(type))), 0);
            return;
        }
        const w = wrapperFor(this, type, opts, h, z);
        let o = opts;
        if (isGlobalTarget(this)) {
            if (opts && typeof opts === 'object') o = opts.signal ? opts : Object.assign({}, opts, { signal: z.ac.signal });
            else o = { capture: !!opts, signal: z.ac.signal };
        }
        return nativeAdd.call(this, type, w, o);
    };

    EventTarget.prototype.removeEventListener = function (type, h, opts) {
        const m = wrapReg.get(this);
        if (m && h) {
            const suffix = '|' + type + '|' + capOf(opts);
            for (const [k, wm] of m) if (k.endsWith(suffix)) { const w = wm.get(h); if (w) nativeRemove.call(this, type, w, opts); }
        }
        return nativeRemove.call(this, type, h, opts);
    };

    window.setTimeout = function (fn, ms, ...args) {
        const z = curZone();
        if (!z || typeof fn !== 'function') return nST(fn, ms, ...args);
        if (z.dead) return 0;
        let id;
        id = nST(function () { z.timers.delete(id); inZone(z, () => fn.apply(this, args)); }, ms);
        z.timers.add(id);
        return id;
    };
    window.setInterval = function (fn, ms, ...args) {
        const z = curZone();
        if (!z || typeof fn !== 'function') return nSI(fn, ms, ...args);
        if (z.dead) return 0;
        const id = nSI(function () { inZone(z, () => fn.apply(this, args)); }, ms);
        z.timers.add(id);
        return id;
    };
    if (nRAF) window.requestAnimationFrame = function (fn) {
        const z = curZone();
        if (!z || typeof fn !== 'function') return nRAF(fn);
        if (z.dead) return 0;
        let id;
        id = nRAF(function (t) { z.rafs.delete(id); inZone(z, () => fn.call(this, t)); });
        z.rafs.add(id);
        return id;
    };

    // jQuery multiplexes many handlers over one native listener, so removing that listener would
    // desync it. Track jQuery bindings at the jQuery level and .off() them instead.
    function hookJQuery(jq) {
        if (!jq || !jq.event || jq.event.__spa || typeof jq.event.add !== 'function') return;
        jq.event.__spa = true;
        hookedJQ = jq;
        const add = jq.event.add;
        jq.event.add = function (elem, types, handler, data, selector) {
            const z = curZone();
            if (!z || z.dead) return add.apply(this, arguments);
            let r;
            noTrack++;
            try { r = add.apply(this, arguments); } finally { noTrack--; }
            if (typeof types === 'string' && handler) z.jq.push([elem, types, handler, selector]);
            return r;
        };
    }
    (function watchJQuery() {
        let _jq = window.jQuery;
        if (_jq) hookJQuery(_jq);
        try {
            Object.defineProperty(window, 'jQuery', {
                configurable: true, enumerable: true,
                get() { return _jq; },
                set(v) { _jq = v; hookJQuery(v); },
            });
        } catch (_) {}
    })();

    function dispose(z) {
        if (z.dead) return;
        z.dead = true;
        try { z.ac.abort(); } catch (_) {}
        z.timers.forEach(id => { clearTimeout(id); clearInterval(id); });
        z.rafs.forEach(id => cancelAnimationFrame(id));
        z.fns.forEach(f => { try { f(); } catch (e) { console.error(e); } });
        if (hookedJQ) z.jq.forEach(([el, t, h, s]) => {
            try { if (el === window || el === document || el.isConnected) hookedJQ.event.remove(el, t, h, s); } catch (_) {}
        });
    }
    function disposeIn(node) {
        if (!cfg.cleanup || !node) return;
        const list = node.nodeName === 'SCRIPT' ? [node] : (node.querySelectorAll ? [...node.querySelectorAll('script')] : []);
        list.forEach(s => { const z = zoneOfEl.get(s); if (z && !z.persist) dispose(z); });
    }

    /* =========================================================================
     * 2. Shared state + helpers
     * ========================================================================= */

    const cache = new Map();
    const owned = new WeakSet();            // body children that came from server HTML
    const hardPaths = new Set();            // paths that proved SPA-incompatible: always full load
    try { JSON.parse(sessionStorage.getItem('spa:hard') || '[]').forEach(p => hardPaths.add(p)); } catch (_) {}
    let seq = 0, hardLock = false, passNext = false;
    let currentKey = keyOf(location.href);
    let injectedHead = [];
    let baseAssets = new Set();
    let bodyServerAttrs = null;

    history.scrollRestoration = 'manual';
    history.replaceState(Object.assign({}, history.state, { spa: true }), '');

    function keyOf(url) { const u = new URL(url, location.href); u.hash = ''; return u.href; }
    function abs(u) { return new URL(u, location.href).href; }
    function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail, bubbles: true })); }
    function markHard(p) {
        hardPaths.add(p);
        try { sessionStorage.setItem('spa:hard', JSON.stringify([...hardPaths])); } catch (_) {}
    }
    function ignored(u) {
        return hardPaths.has(u.pathname) || NON_PAGE.test(u.pathname) ||
            BUILTIN_IGNORE.concat(cfg.ignore || []).some(p => u.pathname === p || u.pathname.startsWith(p.replace(/\/?$/, '/')));
    }
    function yielding() { return !!(window.Livewire || window.Turbo || document.querySelector('#app[data-page]')); }
    function hard(url) {            // a real page load, never re-intercepted by us
        hardLock = true; later(() => { hardLock = false; }, 1500);
        location.href = url;
    }
    function pass() { passNext = true; later(() => { passNext = false; }, 0); }

    /* progress bar (on <html>, outside <body>, so morphing never touches it) */
    const progress = {
        el() {
            let bar = document.getElementById('spa-progress');
            if (!bar) {
                const st = document.createElement('style');
                st.textContent = '#spa-progress{position:fixed;top:0;left:0;height:3px;width:0;opacity:0;background:#3b82f6;' +
                    'z-index:2147483647;pointer-events:none;transition:width .3s ease,opacity .25s ease}' +
                    'html.spa-loading{cursor:progress}::view-transition-group(root){animation-duration:.14s}';
                document.documentElement.appendChild(st);
                bar = document.createElement('div');
                bar.id = 'spa-progress';
                document.documentElement.appendChild(bar);
            }
            return bar;
        },
        start() {
            if (!cfg.progress) return;
            const b = this.el();
            b.style.transition = 'none'; b.style.width = '0%'; b.style.opacity = '1';
            void b.offsetWidth; b.style.transition = '';
            (nRAF || later)(() => { b.style.width = '75%'; });
        },
        end() {
            if (!cfg.progress) return;
            const b = this.el();
            b.style.width = '100%';
            later(() => { b.style.opacity = '0'; }, 200);
        },
    };

    /* =========================================================================
     * 3. Network
     * ========================================================================= */

    async function saveFile(res) {
        const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(res.headers.get('Content-Disposition') || '');
        const blob = await res.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = m ? decodeURIComponent(m[1]) : '';
        document.body.appendChild(a); pass(); a.click(); a.remove();
        later(() => URL.revokeObjectURL(a.href), 10000);
    }

    async function request(url, { method = 'GET', body = null, prefetch = false } = {}) {
        const headers = { 'X-Requested-With': 'XMLHttpRequest', 'X-SPA': '1', 'Accept': 'text/html, application/xhtml+xml' };
        const token = document.querySelector('meta[name="csrf-token"]')?.content;
        if (token && method !== 'GET') headers['X-CSRF-TOKEN'] = token;

        const res = await fetch(url, { method, body, headers, credentials: 'same-origin' });
        const type = res.headers.get('Content-Type') || '';
        const disp = res.headers.get('Content-Disposition') || '';

        if (prefetch && (!type.includes('text/html') || /attachment/i.test(disp))) {
            if (res.body) res.body.cancel();
            return { skip: true };
        }
        if (/attachment/i.test(disp)) { await saveFile(res); return { handled: true }; }
        if (type.includes('json')) {
            const data = await res.json().catch(() => null);
            emit('spa:json', { data, status: res.status, url: res.url });
            if (data && typeof data.redirect === 'string') visit(data.redirect);
            return { handled: true };
        }
        if (!type.includes('text/html')) {
            if (method === 'GET') { hard(res.url || url); return { handled: true, hard: true }; }
            throw new Error('Unsupported response type: ' + type);
        }
        return { html: await res.text(), url: res.url || url, redirected: res.redirected };
    }

    function getPage(url, prefetch = false) {
        const k = keyOf(url), hit = cache.get(k);
        if (hit && Date.now() - hit.t < cfg.cacheTtl) return hit.p;
        const p = request(url, { prefetch })
            .then(r => { if (r.handled || r.skip) cache.delete(k); return r; })
            .catch(e => { cache.delete(k); throw e; });
        cache.set(k, { t: Date.now(), p });
        return p;
    }

    /* =========================================================================
     * 4. Morphing
     * ========================================================================= */

    function collect(node, fresh) {
        if (node.nodeName === 'SCRIPT') fresh.push(node);
        else if (node.querySelectorAll) node.querySelectorAll('script').forEach(s => fresh.push(s));
    }
    function syncAttrs(o, n) {
        for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
        for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
    }
    const attrsOf = el => { const r = {}; for (const a of el.attributes) r[a.name] = a.value; return r; };
    const tokens = s => new Set((s || '').split(/\s+/).filter(Boolean));

    // Three-way merge for <body>: apply what the SERVER changed between pages, keep what JS changed
    // (sidebar-collapse, dark mode, ...).
    function syncBody(o, n) {
        const prev = bodyServerAttrs || attrsOf(o), next = attrsOf(n);
        const names = new Set([...Object.keys(prev), ...Object.keys(next)]);
        for (const name of names) {
            const p = prev[name], q = next[name];
            if (name === 'class') {
                const L = tokens(o.getAttribute('class')), P = tokens(p), Q = tokens(q);
                P.forEach(t => { if (!Q.has(t)) L.delete(t); });
                Q.forEach(t => L.add(t));
                const v = [...L].join(' ');
                if (v) o.setAttribute('class', v); else o.removeAttribute('class');
            } else if (q !== p) {
                if (q === undefined) o.removeAttribute(name); else o.setAttribute(name, q);
            }
        }
        bodyServerAttrs = next;
    }

    function syncProps(o, n) {
        const t = o.nodeName;
        if (t === 'INPUT') {
            if (o.type === 'checkbox' || o.type === 'radio') o.checked = n.checked;
            else if (o.type !== 'file' && o.value !== n.value) o.value = n.value;
        } else if (t === 'TEXTAREA') { if (o.value !== n.value) o.value = n.value; }
        else if (t === 'SELECT') o.selectedIndex = n.selectedIndex;
    }
    function syncFormTree(o, n) {
        const q = 'input,textarea,select';
        const a = o.matches && o.matches(q) ? [o] : [...(o.querySelectorAll ? o.querySelectorAll(q) : [])];
        const b = n.matches && n.matches(q) ? [n] : [...(n.querySelectorAll ? n.querySelectorAll(q) : [])];
        if (a.length === b.length) a.forEach((el, i) => { if (el.nodeName === b[i].nodeName) syncProps(el, b[i]); });
    }

    function morphNode(o, n, fresh) {
        if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { collect(n, fresh); return n; }
        if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return o; }
        if (o.hasAttribute('data-spa-permanent') && o.id && o.id === n.id) return o;
        const isBody = o === document.body;
        if (!isBody && o.isEqualNode(n)) { syncFormTree(o, n); return o; }
        if (o.nodeName === 'SCRIPT') { fresh.push(n); return n; }
        if (!isBody && (o.hasAttribute('x-data') || o.nodeName.includes('-'))) { collect(n, fresh); return n; }
        if (isBody) syncBody(o, n); else syncAttrs(o, n);
        syncProps(o, n);
        if (o.nodeName !== 'TEXTAREA') morphChildren(o, n, fresh);
        return o;
    }

    function morphChildren(op, np, fresh) {
        const isBody = op === document.body;
        const oldKids = [...op.childNodes], newKids = [...np.childNodes];
        const oldById = new Map(), newIds = new Set();
        oldKids.forEach(k => { if (k.id) oldById.set(k.id, k); });
        newKids.forEach(k => { if (k.id) newIds.add(k.id); });

        const used = new Set(), out = [];
        let cursor = 0;
        for (const nk of newKids) {
            let m = null;
            const byId = nk.id && oldById.get(nk.id);
            if (byId && !used.has(byId)) m = byId;
            else {
                for (let i = cursor; i < oldKids.length; i++) {
                    const ok = oldKids[i];
                    if (used.has(ok) || (ok.id && newIds.has(ok.id))) continue;
                    if (ok.nodeType === 1 && ok.hasAttribute('data-spa-permanent')) continue;
                    if (isBody && ok.nodeType === 1 && !owned.has(ok)) continue;   // JS-added: never repurpose
                    if (ok.nodeName === nk.nodeName) { m = ok; cursor = i + 1; break; }
                }
            }
            if (m) { used.add(m); out.push(morphNode(m, nk, fresh)); }
            else { collect(nk, fresh); out.push(nk); }
        }

        let ref = op.firstChild;
        for (const node of out) {
            if (node === ref) ref = ref.nextSibling;
            else op.insertBefore(node, ref);
        }
        const keep = new Set(out);
        [...op.childNodes].forEach(c => {
            if (keep.has(c)) return;
            if (c.nodeType === 1) {
                if (c.hasAttribute('data-spa-permanent')) return;
                // Nodes libraries appended to <body> (toast containers, singletons) survive navigation.
                if (isBody && !owned.has(c) && !c.matches(TRANSIENT)) return;
            }
            disposeIn(c);
            op.removeChild(c);
        });
        if (isBody) out.forEach(c => { if (c.nodeType === 1) owned.add(c); });
    }

    /* =========================================================================
     * 5. Head, scripts
     * ========================================================================= */

    function layoutChanged(doc) {
        if (doc.querySelector('meta[name="spa-visit-control"][content="reload"]')) return true;
        if (!doc.body) return true;
        const next = new Set([...doc.head.querySelectorAll('link[rel~="stylesheet"][href], script[src]')]
            .map(e => abs(e.getAttribute('href') || e.getAttribute('src'))));
        for (const a of baseAssets) if (!next.has(a)) return true;
        return false;
    }

    async function syncHead(doc, pageUrl) {
        injectedHead.forEach(el => { disposeIn(el); el.remove(); });
        injectedHead = [];
        const head = document.head, pending = [];
        const seenHref = new Set([...head.querySelectorAll('link[rel~="stylesheet"]')].map(l => l.href));
        const seenSrc = new Set([...head.querySelectorAll('script[src]')].map(s => s.src));
        const seenCss = new Set([...head.querySelectorAll('style')].map(s => s.textContent.trim()));

        doc.head.querySelectorAll('link[rel~="stylesheet"], style, script[src]').forEach(node => {
            const t = node.tagName;
            if (t === 'LINK') {
                const href = new URL(node.getAttribute('href') || '', pageUrl).href;
                if (seenHref.has(href)) return;
                seenHref.add(href);
                const c = node.cloneNode(true);
                pending.push(new Promise(r => { c.onload = c.onerror = r; later(r, 3000); }));
                head.appendChild(c); injectedHead.push(c);
            } else if (t === 'STYLE') {
                const text = node.textContent.trim();
                if (!text || seenCss.has(text)) return;
                seenCss.add(text);
                const c = node.cloneNode(true);
                head.appendChild(c); injectedHead.push(c);
            } else {
                const src = new URL(node.getAttribute('src'), pageUrl).href;
                if (seenSrc.has(src)) return;
                seenSrc.add(src);
                const c = document.createElement('script');
                [...node.attributes].forEach(a => c.setAttribute(a.name, a.value));
                zoneOfEl.set(c, newZone(true, c.hasAttribute('data-spa-persist')));
                pending.push(new Promise(r => { c.onload = c.onerror = r; }));
                head.appendChild(c); injectedHead.push(c);
            }
        });
        await Promise.all(pending);

        const tok = doc.querySelector('meta[name="csrf-token"]'), cur = document.querySelector('meta[name="csrf-token"]');
        if (tok && cur) cur.setAttribute('content', tok.getAttribute('content'));
    }

    async function runFresh(fresh) {
        const set = new Set(fresh);
        for (const old of fresh) {
            if (!old.isConnected) continue;
            const s = document.createElement('script');
            [...old.attributes].forEach(a => s.setAttribute(a.name, a.value));
            zoneOfEl.set(s, newZone(true, old.hasAttribute('data-spa-persist')));

            if (old.getAttribute('src')) {
                const dup = [...document.querySelectorAll('script[src]')].some(x => x !== old && !set.has(x) && x.src === abs(old.getAttribute('src')));
                if (dup) { old.remove(); continue; }
                await new Promise(r => { s.onload = s.onerror = r; inZone(null, () => old.replaceWith(s)); });
            } else {
                const classic = !old.type || /javascript/i.test(old.type);
                let code = old.textContent;
                if (!window.navigation) code = rewriteCode(code);
                // block-wrap so top-level const/let can be re-declared when a page is visited again
                s.textContent = classic ? '{\n' + code + '\n}' : code;
                inZone(null, () => old.replaceWith(s));
            }
        }
    }

    /* =========================================================================
     * 6. Render
     * ========================================================================= */

    function degrade(result, method, why) {
        if (why) console.warn('[spa] ' + why);
        if (method === 'GET' && !result.redirected) hard(result.url);
        else { document.open(); document.write(result.html); document.close(); }   // keeps flash data / POST result
    }

    async function render(result, { push, replace, scroll, method }) {
        const doc = new DOMParser().parseFromString(result.html, 'text/html');
        if (layoutChanged(doc)) return degrade(result, method);
        if (/document\.write\s*\(/.test(result.html.replace(/<script[^>]*src[^>]*>/gi, ''))) {
            markHard(new URL(result.url, location.href).pathname);
            return degrade(result, method, 'page uses document.write; using a normal page load');
        }

        emit('spa:before-swap', { url: result.url });

        const target = new URL(result.url, location.href);
        history[(push && !replace && target.href !== location.href) ? 'pushState' : 'replaceState']({ spa: true }, '', result.url);
        currentKey = keyOf(result.url);

        await syncHead(doc, result.url);

        const fresh = [];
        const apply = () => {
            document.title = doc.title;
            morphNode(document.body, doc.body, fresh);
            if (!document.querySelector('.modal.show,.offcanvas.show')) {      // Bootstrap leaves scroll-lock behind
                document.body.classList.remove('modal-open');
                document.body.style.removeProperty('padding-right');
                document.body.style.removeProperty('overflow');
            }
            const id = target.hash && decodeURIComponent(target.hash.slice(1));
            if (scroll) window.scrollTo(scroll.x, scroll.y);
            else if (id && document.getElementById(id)) document.getElementById(id).scrollIntoView();
            else window.scrollTo({ top: 0 });
        };

        const motion = !window.matchMedia || !matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (cfg.transition && motion && document.startViewTransition && !document.documentElement.hasAttribute('data-spa-no-transition')) {
            try { await document.startViewTransition(apply).updateCallbackDone; } catch (_) {}
        } else apply();

        // Self-healing: if the page's scripts throw while being swapped in, fall back to a normal
        // page load for this path from now on. No opt-out attribute needed.
        const errs = [];
        const onErr = ev => { if (ev.target === window) errs.push(ev); };
        on(window, 'error', onErr, true);
        try {
            await runFresh(fresh);
            if (window.reinitPlugins) window.reinitPlugins(document.body);
            if (window.syncPendingInvoiceSelection) window.syncPendingInvoiceSelection();
            if (!window.navigation) rewriteDom(document.body);
            emit('spa:load', { url: result.url, initial: false });
            emit('spa:navigated', { url: result.url });
            await new Promise(r => later(r, 0));
        } finally { nativeRemove.call(window, 'error', onErr, true); }

        if (cfg.selfHeal && errs.length) {
            markHard(target.pathname);
            const msg = errs[0].message || 'script error';
            emit('spa:error', { url: result.url, error: errs[0].error || new Error(msg) });
            console.warn('[spa] scripts threw on ' + target.pathname + ' (' + msg + '); it will use normal page loads from now on');
            degrade(result, method);
        }
    }

    async function visit(url, { method = 'GET', body = null, push = true, replace = false, scroll = null, busyEl = null, undo = null } = {}) {
        const id = ++seq;
        progress.start();
        document.documentElement.classList.add('spa-loading');
        if (busyEl) busyEl.disabled = true;
        try {
            let result;
            if (method === 'GET') result = await getPage(url);
            else { result = await request(url, { method, body }); cache.clear(); }
            if (id !== seq) return;
            if (result.handled) { if (undo && !result.hard) undo(); return; }
            if (result.skip) { hard(url); return; }
            await render(result, { push, replace, scroll, method });
        } catch (err) {
            if (id !== seq) return;
            console.error('[spa] navigation failed', err);
            emit('spa:error', { url, error: err });
            if (method === 'GET') hard(url);
        } finally {
            if (busyEl) busyEl.disabled = false;
            if (id === seq) { progress.end(); document.documentElement.classList.remove('spa-loading'); }
        }
    }

    /* =========================================================================
     * 7. Programmatic navigation: location.href / assign / replace / reload / form.submit()
     * ========================================================================= */

    // Modern browsers (Chrome/Edge 102+, Firefox 147+, Safari 26.2+): the Navigation API sees everything.
    function installNavigationApi() {
        on(window.navigation, 'navigate', e => {
            if (!cfg.programmatic || hardLock || passNext || yielding()) return;
            if (e.userInitiated || e.hashChange || e.downloadRequest !== null || !e.canIntercept) return;
            if (e.destination.sameDocument || e.navigationType === 'traverse') return;   // pushState, hash, history.back()
            const u = new URL(e.destination.url);
            if (u.origin !== location.origin || ignored(u)) return;

            const type = e.navigationType, fd = e.formData, before = location.href;
            const undo = () => { if (type === 'push') history.back(); else history.replaceState(history.state, '', before); };
            e.intercept({
                scroll: 'manual', focusReset: 'manual',
                handler: () => {
                    if (type === 'reload') {
                        cache.delete(keyOf(u.href));
                        return visit(u.href, { push: false, replace: true, scroll: { x: scrollX, y: scrollY } });
                    }
                    if (fd) return visit(u.href, { method: 'POST', body: fd, push: false, replace: true, undo });
                    return visit(u.href, { push: false, replace: type === 'replace', undo });
                },
            });
        });
    }

    // Older browsers: rewrite navigation calls in page scripts and inline handlers (best effort).
    let NAV_RULES = null;
    try {
        const pre = '(?<![\\w$.])(?:(?:window|self|top|document)\\.)?location';
        NAV_RULES = [
            [new RegExp(pre + '\\.href\\s*=(?!=)', 'g'), 'Spa.loc.href='],
            [new RegExp(pre + '\\.(assign|replace|reload)\\s*\\(', 'g'), 'Spa.loc.$1('],
            [new RegExp(pre + '\\s*=(?!=)', 'g'), 'Spa.loc.href='],
        ];
    } catch (_) {}
    function rewriteCode(code) {
        if (!NAV_RULES || !/location/.test(code)) return code;
        return NAV_RULES.reduce((c, [re, to]) => c.replace(re, to), code);
    }
    const HANDLER_SEL = '[onclick],[onchange],[onsubmit],[ondblclick],[onkeyup],[onkeydown],[onmousedown],[onmouseup],[oninput],[onfocus],[onblur]';
    function rewriteDom(root) {
        if (!NAV_RULES || !root.querySelectorAll) return;
        root.querySelectorAll(HANDLER_SEL).forEach(el => {
            for (const a of [...el.attributes]) {
                if (!a.name.startsWith('on')) continue;
                const v = rewriteCode(a.value);
                if (v !== a.value) el.setAttribute(a.name, v);
            }
        });
    }
    const loc = {
        get href() { return location.href; },
        set href(v) { go(v); },
        assign(v) { go(v); },
        replace(v) { go(v, true); },
        reload() { cache.delete(currentKey); visit(location.href, { push: false, replace: true, scroll: { x: scrollX, y: scrollY } }); },
    };
    function go(to, replace) {
        const u = new URL(to, location.href);
        if (!cfg.programmatic || u.origin !== location.origin || ignored(u) || yielding()) return hard(u.href);
        saveScroll();
        visit(u.href, { push: !replace, replace: !!replace });
    }

    /* =========================================================================
     * 8. Events: links, forms, history, prefetch
     * ========================================================================= */

    let scrollTimer;
    function saveScroll() {
        history.replaceState(Object.assign({}, history.state, { spa: true, scroll: { x: scrollX, y: scrollY } }), '');
    }

    function eligible(a, e) {
        if (yielding()) return false;
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
        if (a.target && a.target !== '_self') return false;
        if (a.hasAttribute('download') || 'noSpa' in a.dataset || 'noAjax' in a.dataset) return false;
        if ((a.getAttribute('rel') || '').includes('external')) return false;
        let u; try { u = new URL(a.href, location.href); } catch (_) { return false; }
        if (!/^https?:$/.test(u.protocol) || u.origin !== location.origin) return false;
        if (u.pathname === location.pathname && u.search === location.search && u.hash) return false;
        return !ignored(u);
    }

    function init() {
        baseAssets = new Set([...document.head.querySelectorAll('link[rel~="stylesheet"][href], script[src]')]
            .filter(e => !e.hasAttribute('data-spa-permanent'))
            .map(e => abs(e.getAttribute('href') || e.getAttribute('src'))));
        [...document.body.children].forEach(c => owned.add(c));
        bodyServerAttrs = attrsOf(document.body);

        on(window, 'scroll', () => { clearTimeout(scrollTimer); scrollTimer = nST(saveScroll, 120); }, { passive: true });

        on(document, 'mousedown', e => {
            const a = e.target.closest && e.target.closest('a[href]');
            if (!cfg.prefetch || !a || e.button !== 0 || 'noPrefetch' in a.dataset || !eligible(a, { button: 0 })) return;
            if (!NO_PREFETCH.test(new URL(a.href, location.href).pathname)) getPage(a.href, true).catch(() => {});
        }, { passive: true });

        on(document, 'click', e => {
            const a = e.target.closest && e.target.closest('a[href]');
            if (!a) return;
            if (!eligible(a, e)) { pass(); return; }
            e.preventDefault();
            saveScroll();
            visit(a.href);
        });

        on(document, 'submit', e => {
            const form = e.target;
            if (!(form instanceof HTMLFormElement) || e.defaultPrevented) return;
            if (yielding() || (form.target && form.target !== '_self') || 'noSpa' in form.dataset || 'noAjax' in form.dataset) { pass(); return; }
            if (form.dataset.spaBusy) { e.preventDefault(); return; }

            const submitter = e.submitter || null;
            let action;
            try { action = new URL(submitter?.getAttribute('formaction') || form.getAttribute('action') || location.href, location.href); }
            catch (_) { pass(); return; }
            if (action.origin !== location.origin || ignored(action)) { pass(); return; }

            const method = (submitter?.getAttribute('formmethod') || form.getAttribute('method') || 'get').toUpperCase();
            let fd;
            try { fd = new FormData(form, submitter || undefined); }
            catch (_) { fd = new FormData(form); if (submitter?.name) fd.append(submitter.name, submitter.value); }

            e.preventDefault();
            saveScroll();
            if (method === 'GET') {
                const p = new URLSearchParams();
                for (const [k, v] of fd.entries()) if (typeof v === 'string') p.append(k, v);
                action.search = p.toString();
                visit(action.href);
            } else {
                form.dataset.spaBusy = '1';
                visit(action.href, { method: 'POST', body: fd, busyEl: submitter }).finally(() => { delete form.dataset.spaBusy; });
            }
        });

        let hoverTimer;
        on(document, 'mouseover', e => {
            const a = e.target.closest && e.target.closest('a[href]');
            if (!cfg.prefetch || !a || 'noPrefetch' in a.dataset || !eligible(a, { button: 0 })) return;
            if (NO_PREFETCH.test(new URL(a.href, location.href).pathname)) return;
            clearTimeout(hoverTimer);
            hoverTimer = nST(() => getPage(a.href, true).catch(() => {}), cfg.prefetchDelay);
        }, { passive: true });
        on(document, 'mouseout', () => clearTimeout(hoverTimer), { passive: true });

        on(window, 'popstate', () => {
            if (keyOf(location.href) === currentKey) return;
            visit(location.href, { push: false, scroll: (history.state || {}).scroll || null });
        });

        if (window.navigation && typeof window.navigation.addEventListener === 'function') installNavigationApi();
        else rewriteDom(document);

        emit('spa:load', { url: location.href, initial: true });
    }

    if (document.readyState === 'loading') on(document, 'DOMContentLoaded', init); else init();

    /* =========================================================================
     * 9. Public API
     * ========================================================================= */

    window.Spa = {
        visit, loc,
        prefetch: u => getPage(u, true),
        clearCache: () => cache.clear(),
        forget: () => { hardPaths.clear(); try { sessionStorage.removeItem('spa:hard'); } catch (_) {} },
        // Run fn so that anything it registers (listeners, timers) is NOT auto-cleaned on navigation.
        persist(fn) { suspended++; try { return fn(); } finally { suspended--; } },
        // Register cleanup for the page script that calls this (or run on every swap if called elsewhere).
        onCleanup(fn) {
            const z = curZone();
            if (z) z.fns.push(fn); else on(document, 'spa:before-swap', () => fn(), { once: true });
        },
        // Do a real page load (also: wrap code in bypass(() => location.href = ...)).
        hard,
        bypass(fn) { hardLock = true; try { return fn(); } finally { later(() => { hardLock = false; }, 100); } },
        config: cfg,
    };
    window.spaNavigate = (url, push = true) => visit(url, { push });
})();
