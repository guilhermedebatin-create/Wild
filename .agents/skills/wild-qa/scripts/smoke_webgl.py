#!/usr/bin/env python3
import argparse
import os
import sys
from playwright.sync_api import sync_playwright


def main():
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
    default_url = "file://" + os.path.join(repo_root, "index.html")

    parser = argparse.ArgumentParser(description="Wild Waters • Filgaia WebGL Smoke & Visual QA")
    parser.add_argument("--url", default=default_url, help="Target index.html URL or file:// URI")
    parser.add_argument("--screenshots", action="store_true", help="Save verification screenshots")
    parser.add_argument("--out-dir", default="/tmp/wild_qa", help="Directory for QA screenshots")
    args = parser.parse_args()

    if args.screenshots:
        os.makedirs(args.out_dir, exist_ok=True)

    errors = []
    console_errs = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "console",
            lambda m: console_errs.append((m.type, m.text))
            if m.type in ("error", "warning") and "AudioContext" not in m.text
            else None,
        )

        page.goto(args.url, wait_until="load")
        page.wait_for_timeout(1200)
        page.keyboard.press("Space")
        page.evaluate("() => { if (window.WildApp.Debug.game.titleScreen && window.WildApp.Debug.startGameFromTitle) window.WildApp.Debug.startGameFromTitle(); }")
        page.wait_for_function("() => window.WildApp && window.WildApp.Debug && !window.WildApp.Debug.game.titleScreen", timeout=10000)

        audit = page.evaluate("""() => {
          const dbg = window.WildApp && window.WildApp.Debug;
          if (!dbg || !dbg.game || !Array.isArray(dbg.SPECIES)) return { ok: false, reason: 'Debug API missing' };
          const g = dbg.game;
          const bad = dbg.SPECIES.filter(s => !s || !s.id || !s.name).map(s => s && s.id);
          return {
            ok: dbg.SPECIES.length === 27 && bad.length === 0,
            speciesCount: dbg.SPECIES.length,
            bad,
            hasAudioFn: Boolean(window.WildApp.Audio && typeof window.WildApp.Audio.playFishSignature === 'function'),
            gfxMode: g.gfxMode,
            hasSetFilter: Boolean(window.WildApp.Textures)
          };
        }""")
        print("Audit:", audit)
        if not audit.get("ok") or not audit.get("hasAudioFn"):
            print("FAIL: Species or audio audit failed", file=sys.stderr)
            browser.close()
            return 1

        if args.screenshots:
            page.evaluate("() => { const g = window.WildApp.Debug.game; g.timePhase = 'DAY'; g.lightSnap = true; }")
            page.wait_for_timeout(500)
            page.screenshot(path=os.path.join(args.out_dir, "qa_01_camp.png"))

            page.evaluate("""() => {
              const g = window.WildApp.Debug.game;
              g.player.x = 0.0; g.player.y = 0.24; g.player.z = 1.2; g.player.faceDir = 'FRONT'; g.rodEquipped = false;
            }""")
            page.wait_for_timeout(1400)
            page.screenshot(path=os.path.join(args.out_dir, "qa_02_pier_water.png"))

        # Test showcase state + 3D inspectYaw keyboard rotation
        page.evaluate("""() => {
          const dbg = window.WildApp.Debug;
          const g = dbg.game;
          const sp = dbg.SPECIES.find(s => s.id === 'leviata_fenda');
          g.player.x = -1.6; g.player.y = 0.24; g.player.z = 0.0; g.rodEquipped = true;
          g.state = 'SHOWCASE';
          g.showcase = {
            active: true, sp,
            catchData: { sp, cm: 270, kg: sp.baseKg * 1.5, grade: 'Troféu 👑', val: sp.val },
            rec: { isNew: true, isRecord: false, maxCm: 270 },
            xpGain: 120, poseTier: 'GIANT', timer: 0, elapsed: 1.0,
            camYaw: 0.44, inspectYaw: -0.4, inspectPitch: 0.06,
            thrashCooldown: 0.2, thrashTimer: 0.3, wasFpMode: false
          };
        }""")
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        if args.screenshots:
            page.screenshot(path=os.path.join(args.out_dir, "qa_03_showcase_wa3.png"))

        yaw0 = page.evaluate("() => window.WildApp.Debug.game.showcase.inspectYaw")
        page.keyboard.down("KeyD")
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))")
        page.keyboard.up("KeyD")
        yaw1 = page.evaluate("() => window.WildApp.Debug.game.showcase.inspectYaw")
        print(f"Showcase KeyD inspectYaw: {yaw0} -> {yaw1}")
        if abs(yaw1 - yaw0) < 0.01:
            print("FAIL: Showcase 3D rotation did not respond to KeyD", file=sys.stderr)
            browser.close()
            return 1

        # Cycle visual modes: HD_RETRO -> PS1_CLASSIC -> CLEAN_HD -> HD_RETRO
        modes = []
        for _ in range(3):
            page.click("#btnPs1")
            page.wait_for_timeout(250)
            m = page.evaluate("() => window.WildApp.Debug.game.gfxMode")
            modes.append(m)
            if m == "PS1_CLASSIC" and args.screenshots:
                page.wait_for_timeout(300)
                page.screenshot(path=os.path.join(args.out_dir, "qa_04_ps1_classic.png"))
        print("Visual mode cycle:", modes)
        if modes != ["PS1_CLASSIC", "CLEAN_HD", "HD_RETRO"]:
            print(f"FAIL: Unexpected gfxMode cycle: {modes}", file=sys.stderr)
            browser.close()
            return 1

        browser.close()

    print("Page errors:", errors)
    print("Console warnings/errors:", console_errs)
    if errors or console_errs:
        return 1
    print("WILD_QA_OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
