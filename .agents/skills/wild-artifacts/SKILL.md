---
name: wild-artifacts
description: Especialista do Sistema de Artefatos e Relíquias de Wild Waters (Filgaia). Use para adicionar, alterar ou balancear artefatos ativos/passivos, slots das varas, efeitos de luz/VFX na linha e molinete, e efeitos sonoros em data.js, systems.js, audio.js e game.js.
---
# Especialista de Artefatos & Relíquias — Wild Waters • Filgaia

## Arquitetura Declarativa (Data-Driven)
Todos os artefatos são definidos no catálogo `ARTIFACTS` em `prototype/data.js`:
- `id`, `name`, `short`, `icon`, `kind` (`'active'` | `'passive'`), `desc`
- Para `'active'`: `cooldown`, `chargeStep`, `stunDur`, `tensionDrop`
- Para `'passive'`: `passiveMods` (ex.: `tensionMult`, `sonarRadiusBonus`, `graceBonus`, `rareAttractMult`)
- `vfx`: `{ color, lineTint, reelGlow, stunTint, burstColor, flashColor, jitter }`
- `sfx`: `{ chargeBaseFreq, chargeWave, dischargeStartFreq, dischargeEndFreq, dischargeWave }`
- `spawn`: `{ biome, pos, sonarLabel, interactPrompt }`

## Slots e Atalhos por Vara
- Capacidade fixa em `RODS` (`artifactSlots`): `bamboo: 0`, `filgaia: 1`, `steam: 2`, `rune: 3`.
- Atalhos de ativação na batalha (`FIGHTING`):
  - **Slot 1:** `[E]`
  - **Slot 2:** `[R]`
  - **Slot 3:** `[T]`
  - Clique direto no botão do slot no HUD (`#fightArtifactBox`).

## Checklist para Adicionar ou Alterar um Artefato
1. Registrar/editar a entrada em `ARTIFACTS` (`prototype/data.js`) com `vfx`, `sfx` e `passiveMods`/efeitos ativos.
2. Se houver spawn explorável, configurar `spawn` (posição + bioma) e integrar ao Sonar (`F`) e `triggerInteraction`.
3. Se houver SFX customizado, ajustar os parâmetros em `sfx` ou adicionar cue dedicado em `prototype/audio.js`.
4. Garantir leitura dinâmica em `renderArkRodManager`, `updateBattleArtifactHUD`, `drawFishingLine` e `FIGHTING` sem hardcode por ID único.
5. Validar com `node --check prototype/*.js` e `python3 .agents/skills/wild-qa/scripts/smoke_webgl.py`.
