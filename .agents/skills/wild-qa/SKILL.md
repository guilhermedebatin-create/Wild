---
name: wild-qa
description: >-
  Suite de QA automatizado para Wild Waters • Filgaia. Use após alterações em prototype/*.js, shaders, texturas ou index.html para rodar checagem de sintaxe, smoke test WebGL em Chromium/SwiftShader, auditoria das 27 espécies 3D e captura de screenshots em Aquarela WA3 e PS1 Clássico.
---

# QA Automatizado — Wild Waters • Filgaia

Use esta skill sempre que precisar validar o jogo completo sem criar scripts temporários do zero.

## Passos de Validação

1. **Checagem rápida de sintaxe JS:**
   ```bash
   for f in prototype/*.js; do node --check "$f" || exit 1; done
   ```

2. **Smoke Test WebGL + Auditoria (headless Chromium/SwiftShader):**
   ```bash
   python3 .agents/skills/wild-qa/scripts/smoke_webgl.py
   ```
   - Verifica `0` erros de página (`pageerror`) e `0` erros WebGL no console.
   - Confirma carregamento das 27 espécies, áudio (`playFishSignature`), alternância dos 3 modos visuais (`HD_RETRO`, `PS1_CLASSIC`, `CLEAN_HD`) e rotação 3D na vitrine (`KeyD`).

3. **Validação Visual com Screenshots (opcional / para mudanças gráficas):**
   ```bash
   python3 .agents/skills/wild-qa/scripts/smoke_webgl.py --screenshots --out-dir /tmp/wild_qa
   ```
   Gera `qa_01_camp.png`, `qa_02_pier_water.png`, `qa_03_showcase_wa3.png` e `qa_04_ps1_classic.png` no diretório indicado (sem sujar o repositório).
