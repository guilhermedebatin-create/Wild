# Wild Waters — Filgaia Canyon (Protótipo 3D + GDD)

Jogo mobile de pesca em desenvolvimento para **Android & iOS (Unity URP)**, inspirado na mecânica tátil de *Breath of Fire IV* e na estética *"Rusty Fantasy"* (Velho Oeste + Anime anos 90 + PS1 3D) de *Wild Arms 2*.

---

## 📁 Estrutura do Repositório

```text
Wild/
├── GDD.md                 # Documento completo de Design do Jogo
├── index.html             # Protótipo 3D jogável (pronto para GitHub Pages / Netlify / Cloudflare)
├── prototype/             # Módulos separados do protótipo 3D (fácil manutenção!)
│   ├── styles.css         # Estilos responsivos (Desktop + Mobile paisagem)
│   ├── audio.js           # Áudio procedural (cachoeira, splash, fisgada, violão western)
│   ├── shaders.js         # Shaders WebGL PS1 (vertex snapping, dithering, água e neblina)
│   ├── textures.js        # Texturas pixeladas e sprites Wild Arms 2 (64x64 multi-pose)
│   ├── world3d.js         # Malhas 3D do cânion, cachoeira, cactos, árvores, píer e balde
│   └── game.js            # Loop principal, mira 3D, técnicas Swipe, briga e saltos
├── UnityProject/          # Pasta reservada para o projeto oficial na Unity (Android & iOS)
└── .gitignore             # Ignora pastas temporárias da Unity (Library/, Temp/, Builds/, etc.)
```

---

## 🌐 Como Acessar de Outro Computador (Nuvem)

### Opção 1: Sincronizar o Projeto Completo (Código + GDD + Unity) via GitHub
1. Crie um repositório **privado** (ou público) no [GitHub](https://github.com/new).
2. No terminal dentro desta pasta (`c:\Users\Domus\Desktop\Wild`), execute:
   ```bash
   git add .
   git commit -m "Estrutura inicial: GDD e prototipo 3D modular"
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
* **Mirar e Arremessar:** Clique/toque e segure **direto na água** (ou use `WASD` + segure `Espaço` / `ARREMESSAR`). Solte quando o círculo 3D estiver **🟢 Verde**!
* **Técnicas (Antes da fisgada):** Faça Swipes rápidos no controle esquerdo ou aperte `W/A/S/D` (`⬇` para peixes de fundo, 2 swipes rápidos para Pulo Duplo).
* **Fisgar & Briga:** Quando aparecer **`! MORDEU!`**, aperte **`FISGAR!`** (`Espaço`).
  * **🟢 Peixe calmo:** Segure **`PUXAR!`** (`Espaço`).
  * **⚠️ Puxando para o lado:** **Solte** o botão e incline a vara (`A`/`D` ou arraste o controle esquerdo) na **mesma direção** da seta!
