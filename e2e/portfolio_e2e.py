import json
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("E2E_BASE_URL", "http://127.0.0.1:4173")
OUT_DIR = Path(os.environ.get("E2E_SCREENSHOT_DIR", "/tmp/arcade-e2e"))
OUT_DIR.mkdir(parents=True, exist_ok=True)

WIDTHS = [
    (320, 640),
    (360, 740),
    (375, 812),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1024, 768),
    (1280, 800),
    (1440, 900),
    (1920, 1080),
    (2560, 1440),
]


def monitor(page, report, offline=False, blocked_preloads=None):
    offline_urls = set()

    def expected(url):
        return url in offline_urls

    if offline:
        def abort_api(route):
            offline_urls.add(route.request.url)
            route.abort()
        page.route("**/api/**", abort_api)

    def console(msg):
        if msg.type == "error" and not (expected(msg.location.get("url", "")) and "net::ERR_FAILED" in msg.text):
            report["consoleErrors"].append(msg.text)

    page.on("console", console)
    page.on("pageerror", lambda error: report["consoleErrors"].append(str(error)))
    def failed(req):
        if expected(req.url):
            return
        if blocked_preloads is not None and req.failure == "csp" and req.method == "GET":
            blocked_preloads.add(req.url)
            return
        report["failedRequests"].append(f"{req.method} {req.url}: {req.failure}")

    page.on("requestfailed", failed)
    page.on("response", lambda res: report["failedRequests"].append(
        f"{res.status} {res.url}") if res.status >= 400 else None)
    page.set_default_timeout(10000)
    return offline_urls


def audit(page):
    if not page.evaluate("!!window.axe"):
        page.add_script_tag(path=str(Path(__file__).resolve().parents[1] / "frontend/node_modules/axe-core/axe.min.js"))
    violations = page.evaluate("""async () => (await axe.run({
      runOnly: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']
    })).violations.map(v => [v.id, v.nodes.map(n=>n.target), v.nodes[0].failureSummary])""")
    assert not violations, violations


def check_games(page, report):
    page.evaluate("""() => {
      window.draws=0;
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect=function(...args) {
        if (this.canvas === document.querySelector('canvas')) window.draws++;
        return clear.apply(this,args);
      };
    }""")
    button = lambda label: page.get_by_role("button", name=label, exact=True)
    count = lambda: page.evaluate("window.draws")

    def stationary():
        page.wait_for_timeout(200)
        start = count()
        page.wait_for_timeout(350)
        assert count() == start, "Inactive court is still drawing"

    def moving():
        page.wait_for_function("start => window.draws > start + 2", arg=count())

    button("SOUND · OFF").click()
    for i, game in enumerate(["01 PONG", "02 SNAKE", "03 BREAKOUT", "04 DODGE"]):
        button(game).click()
        button("PLAY MATCH").click()
        page.keyboard.press("ArrowUp" if i < 2 else "ArrowRight")
        moving()
        page.keyboard.press("p")
        button("RESUME →").wait_for()
        stationary()
        before = count()
        page.set_viewport_size({"width": 1150 + i * 20, "height": 800})
        page.wait_for_function("start => window.draws > start", arg=before)
        stationary()
        button("RESUME →").click()
        moving()
        page.evaluate("window.scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
        stationary()
        page.locator("canvas").evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        moving()
        # Headless Chromium does not always background another tab. Exercise its visibility listener.
        page.evaluate("""() => {
          Object.defineProperty(document,'hidden',{configurable:true,value:true});
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        button("RESUME →").wait_for()
        stationary()
        page.evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
        button("RESUME →").click()
        moving()
        button("RESET DEMO").click()
    button("SOUND · ON").click()
    button("02 SNAKE").click()
    button("PLAY MATCH").click()
    button("REMATCH").wait_for(timeout=12000)
    stationary()
    button("REMATCH").click()
    moving()
    button("RESET DEMO").click()
    button("01 PONG").click()
    page.set_viewport_size({"width": 1280, "height": 800})
    report["checks"]["pauseResizeVisibilityRestart"] = "PASS"
    cdp = page.context.new_cdp_session(page)
    heaps = []
    for _ in range(2):
        for game in ["02 SNAKE", "03 BREAKOUT", "04 DODGE", "01 PONG"] * 3:
            button(game).click()
        cdp.send("HeapProfiler.collectGarbage")
        heaps.append(cdp.send("Runtime.getHeapUsage")["usedSize"])
    report["heapAfterSwitchBatches"] = heaps
    cdp.detach()


def check_search_visibility(browser, report):
    ctx = browser.new_context(java_script_enabled=False, viewport={"width": 375, "height": 812})
    page = ctx.new_page()
    # Chromium blocks JS module preloads by policy in this one script-disabled context.
    blocked_preloads = set()
    monitor(page, report, blocked_preloads=blocked_preloads)
    assert page.goto(BASE_URL).status == 200
    modules = set(page.locator('link[rel=modulepreload]').evaluate_all('links => links.map(l => l.href)'))
    assert blocked_preloads <= modules, blocked_preloads - modules
    for url in modules:
        assert url.startswith(BASE_URL + '/assets/')
        response = ctx.request.get(url)
        assert response.ok and 'javascript' in response.headers['content-type']
    home = "https://ritesh.dev/"
    assert page.locator('link[rel=canonical]').get_attribute('href') == home
    assert 'index' in page.locator('meta[name=robots]').get_attribute('content').split(', ')
    assert page.title().startswith("Ritesh Choubey")
    assert page.locator('h1').text_content().strip() == "Ritesh Choubey"
    assert page.locator('#root h1').is_visible()
    assert 'backend developer' in page.locator('#about').inner_text().lower()
    assert page.locator('#work article').count() == 6
    assert 'WebSocket' in page.locator('#work').inner_text()
    assert page.locator('#contact a[href^="mailto:"]').first.is_visible()
    assert page.locator('header a[download]').is_visible()
    assert not page.locator('#contact form').is_visible()
    graph = json.loads(page.locator('script[type="application/ld+json"]').text_content())['@graph']
    nodes = {n['@type']: n for n in graph}
    person = nodes['Person']
    assert person['name'] == "Ritesh Choubey"
    assert nodes['ProfilePage']['mainEntity']['@id'] == person['@id']
    assert nodes['ProfilePage']['isPartOf']['@id'] == nodes['WebSite']['@id']
    assert all(nodes[k]['url'] == home for k in ['WebSite', 'ProfilePage', 'Person'])
    assert set(person['sameAs']) == {'https://github.com/Ritesh7009', 'https://www.linkedin.com/in/riteshkumarchoubey/'}
    for link in person['sameAs']:
        assert page.locator(f'a[href="{link}"]').first.is_visible()
    assert 'Sitemap: ' + home + 'sitemap.xml' in ctx.request.get(BASE_URL + '/robots.txt').text()
    assert '<loc>' + home + '</loc>' in ctx.request.get(BASE_URL + '/sitemap.xml').text()
    icon = ctx.request.get(BASE_URL + page.locator('link[rel=icon]').get_attribute('href'))
    assert icon.ok and icon.headers['content-type'].startswith('image/png')
    ctx.close()
    report['checks']['prerenderedProfileAndMetadata'] = 'PASS'


def check_previews(browser, report):
    # Hold one real request while the visitor switches to another project.
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    monitor(page, report)
    # Exercise the returning visitor path during hydration.
    page.add_init_script("""localStorage.setItem('arcade:player:v1','RETURNING');
      localStorage.setItem('arcade:pb:v1','{"pong":11}');""")
    pending = []
    page.route("**/projects/netawatch.webp", lambda route: pending.append(route))
    page.goto(BASE_URL, wait_until="domcontentloaded")
    page.locator("#work").evaluate("e=>e.scrollIntoView({behavior:'instant'})")
    page.wait_for_function("""() => document.querySelectorAll('#work img').length === 4 &&
        document.querySelector('#work img[aria-hidden=false]')?.alt.startsWith('MandiSaathi')""")
    assert page.locator('#hero-player').input_value() == 'RETURNING'
    assert page.get_by_text('BEST · 11').is_visible()
    assert pending, "Screenshots should start loading before selection"
    page.wait_for_function("""() => getComputedStyle(document.querySelector('#work img[src$="mandisaathi.webp"]')).opacity==='1'""")
    page.wait_for_function("""() => document.querySelector('nav[aria-label=Primary]').getBoundingClientRect().bottom <= 0""")
    page.evaluate("scrollBy({top:-80,behavior:'instant'})")
    page.wait_for_function("""() => document.querySelector('nav[aria-label=Primary]').getBoundingClientRect().top >= 0""")
    buttons = page.locator("#work button[aria-pressed]")
    buttons.filter(has_text="NetaWatch").click()
    page.get_by_text("Loading NetaWatch", exact=False).wait_for()
    assert page.locator('#work img[src$="mandisaathi.webp"]').evaluate("e=>getComputedStyle(e).opacity==='1'")
    buttons.filter(has_text="KisanSarthi").click()
    page.locator('#work img[src$="kisansarthi.webp"][aria-hidden=false]').wait_for()
    pending.pop().continue_()
    page.locator('#work img[src$="netawatch.webp"]').evaluate("e=>e.decode()")
    page.wait_for_function("""() => getComputedStyle(document.querySelector('#work img[src$="kisansarthi.webp"]')).opacity==='1'""")
    assert page.locator('#work img[aria-hidden=false]').get_attribute('alt').startswith('KisanSarthi')
    buttons.filter(has_text="NetaWatch").click()
    page.locator('#work img[src$="netawatch.webp"][aria-hidden=false]').wait_for()
    ctx.close()
    report["checks"]["delayedPreviewAndNavigation"] = "PASS"


def mobile_checks(page):
    page.get_by_role("button", name="? HOW TO PLAY").tap()
    dialog = page.get_by_role("dialog")
    assert dialog.evaluate("e=>e.scrollWidth<=e.clientWidth && e.offsetHeight<=innerHeight")
    page.keyboard.press("Escape")
    for i, label in enumerate(["01 PONG", "02 SNAKE", "03 BREAKOUT", "04 DODGE"]):
        page.get_by_role("button", name=label).tap()
        page.get_by_role("button", name="PLAY MATCH").tap()
        court = page.get_by_role("application")
        page.wait_for_function("""() => {
          const r = document.querySelector('[role=application]').getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight;
        }""")
        if i == 1:
            page.get_by_role("button", name="Move up").tap()
        else:
            court.tap(position={"x": 36, "y": 145})
        page.get_by_role("button", name="PAUSE (P)").tap()
        page.get_by_role("button", name="RESUME →").tap()
        page.get_by_role("button", name="RESET DEMO").tap()


def run_suite() -> dict:
    report: dict = {
        "baseUrl": BASE_URL,
        "widths": [],
        "checks": {},
        "vitals": {},
        "consoleErrors": [],
        "failedRequests": [],
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        try:
            # 1. Responsive & Overflow check across all 11 widths
            for width, height in WIDTHS:
                ctx = browser.new_context(viewport={"width": width, "height": height})
                page = ctx.new_page()
                monitor(page, report)
                console_errors = report["consoleErrors"]
                failed_reqs = report["failedRequests"]

                page.goto(BASE_URL, wait_until="networkidle")
                metrics = page.evaluate(
                    r"""() => {
                      const h1 = document.querySelector('h1');
                      const h1Rect = h1 ? h1.getBoundingClientRect() : null;
                      return {
                        overflow: document.documentElement.scrollWidth > window.innerWidth,
                        scrollWidth: document.documentElement.scrollWidth,
                        innerWidth: window.innerWidth,
                        h1VisibleAboveFold: h1Rect ? h1Rect.top < window.innerHeight && h1Rect.bottom > 0 : false,
                        hasPhone: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/.test(document.body.innerText) || document.querySelectorAll('a[href^="tel:"]').length > 0,
                      };
                    }"""
                )
                assert not metrics["overflow"], f"Horizontal overflow at {width}px: {metrics}"
                assert metrics["h1VisibleAboveFold"], f"H1 not visible above fold at {width}px"
                assert page.get_by_role("application").evaluate("""court => {
                  const frame = court.getBoundingClientRect();
                  const mark = [...court.querySelectorAll('span')].find(e => e.textContent === 'CHOUBEY');
                  return mark.getBoundingClientRect().left >= frame.left;
                }"""), f"Court watermark clipped at {width}px"
                assert not metrics["hasPhone"], f"Private phone leaked at {width}px"

                assert page.evaluate('''() => [...document.querySelectorAll("h1,h2,h3")].every(e=>
                  e.getBoundingClientRect().right<=innerWidth+1 && e.scrollWidth<=e.clientWidth+1)'''), width
                assert page.evaluate("""() => {
                  const ranks = [...document.querySelectorAll('#achievements .title-echo.font-cond')];
                  const column = document.querySelector('#achievements .hard-shadow span');
                  return ranks.length > 0 && ranks.every(e =>
                    Math.abs(e.getBoundingClientRect().left - column.getBoundingClientRect().left
                      - new DOMMatrixReadOnly(getComputedStyle(e.parentElement).transform).m41) < 1);
                }"""), width
                page.screenshot(path=str(OUT_DIR / f"viewport{width}.png"), full_page=True)
                if width in (320, 1280):
                    audit(page)
                if width == 1440:
                    page.screenshot(path=str(OUT_DIR / "desktop_1440.png"), full_page=True)
                elif width == 375:
                    page.screenshot(path=str(OUT_DIR / "mobile_375.png"), full_page=True)

                report["widths"].append(
                    {
                        "width": width,
                        "height": height,
                        **metrics,
                        "consoleErrors": len(console_errors),
                        "failedRequests": len(failed_reqs),
                    }
                )
                assert not console_errors and not failed_reqs, (console_errors, failed_reqs)
                ctx.close()

            check_search_visibility(browser, report)
            check_previews(browser, report)

            # 2. Functional, accessibility, keyboard & game flows on desktop
            ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            page = ctx.new_page()

            monitor(page, report)
            # Install PerformanceObserver before navigation for LCP / CLS / FCP
            page.add_init_script(
                """
                window.__VITALS__ = { lcp: 0, cls: 0, fcp: 0 };
                new PerformanceObserver((list) => {
                  for (const entry of list.getEntries()) {
                    if (entry.entryType === 'largest-contentful-paint') {
                      window.__VITALS__.lcp = Math.max(window.__VITALS__.lcp, entry.startTime);
                    } else if (entry.entryType === 'layout-shift' && !entry.hadRecentInput) {
                      window.__VITALS__.cls += entry.value;
                    } else if (entry.entryType === 'paint' && entry.name === 'first-contentful-paint') {
                      window.__VITALS__.fcp = entry.startTime;
                    }
                  }
                }).observe({ type: 'largest-contentful-paint', buffered: true });
                try {
                  new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                      if (!entry.hadRecentInput) window.__VITALS__.cls += entry.value;
                    }
                  }).observe({ type: 'layout-shift', buffered: true });
                  new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                      if (entry.name === 'first-contentful-paint') window.__VITALS__.fcp = entry.startTime;
                    }
                  }).observe({ type: 'paint', buffered: true });
                } catch {}
                """
            )

            page.goto(BASE_URL, wait_until="networkidle")
            page.wait_for_timeout(400)
            vitals = page.evaluate(
                """() => {
                  const nav = performance.getEntriesByType('navigation')[0];
                  return {
                    ...window.__VITALS__,
                    domInteractiveMs: nav ? Math.round(nav.domInteractive) : 0,
                    loadEventEndMs: nav ? Math.round(nav.loadEventEnd) : 0,
                    scripts: performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).map(r=>[r.name,r.transferSize]),
                    domNodes: document.querySelectorAll('*').length,
                  };
                }"""
            )
            report["vitals"] = vitals

            # Desktop nav checks
            for label in ["Home", "Projects", "About", "Skills", "Achievements", "Contact"]:
                assert page.get_by_role("navigation", name="Primary").get_by_role("link", name=label, exact=True).is_visible()

            for link in page.locator('nav[aria-label="Primary"] a[href^="#"], header a[href^="#"]').all():
                assert page.locator(link.get_attribute("href")).count() == 1
            for href in ["https://github.com/Ritesh7009", "https://www.linkedin.com/in/riteshkumarchoubey/"]:
                assert page.locator(f'#contact a[href="{href}"]').first.is_visible()
            court = page.get_by_role("application")
            play = page.get_by_role("button", name="PLAY MATCH")
            assert play.bounding_box()["y"] < min(800, court.bounding_box()["y"])
            court.hover()
            assert page.get_by_text("Demo active").is_visible()
            court.click()
            page.get_by_role("button", name="RESET DEMO").click()
            assert "SPRING BOOT" in page.locator("#stack h3").inner_text().upper()
            report["checks"]["intentionalMatchStart"] = "PASS"

            # Game controls: Sound off default, switch games, pause/resume, How To Play modal + focus restore
            sound_btn = page.get_by_role("button", name="SOUND · OFF")
            assert sound_btn.get_attribute("aria-pressed") == "false"
            for g_label in ["02 SNAKE", "03 BREAKOUT", "04 DODGE", "01 PONG"]:
                page.get_by_role("button", name=g_label).click()
                assert page.get_by_role("button", name=g_label).get_attribute("aria-pressed") == "true"

            page.get_by_role("button", name="PLAY MATCH").click()
            pause_btn = page.get_by_role("button", name="PAUSE (P)")
            assert pause_btn.is_visible()
            pause_btn.click()
            assert page.get_by_role("button", name="RESUME →").is_visible()
            page.get_by_role("button", name="RESUME →").click()
            page.get_by_role("button", name="RESET DEMO").click()

            help_btn = page.get_by_role("button", name="? HOW TO PLAY")
            help_btn.click()
            help_dialog = page.get_by_role("dialog", name="How To Play")
            help_dialog.wait_for(state="visible", timeout=5000)
            page.keyboard.press("Escape")
            help_dialog.wait_for(state="hidden", timeout=5000)
            focused_id_or_text = page.evaluate("() => document.activeElement?.textContent?.trim()")
            assert focused_id_or_text == "? HOW TO PLAY", f"Focus not restored to helpBtn: {focused_id_or_text}"
            report["checks"]["gamesAndHelpModal"] = "PASS"

            check_games(page, report)

            # Project section: verify 5 featured, images loaded, Case Study modal keyboard & Escape
            work_text = page.locator("#work").inner_text()
            for name in ["MandiSaathi", "NetaWatch", "KisanSarthi", "RepoSentry AI", "NICSYS Tea", "ShopAura"]:
                assert name.upper() in work_text.upper(), f"Missing project {name}"

            img_ok = page.evaluate(
                """() => {
                  const img = document.querySelector('#work img');
                  return img ? img.complete && img.naturalWidth > 0 : false;
                }"""
            )
            assert img_ok, "Featured project image failed to load"

            page.get_by_role("button", name="FULL CASE STUDY →").click()
            case_dialog = page.get_by_role("dialog", name="MandiSaathi")
            case_dialog.wait_for(state="visible", timeout=5000)
            page.keyboard.press("Shift+Tab")
            assert case_dialog.evaluate("e=>e.contains(document.activeElement)")
            page.keyboard.press("Escape")
            case_dialog.wait_for(state="hidden", timeout=5000)
            assert page.evaluate("document.activeElement.textContent.includes('FULL CASE STUDY')")
            triggers = page.locator('#work article').get_by_role('button', name='CASE STUDY').all()
            assert len(triggers) == 6
            for trigger in triggers:
                trigger.click()
                dialog = page.get_by_role('dialog')
                dialog.wait_for()
                if dialog.locator('img').count():
                    dialog.locator('img').evaluate('img=>img.decode()')
                for link in dialog.get_by_role('link').all():
                    assert link.get_attribute('href').startswith('https://')
                page.get_by_role('button', name='CLOSE CASE STUDY', exact=True).click()
                assert trigger.evaluate('e=>document.activeElement===e')
            page.get_by_role('button', name='LANGUAGES', exact=True).click()
            page.locator('#stack').get_by_role('button', name='Java', exact=True).click()
            page.locator('#stack h3').filter(has_text='Java').first.wait_for()
            report["checks"]["projectsAndCaseStudyModal"] = "PASS"

            with page.expect_download() as download:
                page.get_by_role("link", name="Download Resume ↓", exact=True).first.click()
            assert download.value.path().read_bytes().startswith(b'%PDF')
            # Resume download check
            res = ctx.request.get(f"{BASE_URL}/Ritesh_Choubey_Resume.pdf")
            assert res.status == 200, f"Resume PDF status {res.status}"
            assert res.body()[:4] == b"%PDF", "Resume download is not a valid PDF"
            report["checks"]["resumeDownload"] = "PASS"

            # Accessibility basics: single h1, main landmark, no unlabeled inputs, image alt texts
            a11y = page.evaluate(
                """() => {
                  const h1s = document.querySelectorAll('h1').length;
                  const mains = document.querySelectorAll('main').length;
                  const imgsWithoutAlt = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt') || i.alt.trim() === '').length;
                  const inputsWithoutLabel = [...document.querySelectorAll('input, textarea')].filter((el) => {
                    if (el.tabIndex === -1) return false;
                    const id = el.id;
                    const hasFor = id && document.querySelector(`label[for="${id}"]`);
                    return !hasFor && !el.getAttribute('aria-label');
                  }).length;
                  return { h1s, mains, imgsWithoutAlt, inputsWithoutLabel };
                }"""
            )
            assert a11y["h1s"] == 1 and a11y["mains"] == 1
            assert a11y["imgsWithoutAlt"] == 0 and a11y["inputsWithoutLabel"] == 0
            report["checks"]["accessibilityStructure"] = "PASS"

            # Contact form success against real API
            unique_msg = f"Playwright verification message {int(time.time())}\n\nनमस्ते"
            page.get_by_label("YOUR NAME").fill("Playwright Verifier")
            page.get_by_label("YOUR EMAIL").fill("verifier@example.com")
            page.get_by_label("MESSAGE", exact=True).fill(unique_msg)
            page.get_by_role("button", name="PRESS START — SEND MESSAGE").click()
            page.get_by_text("MESSAGE RECEIVED — GAME CLEAR").wait_for(timeout=5000)
            report["checks"]["contactFormSuccess"] = "PASS"
            saved = page.evaluate('''async () => {
              const response = await fetch('/api/scores', {method:'POST',
                headers:{'Content-Type':'application/json'},
                body:JSON.stringify({name:'BROWSER',score:40,game:'snake'})});
              return response.status;
            }''')
            assert saved == 201
            scores = page.locator("#scores")
            scores.get_by_role("button", name="SNAKE", exact=True).click()
            scores.get_by_text("BROWSER").wait_for()
            for label in ["SNAKE", "DODGE", "PONG", "BREAKOUT", "OVERALL"]:
                scores.get_by_role("button", name=label, exact=True).click()
            scores.get_by_text("100.00%", exact=False).first.wait_for()
            scores.get_by_role("button", name="PONG", exact=True).click()
            scores.get_by_text("RESTART").wait_for()
            page.get_by_role("link", name="Back to Arcade").click()
            page.wait_for_function("window.scrollY < 5")
            ctx.close()

            # 3. Mobile navigation & offline API fallback check
            m_ctx = browser.new_context(viewport={"width": 375, "height": 812}, has_touch=True, reduced_motion="reduce")
            m_page = m_ctx.new_page()
            intentional_aborts = monitor(m_page, report, offline=True)
            m_page.goto(BASE_URL, wait_until="domcontentloaded")
            m_page.get_by_role("button", name="Retry").wait_for()
            assert "MANDISAATHI" in m_page.locator("#work").inner_text().upper()
            assert "Leaderboard API unavailable in offline mode" in m_page.locator("#scores").inner_text()
            m_page.get_by_role("button", name="Open navigation menu").click()
            assert m_page.locator("#mobile-nav-menu").is_visible()
            m_page.keyboard.press("Escape")
            assert not m_page.locator("#mobile-nav-menu").is_visible()
            report["checks"]["mobileNavAndOfflineFallback"] = "PASS"
            m_page.unroute("**/api/**")
            intentional_aborts.clear()
            m_page.get_by_role("button", name="Retry").click()
            m_page.locator("#scores").get_by_text("RESTART").wait_for()
            m_page.get_by_role("button", name="Open navigation menu").tap()
            m_page.locator("#mobile-nav-menu").get_by_text("Projects").tap()
            m_page.wait_for_url("**/#work")
            m_page.get_by_role("button", name="FULL CASE STUDY →").tap()
            assert m_page.get_by_role("dialog").evaluate("e=>e.scrollWidth<=e.clientWidth && e.offsetHeight<=innerHeight")
            m_page.keyboard.press("Escape")
            m_page.get_by_role("button", name="Postman", exact=True).tap()
            m_page.wait_for_function("""() => {
              const title = document.querySelector('#stack h3');
              return title.textContent === 'Postman' && title.getBoundingClientRect().top >= 0;
            }""")
            mobile_checks(m_page)
            report["checks"]["mobileControlsOfflineRetry"] = "PASS"
            m_ctx.close()
            assert not report["consoleErrors"] and not report["failedRequests"], report

        except Exception:
            (OUT_DIR / 'diagnostics.json').write_text(json.dumps(report, indent=2))
            for context in browser.contexts:
                for current in context.pages:
                    current.screenshot(path=str(OUT_DIR / 'failure.png'), timeout=5000)
            raise
        browser.close()

    return report


if __name__ == "__main__":
    result = run_suite()
    print(json.dumps(result, indent=2))
