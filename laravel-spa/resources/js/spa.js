/*!
 * Laravel SPA runtime - https://github.com/laravel-spa/core
 * The SPA experience for Laravel. No framework, no build step. 15 kB readable, 3.8 kB gzipped.
 * MIT licensed.
 */
(function () {
    'use strict';

    var config = window.LaravelSpaConfig || {};
    var headers = config.headers || {};
    var requestHeader = headers.request || 'X-Laravel-SPA';
    var prefetchHeader = headers.prefetch || 'X-Laravel-SPA-Prefetch';
    var prefetchConfig = config.prefetch || {};
    var progressConfig = config.progress || {};
    var html = document.documentElement;

    if (html.hasAttribute('data-spa-booted')) {
        return;
    }
    html.setAttribute('data-spa-booted', config.version || '1');

    var cache = new Map();
    var scrollPositions = new Map();
    var inFlight = null;
    var progressTimer = null;
    var progressBar = null;

    /* --------------------------------------------------------------------- */
    /* Helpers                                                               */
    /* --------------------------------------------------------------------- */

    function root() {
        if (config.root) {
            var explicit = document.querySelector(config.root);
            if (explicit) {
                return explicit;
            }
        }

        return document.body;
    }

    function emit(name, detail) {
        window.dispatchEvent(new CustomEvent('spa:' + name, { detail: detail || {} }));
    }

    function normalize(url) {
        var resolved = new URL(url, window.location.href);

        return resolved.origin + resolved.pathname + resolved.search;
    }

    function isAsset(path) {
        return /\.(?:pdf|zip|gz|csv|xlsx?|docx?|pptx?|png|jpe?g|gif|svg|webp|avif|ico|mp4|mp3|wav|woff2?|ttf)$/i.test(path);
    }

    function isSameOrigin(url) {
        return url.origin === window.location.origin;
    }

    function isEligible(link) {
        if (!link || !link.getAttribute) {
            return false;
        }
        if (link.target && link.target !== '_self') {
            return false;
        }
        if (link.hasAttribute('download') || link.dataset.spaIgnore !== undefined) {
            return false;
        }
        if ((link.getAttribute('rel') || '').split(/\s+/).indexOf('external') !== -1) {
            return false;
        }
        if ((link.getAttribute('href') || '').charAt(0) === '#') {
            return false;
        }

        var url = new URL(link.href, window.location.href);

        if (!isSameOrigin(url) || isAsset(url.pathname)) {
            return false;
        }
        if (url.pathname === window.location.pathname && url.search === window.location.search) {
            return false;
        }

        return true;
    }

    function findLink(target) {
        var node = target;

        while (node && node !== document) {
            if (node.nodeType === 1 && node.tagName === 'A') {
                return node;
            }
            node = node.parentNode;
        }

        return null;
    }

    /* --------------------------------------------------------------------- */
    /* Progress bar                                                          */
    /* --------------------------------------------------------------------- */

    function bar() {
        if (progressBar || !progressConfig.enabled) {
            return progressBar;
        }

        progressBar = document.createElement('div');
        progressBar.setAttribute('data-spa-progress', '');
        progressBar.setAttribute('aria-hidden', 'true');
        progressBar.style.cssText = [
            'position:fixed',
            'top:0',
            'left:0',
            'z-index:2147483647',
            'height:2px',
            'width:0%',
            'opacity:0',
            'pointer-events:none',
            'background:' + (progressConfig.color || '#ff2d20'),
            'transition:width .2s ease, opacity .2s ease',
            'box-shadow:0 0 8px ' + (progressConfig.color || '#ff2d20')
        ].join(';');
        document.body.appendChild(progressBar);

        return progressBar;
    }

    function progressStart() {
        var element = bar();
        if (!element) {
            return;
        }

        clearTimeout(progressTimer);
        element.style.opacity = '1';
        element.style.width = '18%';
        progressTimer = window.setTimeout(function () {
            element.style.width = '72%';
        }, 120);
    }

    function progressEnd() {
        var element = bar();
        if (!element) {
            return;
        }

        clearTimeout(progressTimer);
        element.style.width = '100%';
        window.setTimeout(function () {
            element.style.opacity = '0';
            window.setTimeout(function () {
                if (element) {
                    element.style.width = '0%';
                }
            }, 220);
        }, 160);
    }

    /* --------------------------------------------------------------------- */
    /* Head + assets                                                         */
    /* --------------------------------------------------------------------- */

    function escapeSelector(value) {
        return String(value).replace(/["\\]/g, '\\$&');
    }

    function syncMeta(meta) {
        (meta || []).forEach(function (entry) {
            var name = escapeSelector(entry.key);
            var element = document.head.querySelector(
                'meta[name="' + name + '"], meta[property="' + name + '"]'
            );

            if (!element) {
                element = document.createElement('meta');
                element.setAttribute(entry.key.indexOf('og:') === 0 ? 'property' : 'name', entry.key);
                element.setAttribute('data-spa-asset', 'meta');
                document.head.appendChild(element);
            }

            element.setAttribute('content', entry.content);
        });
    }

    function syncStyles(styles) {
        var wanted = new Set(styles || []);

        document.querySelectorAll('link[data-spa-asset="style"]').forEach(function (link) {
            if (!wanted.has(link.getAttribute('href'))) {
                link.remove();
                wanted.delete(link.getAttribute('href'));
            }
        });

        wanted.forEach(function (href) {
            var absolute = new URL(href, window.location.href).href;
            var exists = Array.prototype.some.call(
                document.querySelectorAll('link[rel="stylesheet"]'),
                function (link) { return link.href === absolute; }
            );

            if (!exists) {
                var link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = absolute;
                link.setAttribute('data-spa-asset', 'style');
                document.head.appendChild(link);
            }
        });
    }

    function syncScripts(scripts) {
        (scripts || []).forEach(function (src) {
            var absolute = new URL(src, window.location.href).href;

            if (absolute.indexOf('/_spa/runtime.js') !== -1) {
                return;
            }

            var exists = Array.prototype.some.call(
                document.querySelectorAll('script[src]'),
                function (script) { return script.src === absolute; }
            );

            if (!exists) {
                var script = document.createElement('script');
                script.src = absolute;
                script.defer = true;
                script.setAttribute('data-spa-asset', 'script');
                document.head.appendChild(script);
            }
        });
    }

    function syncHead(fragment) {
        if (fragment.title) {
            document.title = fragment.title;
        }

        syncMeta(fragment.meta);
        syncStyles((fragment.assets || {}).styles);
        syncScripts((fragment.assets || {}).scripts);
    }

    /* --------------------------------------------------------------------- */
    /* Rendering                                                             */
    /* --------------------------------------------------------------------- */

    function scrollToTarget(fragment, preserve, previousY) {
        if (preserve) {
            window.scrollTo(0, previousY || 0);
            return;
        }

        if (window.location.hash) {
            var anchor = document.getElementById(window.location.hash.slice(1));
            if (anchor) {
                anchor.scrollIntoView();
                return;
            }
        }

        window.scrollTo(0, 0);
    }

    function render(fragment, options) {
        var target = root();
        var previousY = options.preserveScroll ? window.scrollY : 0;

        target.setAttribute('data-spa-navigating', 'true');
        target.innerHTML = fragment.html;
        syncHead(fragment);
        scrollToTarget(fragment, options.preserveScroll, previousY);

        if (typeof options.historyScroll === 'number') {
            window.scrollTo(0, options.historyScroll);
        }

        target.removeAttribute('data-spa-navigating');
        document.documentElement.removeAttribute('data-spa-loading');
        document.body.removeAttribute('aria-busy');
    }

    function fallback(url) {
        window.location.assign(url);
    }

    /* --------------------------------------------------------------------- */
    /* Navigation                                                            */
    /* --------------------------------------------------------------------- */

    function requestFragment(url, isPrefetch) {
        var requestHeaders = { Accept: 'application/json' };
        requestHeaders[requestHeader] = 'true';

        if (isPrefetch) {
            requestHeaders[prefetchHeader] = 'true';
        }

        requestHeaders['X-Requested-With'] = 'XMLHttpRequest';

        return fetch(url, {
            method: 'GET',
            credentials: 'same-origin',
            redirect: 'follow',
            headers: requestHeaders
        }).then(function (response) {
            var type = response.headers.get('content-type') || '';

            if (!response.ok || type.indexOf('application/json') === -1) {
                return { fallback: true, url: response.url || url };
            }

            return response.json().then(function (payload) {
                payload.finalUrl = response.url || url;

                return payload;
            });
        });
    }

    function cacheFragment(url, promise) {
        if (!prefetchConfig.enabled) {
            return;
        }

        promise.then(function (payload) {
            cache.set(url, { payload: payload, at: Date.now() });

            if (cache.size > (prefetchConfig.max || 30)) {
                var oldest = cache.keys().next().value;
                cache.delete(oldest);
            }
        }).catch(function () {
            cache.delete(url);
        });
    }

    function prefetch(url) {
        if (!prefetchConfig.enabled) {
            return;
        }

        var cached = cache.get(url);
        if (cached && Date.now() - cached.at < (prefetchConfig.ttl || 30) * 1000) {
            return;
        }

        cacheFragment(url, requestFragment(url, true));
    }

    function navigate(url, options) {
        options = options || {};

        var destination = normalize(url);
        var cached = cache.get(destination);
        var preserveScroll = options.preserveScroll === true ||
            config.scroll === 'preserve' ||
            Boolean(options.source && options.source.dataset.spaScroll === 'preserve');

        if (options.push !== false) {
            scrollPositions.set(window.location.href, window.scrollY);
        }

        emit('navigating', { url: destination });
        document.documentElement.setAttribute('data-spa-loading', 'true');
        document.body.setAttribute('aria-busy', 'true');
        progressStart();

        var fresh = cached && Date.now() - cached.at < (prefetchConfig.ttl || 30) * 1000;
        var request = fresh ? Promise.resolve(cached.payload) : requestFragment(destination, false);
        cache.delete(destination);

        inFlight = request;

        request.then(function (payload) {
            if (payload.fallback || payload.reload) {
                progressEnd();
                fallback(payload.redirect || payload.url || destination);

                return;
            }

            if (payload.redirect) {
                progressEnd();
                navigate(new URL(payload.redirect, window.location.href).href, { push: options.push });

                return;
            }

            if (typeof payload.html !== 'string') {
                progressEnd();
                fallback(payload.url || destination);

                return;
            }

            var finalUrl = payload.url || destination;

            if (options.push !== false) {
                window.history.pushState({ spa: true }, '', finalUrl);
            }

            var commit = function () {
                render(payload, {
                    preserveScroll: preserveScroll,
                    historyScroll: options.historyScroll
                });
                progressEnd();
                emit('navigated', { url: finalUrl, title: document.title });
            };

            if (config.viewTransitions && typeof document.startViewTransition === 'function') {
                document.startViewTransition(commit);
            } else {
                commit();
            }
        }).catch(function () {
            progressEnd();
            fallback(destination);
        }).finally(function () {
            if (inFlight === request) {
                inFlight = null;
            }
        });
    }

    /* --------------------------------------------------------------------- */
    /* Event wiring                                                          */
    /* --------------------------------------------------------------------- */

    document.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        var link = findLink(event.target);

        if (!isEligible(link)) {
            return;
        }

        event.preventDefault();
        navigate(link.href, { source: link });
    });

    var prefetchTimer = null;

    function schedulePrefetch(event) {
        var link = findLink(event.target);

        if (!isEligible(link)) {
            return;
        }

        clearTimeout(prefetchTimer);
        prefetchTimer = window.setTimeout(function () {
            prefetch(normalize(link.href));
        }, prefetchConfig.delay || 40);
    }

    document.addEventListener('pointerover', schedulePrefetch, { passive: true });
    document.addEventListener('focusin', schedulePrefetch, { passive: true });
    document.addEventListener('touchstart', schedulePrefetch, { passive: true });

    window.addEventListener('popstate', function () {
        navigate(window.location.href, {
            push: false,
            historyScroll: scrollPositions.get(window.location.href)
        });
    });

    window.addEventListener('pageshow', function (event) {
        if (event.persisted) {
            document.documentElement.removeAttribute('data-spa-loading');
        }
    });

    if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
    }

    window.LaravelSpa = {
        version: config.version || '1',
        navigate: function (url, options) { navigate(url, options || {}); },
        prefetch: function (url) { prefetch(normalize(url)); },
        cacheSize: function () { return cache.size; }
    };
})();
