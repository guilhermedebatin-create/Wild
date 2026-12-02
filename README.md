# Wild Waters — Filgaia Canyon (Protótipo 3D + GDD)

Jogo mobile de pesca em desenvolvimento para **Android & iOS (Unity URP)**, inspirado na mecânica tátil de *Breath of Fire IV* e na estética *"Rusty Fantasy"* (Velho Oeste + Anime anos 90 + PS1 3D) de *Wild Arms 2*.

---

## 📁 Estrutura do Repositório

```text
Wild/
├── GDD.md                 # Documento completo de Design do Jogo
├── index.html             # Protótipo 3D jogável (pronto para GitHub Pages / Netlify / Cloudflare)
├── prototype/             # Módulos separados do protótipo 3D (fácil manutenção!)
│   ├── styles.css         # Tema Wild ARMs (índigo PS1 + latão/cobre), HUD limpo e modais em grade 2 colunas
│   ├── audio.js           # Áudio procedural (trilha Wild ARMs Dia/Noite, som contínuo de arremesso, ritmo e briga)
│   ├── shaders.js         # Shaders WebGL PS1 (vertex snapping, dithering, água estilizada com reflexos e neblina)
│   ├── textures.js        # Texturas pixeladas, silhuetas de peixes lendários e sprites multi-pose
│   ├── world3d.js         # Cânion ampliado (~16m × 20m), píer em T, ruínas submersas, cachoeira e Golem ancestral
│   └── game.js            # Loop principal, 1ª/3ª pessoa, balística de varas, técnicas cadenciadas e save local
├── UnityProject/          # Pasta reservada para o projeto oficial na Unity (Android & iOS)
└── .gitignore             # Ignora pastas temporárias da Unity (Library/, Temp/, Builds/, etc.)
```

## ✨ Recursos Implementados no Protótipo Web

* **Interface Estilo *Wild ARMs 1/2* (Steampunk Faroeste PS1):** Janelas em gradiente azul-índigo com bordas duplas em latão/cobre, Oficina R-02/Menu/Bestiário em grade responsiva de 2 colunas sem estouro de janela, toasts no canto superior esquerdo esmaecendo em 3s, barras verticais paralelas (`TENS`/`SINC`), apresentação do peixe na mão com card lateral minimalista e Sonar oculto por padrão (ativável no Menu `M`).
* **Lago do Cânion Ampliado (~16m × 20m) & Píer em "T":** Área ~2× maior com silhuetas de peixes espaçadas, vista em **1ª/3ª Pessoa (`V`)**, arco visual de alcance real das varas (**Bambu** `8m`, **Filgaia** `11m`, **Vapor** `15.5m`, **Runas** `21m`), física balística exata e alerta contra pássaro ladrão de balde.
* **Técnicas Mais Cadenciadas & Trilha Ambiente *Wild ARMs*:** Ritmo compassado (~0.95s) com faixa visual das 4 técnicas (`A↔D`, `W→W`, `S→S`, `Espaço`) ao lado da barra `SINC`, anti-repetição após `TECH 1`, isca contida no ponto do peixe, som contínuo crescente ao carregar o arremesso e nova música ambiente Dia/Noite.
* **Evento Interativo — Golem da Cachoeira & Habitats:** Acerte a alavanca antiga com a isca para despertar o Golem e liberar o Poço da Cachoeira; capture espécies normais, imaginárias e lendárias com clima dinâmico (`Limpo`/`Vento`/`Chuva`), ciclo Dia/Noite, cardumes bônus, encomendas, Bestiário e salvamento automático em `localStorage`.

---

## 🌐 Como Acessar de Outro Computador (Nuvem)

### Opção 1: Sincronizar o Projeto Completo (Código + GDD + Unity) via GitHub
1. Crie um repositório **privado** (ou público) no [GitHub](https://github.com/new).
2. No terminal dentro desta pasta (`c:\Users\Domus\Desktop\Wild`), execute:
   ```bash
   git add .
   git commit -m "Wild Waters 3D: UI Wild ARMs, lago ampliado, píer em T, alcance real de varas e técnicas cadenciadas"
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
* **Mirar e Arremessar:** Clique/toque e segure **direto na água** (ou use `Espaço` / `ARREMESSAR`). Solte quando o medidor estiver na faixa **🟢 Verde**! Arraste no cenário para girar a câmera (ou aperte `V` para alternar **1ª / 3ª Pessoa**).
* **Técnicas no Ritmo (Antes da fisgada):** Execute os comandos na janela verde da barra vertical **`SINC`** (`A ↔ D` Twitching, `W → W` Pulo Duplo, `S → S` Queda Funda ou toques curtos em `Espaço` Stop & Go) ou deslize no controle esquerdo (`SWIPE/VARA`). Após atingir **TECH 1**, **varie** entre as 4 técnicas destacadas ao lado da barra `SINC` para subir até **TECH 4 ★**.
* **Relançar Isca:** `R` ou botão **`Relançar (R)`** recolhe e libera um novo arremesso imediato.
* **Trocar Isca / Menu / Bestiário:** `L` ou `1-4` troca a isca equipada • `M` (ou botão **`MENU`** ao lado de `ARREMESSAR`) abre moedas, balde, encomenda e atalhos • `B` abre o **Bestiário**.
* **Explorar Acampamento:** `Q` (ou **`Guardar Vara`**) alterna para caminhada (`WASD` / clique no chão) e `E` (ou clique no **Golem-Mercador R-02** / **Fogueira**) abre a loja de upgrades ou descansa para trocar Dia/Noite.
* **Fisgar & Briga:** Quando aparecer **`! MORDEU!`**, aperte **`FISGAR!`** (`Espaço`).
  * **🟢 Peixe calmo:** Segure **`PUXAR!`** (`Espaço`).
  * **⚠️ Puxando para o lado:** **Solte** o botão e incline a vara (`A`/`D` ou arraste o controle esquerdo) na **mesma direção** da seta para aliviar a barra vertical **`TENS`**.
  * **⚡ Salto no ar:** Aperte `Espaço` no momento do salto para um **Puxão Crítico**.
