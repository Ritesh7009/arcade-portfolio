import json
import os
import sys
import tempfile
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

        # 1. Responsive & Overflow check across all 11 widths
        for width, height in WIDTHS:
            ctx = browser.new_context(viewport={"width": width, "height": height})
            page = ctx.new_page()
            console_errors = []
            failed_reqs = []
            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )
            page.on(
                "requestfailed",
                lambda req: failed_reqs.append(f"{req.method} {req.url}: {req.failure}"),
            )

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
            assert not metrics["hasPhone"], f"Private phone leaked at {width}px"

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
            report["consoleErrors"].extend(console_errors)
            report["failedRequests"].extend(failed_reqs)
            ctx.close()

        # 2. Functional, accessibility, keyboard & game flows on desktop
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()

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
                domNodes: document.querySelectorAll('*').length,
              };
            }"""
        )
        report["vitals"] = vitals

        # Desktop nav checks
        for label in ["Home", "Projects", "About", "Skills", "Achievements", "Contact"]:
            assert page.get_by_role("navigation", name="Primary").get_by_role("link", name=label, exact=True).is_visible()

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
        page.keyboard.press("Escape")
        case_dialog.wait_for(state="hidden", timeout=5000)
        report["checks"]["projectsAndCaseStudyModal"] = "PASS"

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
        unique_msg = f"Playwright verification message {int(time.time())}"
        page.get_by_label("YOUR NAME").fill("Playwright Verifier")
        page.get_by_label("YOUR EMAIL").fill("verifier@example.com")
        page.get_by_label("MESSAGE", exact=True).fill(unique_msg)
        page.get_by_role("button", name="PRESS START — SEND MESSAGE").click()
        page.get_by_text("MESSAGE RECEIVED — GAME CLEAR").wait_for(timeout=5000)
        report["checks"]["contactFormSuccess"] = "PASS"
        ctx.close()

        # 3. Mobile navigation & offline API fallback check
        m_ctx = browser.new_context(viewport={"width": 375, "height": 812})
        m_page = m_ctx.new_page()
        m_page.route("**/api/**", lambda route: route.abort())
        m_page.goto(BASE_URL, wait_until="domcontentloaded")
        m_page.wait_for_timeout(400)
        assert "MANDISAATHI" in m_page.locator("#work").inner_text().upper()
        assert "Leaderboard API unavailable in offline mode" in m_page.locator("#scores").inner_text()
        m_page.get_by_role("button", name="Open navigation menu").click()
        assert m_page.locator("#mobile-nav-menu").is_visible()
        m_page.keyboard.press("Escape")
        assert not m_page.locator("#mobile-nav-menu").is_visible()
        report["checks"]["mobileNavAndOfflineFallback"] = "PASS"
        m_ctx.close()

        browser.close()

    return report


if __name__ == "__main__":
    result = run_suite()
    print(json.dumps(result, indent=2))
