# Arquitetura & Módulos — Wild Waters • Filgaia

> Guia oficial da arquitetura híbrida **Vite + TypeScript (`src/`)** com migração gradual dos módulos legados (`prototype/*.js`) e contratos compartilhados via `window.WildApp`.

---

## 1. Visão Geral da Estrutura

O projeto utiliza **Vite 6 + TypeScript (`strict: true` em `src/` e `tests/`) + Vitest** mantendo compatibilidade com os módulos legados de `prototype/*.js` durante a migração incremental.

```text
index.html                  # Shell HTML e entrada <script type="module" src="/src/main.ts">
src/
  main.ts                   # Ordem de carregamento: prototype/* + registerModules + initDebugTools
  types/                    # Interfaces compartilhadas (GameState, Species, RewardSkinDef, WildDebugApi)
  core/                     # mathUtils, timeWeather, camera, registerModules
  data/                     # biomeRegistry, interactRegistry, eventBus (orientado a dados)
  debug/                    # Painel Debug F9 + presets via URL (?debug=1&biome=...)
  physics/                  # waterSim (perfis de isca, vórtice Rankine, catenária, clampDt)
  fishing/                  # battleMath (rodadas, janela de reação, intervalos, distância-alvo)
  world/                    # wildlife, bossOctopus, waterFieldFx, hotspotLegendary
  render/                   # webglHelpers (drawMesh, drawFish3D, drawRodLine) + textures/heroSkins
  ui/                       # overlays, modalShell, hudController, bestiaryModal
  audio/                    # bossAudio, fishSignatures
tests/                      # Suíte Vitest (data, core, audioTextures, registries, physics, fishing, camera)
prototype/                  # Módulos legados (em migração gradual para src/)
```

---

## 2. Comandos de Desenvolvimento e QA

| Comando | Finalidade |
| :--- | :--- |
| `npm run dev` | Servidor de desenvolvimento Vite (`localhost:5173`) |
| `npm run build` | Bundle de produção em `dist/` (com sourcemaps) |
| `npm run preview` | Preview do build em `localhost:4173` |
| `npm run typecheck` | Verificação estrita TypeScript (`tsc --noEmit`) |
| `npm test` | Testes unitários Vitest (`tests/*.test.ts`) |
| `npm run check:legacy` | `node --check` em todos os `prototype/*.js` |
| `python3 .agents/skills/wild-qa/scripts/smoke_webgl.py --url http://localhost:4173` | Smoke test WebGL/Playwright em `vite preview` |

---

## 3. Contratos de Namespace (`window.WildApp`)

* `WildApp.Core`: `mathUtils`, `timeWeather`, `camera` (`getCameraPose`, `getCamRay`, `raySphere`, `raycastWater`).
* `WildApp.WorldSystems`: `wildlife`, `bossOctopus`, `waterFieldFx`, `hotspotLegendary`.
* `WildApp.Render`: `drawMesh`, `drawFish3D`, `drawRodLine`.
* `WildApp.UI`: `overlays`, `modalShell`, `hudController`, `bestiaryModal`.
* `WildApp.Registries`: `BIOME_REGISTRY`, `getBiomeDef`, `isBoatNavigationBiome`, `resolveInteractPrompt`, `gameEvents`.
* `WildApp.PhysicsMods` & `WildApp.FishingMods`: núcleos matemáticos tipados consumidos por `physics.js` e `fishing.js`.
* `WildApp.AudioMods` & `WildApp.TextureMods`: `bossAudio`, `fishSignatures`, `heroSkins`.
* `WildApp.Debug`: fachada de inspeção e QA preservada para testes Playwright e Painel `F9`.

---

## 4. Invariantes do Projeto

1. **Mecânica de pesca preservada:** técnicas `W/A/S/D`, barra **SINC**, progressão até o nível 4 e combate multi-rodada.
2. **Batalha limpa sem poluição textual:** durante `FIGHTING`, feedback visual e sonoro sem popups de texto.
3. **Vitrine de captura (Showcase):** poses proporcionais ao tamanho em cm, recordes e metas `Mín`/`Máx` (`🏅 Selos`).
4. **Identidade artística *Wild Arms*:** estética *Rusty Fantasy* e anatomia 3D distinta por espécie.
5. **Entrega contínua no Git:** toda alteração validada (`check:legacy`, `typecheck`, `test`, `build`, `smoke_webgl`) é commitada e enviada para `origin/main`.
