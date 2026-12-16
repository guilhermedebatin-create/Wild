# Arquitetura & Time de Agentes Especialistas — Wild Waters • Filgaia

> Guia oficial de modularização, contratos de interface (`window.WildApp`) e divisão de responsabilidades entre o **Diretor Macro** e os **5 Especialistas sob demanda**.

---

## 1. Modelo de Governança (Diretor Macro + 5 Especialistas)

O projeto opera com **1 Diretor Macro** (conversa principal) e **5 Especialistas sob demanda** persistidos como Skills (`wild-audio`, `wild-graphics`, `wild-physics`, `wild-fishing`, `wild-systems`).

* **Ativação sob demanda:** especialistas são acionados apenas quando a tarefa envolve seu domínio (normalmente 1–2 por entrega, ou até 3–4 em paralelo em grandes marcos como o **Mundo 2 — Gruta Celestial**). Especialistas inativos têm custo zero.
* **Propriedade exclusiva de arquivos:** dois agentes nunca editam o mesmo arquivo na mesma rodada. Quando um especialista precisa de algo em outro domínio (ex.: Pesca precisa de um novo SFX ou sprite), ele especifica o contrato e o **Diretor Macro** delega ao especialista dono.
* **Portão de qualidade:** somente o Diretor Macro integra mudanças no orquestrador, roda `node --check prototype/*.js` + suíte Playwright E2E completa e faz `git commit` / `git push`.

### Matriz de Responsabilidades

| Papel | Skill / ID | Arquivos Sob Propriedade Exclusiva | Escopo Principal |
| :--- | :--- | :--- | :--- |
| **Diretor Macro** | *(Thread Principal)* | `index.html`, `prototype/game.js`, `ARCHITECTURE.md`, `HANDOFF.md` | Visão do GDD, roteiro de mundos (1 → 2 → 3), orquestração do loop/câmera/inputs, contratos entre módulos, QA E2E e Git. |
| **1. Som** | `wild-audio` | `prototype/audio.js`, `assets/audio/*` | Música dinâmica (Dia/Entardecer/Noite/Amanhecer, Batalha), SFX, amostras CC0, vozes aleatórias do Ark, áudio espacial (fogueira, balde, cachoeira, caverna) e mixer. |
| **2. Gráficos** | `wild-graphics` | `prototype/textures.js`, `prototype/shaders.js`, `prototype/world3d.js`, `prototype/styles.css` | Direção artística *Wild Arms 2* ("Rusty Fantasy"), sprites & relevo 3D (herói, espécies, NPCs, iscas), shaders PS1/HD-Retrô, geometria 3D de biomas e estilos CSS anti-estouro. |
| **3. Física** | `wild-physics` | `prototype/physics.js` *(Fase 2+)* | Colisões (`WALK_RECTS`, obstáculos, barco, rio), altura de terreno, balística de arremesso, correnteza/corredeira, flutuabilidade/arrasto da boia/isca, catenária da linha, hidrodinâmica do barco e campos radiais (ex.: redemoinho do Mundo 2). |
| **4. Pesca** | `wild-fishing` | `prototype/fishing.js` *(Fase 2+)* | Ciclo completo do lançamento à captura: mira, atração, comportamento pré-fisgada (`APPROACH`/`INVESTIGATE`/`TOUCH`/`FAKE_BITE`/`ATTACK`), técnicas `W/A/S/D` + **SINC** (4 níveis), briga multi-rodada, saltos/mergulhos/críticos, sonar, rolagem de tamanho e vitrine de captura. |
| **5. História & Sistemas** | `wild-systems` | `prototype/data.js`, `prototype/systems.js` *(Fase 2+)* | Catálogos (`SPECIES`, `RODS`, `LURES`, `BIOMES`, `STORY_CONTRACTS`, `PAST_FRAGMENTS`), campanha, NPCs (Ark, Vesper), loja sequencial, pistas (3+3+3+1), estaleiro de 10 estágios, fogueira/receitas, bestiário/recordes, mapa de expedição e persistência (`wild_waters_save_v1`). |

---

## 2. Arquitetura Técnica e Ordem de Carregamento

O protótipo **não utiliza bundler** e deve permanecer **100% funcional tanto via `file://` quanto via HTTPS / GitHub Pages**, usando IIFEs anexadas ao namespace global `window.WildApp`.

### Ordem Determinística de Scripts (`index.html` — alvo da Fase 2)

```html
<script defer src="prototype/audio.js"></script>     <!-- window.WildApp.Audio -->
<script defer src="prototype/shaders.js"></script>   <!-- window.WildApp.Gfx (Math3D + shaders) -->
<script defer src="prototype/textures.js"></script>  <!-- window.WildApp.Textures -->
<script defer src="prototype/world3d.js"></script>   <!-- window.WildApp.World3D -->
<script defer src="prototype/data.js"></script>      <!-- window.WildApp.Data (Fase 2) -->
<script defer src="prototype/physics.js"></script>   <!-- window.WildApp.Physics (Fase 2) -->
<script defer src="prototype/systems.js"></script>   <!-- window.WildApp.Systems (Fase 2) -->
<script defer src="prototype/fishing.js"></script>   <!-- window.WildApp.Fishing (Fase 2) -->
<script defer src="prototype/game.js"></script>      <!-- Orquestrador + window.WildApp.game + Debug -->
```

### Contratos de Namespace (`window.WildApp`)

* `WildApp.Audio`: API de síntese, samples CC0, `setBattleMusic`, `playRobotTalk`, `updateSpatialAmbience`, `getVolumes`, `getAudioState`.
* `WildApp.Gfx`: `Math3D`, compilação de shaders WebGL1 PS1/HD-Retrô e uniforms (`uWaterMode`, `uFog`, `uSnap`).
* `WildApp.Textures`: geradores de sprites pixel-art (`createTextures`) e cache de relevo 3D (`heroRelief`, ícones de espécies/varas/iscas).
* `WildApp.World3D`: construtores de geometria 3D (`createWorld`) para Área 1.0 (Cânion), Área 1.1 (Santuário do Sino Afogado), Estaleiro e futuros biomas.
* `WildApp.Data` *(Fase 2)*: constantes e tabelas somente-leitura consumidas por todos os sistemas.
* `WildApp.Physics` *(Fase 2)*: funções puras de colisão, terreno, navegação, balística e (Fase 3) simulação de correnteza, flutuabilidade, linha e barco.
* `WildApp.Systems` *(Fase 2)*: estado de progressão, campanha, NPCs, economia, bestiário, modais e save/load.
* `WildApp.Fishing` *(Fase 2)*: ciclo de pesca, IA de aproximação, técnicas `W/A/S/D` + SINC, combate e showcase.
* `WildApp.game` & `WildApp.Debug`: estado central e fachada de inspeção/testes E2E (nunca quebrar assinaturas existentes).

---

## 3. Invariantes Inegociáveis do Projeto

Todo especialista deve respeitar estritamente:

1. **Mecânica de pesca preservada:** jamais substituir ou duplicar o sistema de técnicas `W/A/S/D`, barra **SINC**, progressão até o nível 4 ou quantidade de técnicas por raridade (`COMUM`, `RARO`, `ÚNICO`, `LENDÁRIO`).
2. **Batalha limpa sem poluição textual:** durante `FIGHTING`, não exibir mensagens de texto flutuantes; o feedback é visual (pose do herói, tensão, vara 3D, flechas/retícula) e sonoro.
3. **Vitrine de captura (Showcase):** 3 poses baseadas no tamanho real em cm (uma mão / duas mãos / gigante ao lado), persistência de recordes por espécie, saída somente por confirmação do jogador.
4. **Identidade artística *Wild Arms 2*:** estética *Rusty Fantasy* (arenito, turquesa, índigo PS1, latão/cobre, runas luminosas), criaturas originais com anatomia distinta (nunca recolor genérico).
5. **Compatibilidade `file://` e zero dependências npm:** JavaScript vanilla em `prototype/`, sem imports ESM obrigatórios que bloqueiem abertura direta via `file://`.
6. **Persistência retrocompatível:** novas propriedades em `wild_waters_save_v1` devem sempre ter fallback seguro para saves antigos.
7. **Higiene de Git:** nunca commitar `.agents/` nem arquivos temporários de `scratch/`.

---

## 4. Roadmap de Fases Arquiteturais

* **Fase 1 (Concluída):** criação deste `ARCHITECTURE.md` e registro das 5 Skills persistentes (`wild-audio`, `wild-graphics`, `wild-physics`, `wild-fishing`, `wild-systems`).
* **Fase 2 (Concluída):** extração modular segura de `prototype/game.js` → `data.js`, `physics.js`, `systems.js`, `fishing.js`, validada via `file://` e nos **24 cenários E2E (0 a 23)** com zero regressões.
* **Fase 3 (Concluída):** primeira entrega real de **Física do Jogo** (`wild-physics`) em `prototype/physics.js` — correnteza da cachoeira + campo de vórtice Rankine pronto para o redemoinho do Mundo 2, flutuabilidade/arrasto por isca com trava de deriva `0` durante `SINC`, catenária dinâmica da linha e hidrodinâmica anisotrópica do barco, validada nos **25 cenários E2E (0 a 24)**.
