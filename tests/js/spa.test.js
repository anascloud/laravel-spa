const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const js = fs.readFileSync(require('path').join(__dirname,'../../resources/js/spa.js'),'utf8');
const jq = fs.readFileSync(require('path').join(__dirname,'node_modules/jquery/dist/jquery.js'),'utf8');
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let fails = 0;
const ok = (n,c)=>{ if(!c) fails++; console.log((c?'PASS':'FAIL')+'  '+n); };

const JQ = jq;
const LAYOUT_SCRIPT = `<script>window.layoutClicks=window.layoutClicks||0; document.addEventListener('click',function(){window.layoutClicks++});</script>`;
const layout = (name, body, bodyClass='') => `<!doctype html><html><head><title>${name}</title>
<meta name="csrf-token" content="tok-${name}"><link rel="stylesheet" href="/app.css"><script>${JQ}</script></head>
<body class="b-${name} ${bodyClass}"><aside id="side"><nav><a href="/a">A</a><a href="/b">B</a><a href="/c">C</a><a href="/d">D</a><a href="/bad">bad</a></nav></aside>
<section class="main">${body}</section>${LAYOUT_SCRIPT}</body></html>`;

const pages = {
  '/a': layout('A', `<h1>A</h1><button class="x">x</button><script>
      window.aRuns=(window.aRuns||0)+1;
      document.addEventListener('click', function(){ window.clicksA=(window.clicksA||0)+1; });
      window.addEventListener('resize', function(){ window.resizeA=(window.resizeA||0)+1; });
      setInterval(function(){ window.tickA=(window.tickA||0)+1; }, 15);
      const dup = 1;
    </script>`),
  '/b': layout('B', `<h1>B</h1><button class="x">x</button><script>
      $(document).on('click','.x',function(){ window.jqB=(window.jqB||0)+1; });
      $(function(){ window.jqReady=(window.jqReady||0)+1; });
      window.addEventListener('load', function(){ window.loadB=(window.loadB||0)+1; });
      const dup = 2;
    </script>`),
  '/c': layout('C', `<h1>C</h1><script>
      var t=document.createElement('div'); t.id='toast-container'; document.body.appendChild(t);
      var b=document.createElement('div'); b.className='modal-backdrop'; document.body.appendChild(b);
      document.body.classList.add('sidebar-collapse');
    </script>`),
  '/d': layout('D', `<h1>D</h1>`),
  '/bad': layout('bad', `<h1>BAD</h1><script>thisFunctionDoesNotExist();</script>`),
  '/save': layout('saved', `<h1>saved</h1>`),
};

function make({ withNavApi }) {
  const log = [];
  const vc = new VirtualConsole(); // swallow jsdom "not implemented" noise
  const dom = new JSDOM(pages['/a'], { url:'http://localhost/a', runScripts:'dangerously', pretendToBeVisual:true, virtualConsole: vc,
    beforeParse(w) {
      w.scrollTo = ()=>{};
      w.fetch = async (url, o={}) => {
        const u = new URL(url,'http://localhost'); log.push((o.method||'GET')+' '+u.pathname);
        let p = u.pathname, redirected=false;
        if (p==='/save'){ w.__postBody=o.body; }
        return { ok:true, redirected, url:'http://localhost'+p, headers:{get:k=>k.toLowerCase()==='content-type'?'text/html; charset=utf-8':null}, text: async()=>pages[p], body:null };
      };
      if (withNavApi) w.navigation = new w.EventTarget();
      w.eval(js);          // engine first, like <head> injection
    } });
  return { dom, w: dom.window, d: dom.window.document, log };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,button:0}));

(async () => {
  /* ---------- Limit 2: listener / timer / jQuery cleanup ---------- */
  {
    const { w, d, log } = make({ withNavApi:true });
    await sleep(100);
    ok('initial page script ran natively', w.aRuns===1);
    click(w, d.querySelector('.x'));
    const c0 = w.clicksA, l0 = w.layoutClicks;
    ok('A click handler + layout handler active on A', c0===1 && l0===1);

    click(w, d.querySelector('a[href="/b"]')); await sleep(300);
    ok('navigated to B via SPA', d.querySelector('h1').textContent==='B' && w.location.pathname==='/b');
    const a1 = w.clicksA, tick1 = w.tickA;
    w.dispatchEvent(new w.Event('resize'));
    ok('A window.resize listener auto-removed', !w.resizeA);
    await sleep(120);
    ok('A setInterval auto-cleared', w.tickA === tick1);
    const lc = w.layoutClicks;
    click(w, d.querySelector('.x'));
    ok('A document click listener removed (no pile-up)', w.clicksA === a1);
    ok('layout click listener persisted (exactly +1 for A->B click)', w.layoutClicks === lc + 1);
    ok('jQuery delegated handler on B works', w.jqB === 1);
    ok('jQuery $(fn) ready ran for late script', w.jqReady === 1);
    await sleep(50);
    ok("window 'load' handler of late script fired", w.loadB === 1);

    click(w, d.querySelector('a[href="/a"]')); await sleep(300);
    ok('back on A (script re-run, const redeclare OK)', d.querySelector('h1').textContent==='A' && w.aRuns===2);
    const lcA = w.clicksA; click(w, d.querySelector('.x'));
    ok('A handler registered exactly once after revisit', w.clicksA === lcA + 1);

    const jqBefore = w.jqB;
    click(w, d.querySelector('a[href="/b"]')); await sleep(300);
    click(w, d.querySelector('.x'));
    ok('jQuery handler not dead after revisiting B', w.jqB === jqBefore + 1);
    click(w, d.querySelector('a[href="/a"]')); await sleep(300);
    click(w, d.querySelector('a[href="/b"]')); await sleep(300);
    const j2 = w.jqB; click(w, d.querySelector('.x'));
    ok('jQuery handlers do not pile up (still exactly +1)', w.jqB === j2 + 1);
  }

  /* ---------- Limit 3: JS-added body nodes ---------- */
  {
    const { w, d } = make({ withNavApi:true });
    await sleep(100);
    click(w, d.querySelector('a[href="/c"]')); await sleep(300);
    ok('C added toast container + backdrop', !!d.getElementById('toast-container') && !!d.querySelector('.modal-backdrop'));
    click(w, d.querySelector('a[href="/d"]')); await sleep(300);
    ok('toast container survives navigation', !!d.getElementById('toast-container'));
    ok('stale modal-backdrop removed', !d.querySelector('.modal-backdrop'));
    ok('JS-toggled body class kept (sidebar-collapse)', d.body.classList.contains('sidebar-collapse'));
    ok('server body class applied (b-D, not b-C)', d.body.classList.contains('b-D') && !d.body.classList.contains('b-C'));
    const kids=[...d.body.children].map(x=>x.id||x.tagName);
    ok('server nodes keep their order; toast container is not displaced into the middle', kids.indexOf('side') < kids.indexOf('toast-container') && kids.indexOf('SECTION') < kids.indexOf('toast-container'));
  }

  /* ---------- Limit 1: programmatic navigation via Navigation API ---------- */
  {
    const { w, d, log } = make({ withNavApi:true });
    await sleep(100);
    const fire = (over) => {
      const ev = new w.Event('navigate', { cancelable:true });
      Object.assign(ev, { userInitiated:false, hashChange:false, downloadRequest:null, canIntercept:true,
        destination:{ url:'http://localhost/b', sameDocument:false }, navigationType:'push', formData:null,
        intercept(o){ this.opts=o; } }, over);
      w.navigation.dispatchEvent(ev); return ev;
    };
    let ev = fire({});
    ok('location.href = … intercepted', !!ev.opts);
    await ev.opts.handler(); await sleep(50);
    ok('…and rendered via SPA (no full load)', d.querySelector('h1').textContent==='B' && log.includes('GET /b'));
    ok('user-initiated navigation left alone (handled by click path)', !fire({userInitiated:true}).opts);
    ok('pushState/hash (sameDocument) left alone', !fire({destination:{url:'http://localhost/b#x',sameDocument:true}}).opts);
    ok('download requests left alone', !fire({downloadRequest:'file.csv'}).opts);
    ok('cross-origin left alone', !fire({destination:{url:'https://other.com/x',sameDocument:false}}).opts);
    ok('non-page files (.pdf) left to the browser', !fire({destination:{url:'http://localhost/r.pdf',sameDocument:false}}).opts);
    const n0 = log.filter(x=>x==='GET /b').length;
    ev = fire({ navigationType:'reload', destination:{url:'http://localhost/b',sameDocument:false} });
    await ev.opts.handler(); await sleep(50);
    ok('location.reload() becomes an SPA refresh (cache bypassed)', log.filter(x=>x==='GET /b').length === n0+1);
    ev = fire({ navigationType:'push', formData:new w.FormData(), destination:{url:'http://localhost/save',sameDocument:false} });
    await ev.opts.handler(); await sleep(50);
    ok('form.submit() (POST) intercepted and sent via fetch', log.includes('POST /save') && d.querySelector('h1').textContent==='saved');
  }

  /* ---------- Limit 1 fallback: browsers without the Navigation API ---------- */
  {
    pages['/r'] = layout('R', `<h1>R</h1><button id="go" onclick="window.location='/d'">go</button><script>
        window.goB = function(){ location.href = '/b'; };
        window.goReplace = function(){ window.location.replace('/d'); };
        var o={location:{}}; o.location.href='z'; window.oLoc=o.location.href;
        window.cmp = (location.href == 'nope');
      </script>`);
    const { w, d, log } = make({ withNavApi:false });
    await sleep(100);
    // reach /r through the SPA so its scripts are rewritten
    w.Spa.visit('/r'); await sleep(300);
    ok('page /r loaded', d.querySelector('h1').textContent==='R');
    w.goB(); await sleep(300);
    ok('location.href = … rewritten -> SPA visit', d.querySelector('h1').textContent==='B' && w.location.pathname==='/b');
    w.Spa.visit('/r'); await sleep(300);
    d.getElementById('go').dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,button:0})); await sleep(300);
    ok('inline onclick="window.location=…" rewritten', d.querySelector('h1').textContent==='D');
    w.Spa.visit('/r'); await sleep(300);
    w.goReplace(); await sleep(300);
    ok('location.replace() rewritten', d.querySelector('h1').textContent==='D');
    ok('unrelated obj.location.href untouched', w.oLoc==='z');
    ok('comparisons (==) untouched', w.cmp===false);
  }

  /* ---------- Limit 4: opt-outs become automatic ---------- */
  {
    const { w, d, log } = make({ withNavApi:true });
    await sleep(100);
    click(w, d.querySelector('a[href="/bad"]')); await sleep(400);
    ok('page whose script throws is remembered as SPA-incompatible', JSON.parse(w.sessionStorage.getItem('spa:hard')||'[]').includes('/bad'));
    const before = log.length;
    const ev = new w.MouseEvent('click',{bubbles:true,cancelable:true,button:0});
    d.querySelector('a[href="/bad"]').dispatchEvent(ev);
    ok('next click on it is NOT intercepted (normal page load)', ev.defaultPrevented === false && log.length === before);
    const pdf = d.createElement('a'); pdf.href='/files/r.pdf'; d.body.appendChild(pdf);
    const ev2 = new w.MouseEvent('click',{bubbles:true,cancelable:true,button:0}); pdf.dispatchEvent(ev2);
    ok('links to files (.pdf) left to the browser automatically', ev2.defaultPrevented === false);
  }

  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
  process.exit(fails?1:0);
})();
