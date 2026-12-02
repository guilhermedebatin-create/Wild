# Wild Waters — Filgaia Canyon (Protótipo 3D + GDD)

Jogo mobile de pesca em desenvolvimento para **Android & iOS (Unity URP)**, inspirado na mecânica tátil de *Breath of Fire IV* e na estética *"Rusty Fantasy"* (Velho Oeste + Anime anos 90 + PS1 3D) de *Wild Arms 2*.

---

## 📁 Estrutura do Repositório

```text
Wild/
├── GDD.md                 # Documento completo de Design do Jogo
├── index.html             # Protótipo 3D jogável (pronto para GitHub Pages / Netlify / Cloudflare)
├── prototype/             # Módulos separados do protótipo 3D (fácil manutenção!)
│   ├── styles.css         # Estilos responsivos, HUD limpo, barras verticais paralelas e modais
│   ├── audio.js           # Áudio procedural (cachoeira, chuva/vento, sonar, ritmo, briga e violão western)
│   ├── shaders.js         # Shaders WebGL PS1 (vertex snapping, dithering, água animada e neblina)
│   ├── textures.js        # Texturas pixeladas, silhuetas de peixes lendários e sprites multi-pose
│   ├── world3d.js         # Malhas 3D do cânion, ruínas antigas, alavanca e Golem da Cachoeira
│   └── game.js            # Loop principal, sonar local, técnicas no ritmo, chefes lendários, bestiário e save
├── UnityProject/          # Pasta reservada para o projeto oficial na Unity (Android & iOS)
└── .gitignore             # Ignora pastas temporárias da Unity (Library/, Temp/, Builds/, etc.)
```

## ✨ Recursos Implementados no Protótipo Web

* **Evento Interativo — Golem da Cachoeira:** Acerte a alavanca antiga próxima à cachoeira com a isca para abrir o mecanismo subterrâneo, despertar o Golem ancestral e liberar o Poço da Cachoeira.
* **Sistema Rítmico Estilo *Breath of Fire IV* (`TECH 0 → TECH 4 ★`):** Cadência precisa com barras verticais paralelas de **Tensão (`TENS`)** e **Sincronia (`SINC`)**, sonar local por região da água, 4 classes de iscas (`Popper`, `Minnow`, `Jigger`, `Colher Rúnica`) e câmera lenta na fisgada.
* **Habitats, Clima e Exploração:** Peixes normais no canal central e lendários em zonas exclusivas (com silhueta distinta, câmera de chefe e ataques especiais), cardumes de bolhas dinâmicos, clima (`Limpo`/`Vento`/`Chuva`), ciclo Dia/Noite, encomendas no Golem-Mercador R-02, Bestiário, Menu centralizado, apresentação do peixe na mão do personagem com card lateral minimalista e salvamento automático em `localStorage`.

---

## 🌐 Como Acessar de Outro Computador (Nuvem)

### Opção 1: Sincronizar o Projeto Completo (Código + GDD + Unity) via GitHub
1. Crie um repositório **privado** (ou público) no [GitHub](https://github.com/new).
2. No terminal dentro desta pasta (`c:\Users\Domus\Desktop\Wild`), execute:
   ```bash
   git add .
   git commit -m "Protótipo 3D Wild Waters: Golem da Cachoeira, ritmo BoF4, lendários e HUD atualizado"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/wild-waters.git
   git push -u origin main
   ```
3. Em qualquer outro computador, basta rodar:
   ```bash
   git clone https://github.com/SEU_USUARIO/wild-waters.git
   ```

### Opção 2: Jogar o Protótipo 3D por um Link na Web (Grátis)
Como `index.html` e `prototype/` não dependem de servidor backend nem de CDNs externos:
* **GitHub Pages:** No seu repositório do GitHub, vá em **Settings → Pages → Branch: `main` (`/root`) → Save**. Em ~1 minuto você terá um link jogável no navegador de qualquer PC ou celular!
* **Netlify / Cloudflare Pages:** Basta arrastar a pasta `Wild` (excluindo `UnityProject` quando existir) no painel web para gerar um link instantâneo.

---

## 🎮 Controles do Protótipo Web
* **Mirar e Arremessar:** Clique/toque e segure **direto na água** (ou use `Espaço` / `ARREMESSAR`). Solte quando o medidor estiver na faixa **🟢 Verde**! Arraste no cenário para girar a câmera.
* **Técnicas no Ritmo (Antes da fisgada):** Execute os comandos na janela verde da barra vertical **`SINC`** (`A ↔ D` Twitching, `W → W` Pulo Duplo, `S → S` Queda Funda ou toques em `Espaço` Stop & Go) ou deslize no controle esquerdo (`SWIPE/VARA`).
* **Relançar Isca:** `R` ou botão **`Relançar (R)`** recolhe e libera um novo arremesso imediato.
* **Trocar Isca / Menu / Bestiário:** `L` ou `1-4` troca a isca equipada • `M` (ou botão **`MENU`** ao lado de `ARREMESSAR`) abre moedas, balde, encomenda e atalhos • `B` abre o **Bestiário**.
* **Explorar Acampamento:** `Q` (ou **`Guardar Vara`**) alterna para caminhada (`WASD` / clique no chão) e `E` (ou clique no **Golem-Mercador R-02** / **Fogueira**) abre a loja de upgrades ou descansa para trocar Dia/Noite.
* **Fisgar & Briga:** Quando aparecer **`! MORDEU!`**, aperte **`FISGAR!`** (`Espaço`).
  * **🟢 Peixe calmo:** Segure **`PUXAR!`** (`Espaço`).
  * **⚠️ Puxando para o lado:** **Solte** o botão e incline a vara (`A`/`D` ou arraste o controle esquerdo) na **mesma direção** da seta para aliviar a barra vertical **`TENS`**.
  * **⚡ Salto no ar:** Aperte `Espaço` no momento do salto para um **Puxão Crítico**.
