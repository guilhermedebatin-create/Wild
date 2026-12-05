# HANDOFF — Wild Waters (Cânion de Filgaia)

> Documento de passagem de contexto para retomar o desenvolvimento deste projeto em outro computador ou em uma nova sessão com agente.

---

## 1. Objetivo do Projeto

**Wild Waters — Cânion de Filgaia** é um jogo relaxante de pesca em modo paisagem (`16:9`), planejado para **Android e iOS em Unity (URP)** conforme o [GDD.md](GDD.md), unindo:
* **Mecânica tátil e estratégica inspirada em *Breath of Fire IV*:** visualizar silhuetas de peixes na água, executar técnicas cadenciadas no ritmo antes da fisgada (`TECH 0 → TECH 4 ★`) e controlar a tensão da linha na briga;
* **Estética *"Rusty Fantasy"* estilo PS1 de *Wild Arms 1/2*:** cânion de arenito, águas turquesa, ruínas antigas com runas brilhantes, maquinário a vapor/steampunk e interface retrô em azul-índigo e latão.

Atualmente, o repositório conta com um **protótipo 3D WebGL1 completo e jogável** (`index.html` + `prototype/`), sem dependências externas nem necessidade de servidor/build para rodar no navegador ou publicar no GitHub Pages.

---

## 2. Arquitetura Atual

```text
Wild/
├── GDD.md                 # Documento de Design completo (visão mobile / Unity URP)
├── README.md              # Guia rápido, controles e instruções de sincronização GitHub/Pages
├── HANDOFF.md             # Este documento de passagem de contexto
├── .gitignore             # Regras para Unity (Library/, Temp/, Builds/, etc.)
├── index.html             # Shell 16:9, HUD, modais e carregamento modular compatível com file:// e HTTPS
└── prototype/             # Protótipo 3D WebGL1 modular (vanilla JS + CSS)
    ├── styles.css         # UI tema Wild ARMs (índigo PS1 + latão/cobre), HUD e modais anti-estouro
    ├── audio.js           # Áudio procedural Web Audio (música Dia/Noite, combate, arremesso, SFX)
    ├── shaders.js         # Shaders WebGL1 PS1 (vertex snapping, dithering, neblina e uWaterMode)
    ├── textures.js        # Texturas pixel-art em Canvas 2D (herói, peixes, ícones 3D, céu, água)
    ├── world3d.js         # Geometria low-poly PS1 (lago ~16m×20m, píer em T, acampamento, Golem, ruínas)
    └── game.js            # Loop principal, física, câmera 1ª/3ª pessoa, IA, lojas, bestiário e save
```

> **Pasta planejada, ainda não criada:** `UnityProject/` (já prevista no `.gitignore` e no `GDD.md`).

### Como rodar e validar localmente
* **Jogar no navegador:** basta abrir `index.html` diretamente (`file://`) ou servir a pasta com qualquer servidor estático.
* **Validar sintaxe dos módulos JS** (requer Node.js):
  ```powershell
  node --check prototype/audio.js
  node --check prototype/shaders.js
  node --check prototype/textures.js
  node --check prototype/world3d.js
  node --check prototype/game.js
  ```
* **Persistência:** o progresso é salvo automaticamente no `localStorage` do navegador sob a chave `wild_waters_save_v1` (`SAVE_KEY` em `prototype/game.js`).

---

## 3. Tudo que Já Foi Feito Nesta Conversa

### 3.1 Cenário 3D e Lago Ampliado
* **Expansão do lago (~2× maior):** área navegável da água ampliada para ~`16m × 20m` (`x: -16.0..0.1`, `z: -9.2..9.2`), com paredão oeste recuado (`x = -18.8`), malha de água `44×44`, névoa ampliada (`18m–54m`) e **Abismo das Ruínas** reposicionado no setor oeste profundo (`x: -15.6..-11.6`, `z: -4.0..5.5`).
* **Píer reformulado em formato "T":** deck frontal largo (`x: 0.40..2.05`, `z: -2.55..2.55`) permitindo caminhar ao longo da margem para escolher ângulos de arremesso, com tábuas irregulares, estacas, cordas, pedras de base e o poste do lampião movido para o canto noroeste `(0.65, -2.35)`.
* **Ambientação PS1 *Wild ARMs*:** `skyDome` degradê Dia/Noite, mesas e monumentos monumentais no horizonte, paredões esculpidos (`pushPrism`), pinheiros piramidais 5 lados, rochas com musgo na cachoeira, espumas de margem (`shoreFoam`), feixes de luz (`lightShaft`) diurnos e shader de água (`uWaterMode`) com escurecimento por profundidade e reflexos.

### 3.2 Câmera em 1ª e 3ª Pessoa (`V`)
* Função unificada `getCameraPose()` alternando entre presets de **3ª Pessoa** e **1ª Pessoa** (`fpMode` via tecla `V` ou botão `#btnCamPreset`).
* Em 1ª Pessoa: mira fixa no centro da tela com `#fpCrosshair` reativo ao tipo de água/zona, vara 3D posicionada na base inferior, close-up do peixe capturado na mão, *head-bobbing* ao caminhar e acompanhamento automático suave durante `FIGHTING` e o despertar do Golem.

### 3.3 Arremesso, Balística e Alcance Real das Varas
* **Correção do bug de overshoot em varas melhoradas:** `releaseAction()` agora calcula o tempo real de voo `tAir` usando a gravidade exata (`9.5`) e a altura inicial da isca (`player.y + 1.35`), combinado com integração *midpoint* e interpolação exata no cruzamento `y <= 0` durante `CASTING`. Ao soltar na zona verde, a isca cai exatamente no ponto mirado em qualquer vara.
* **Alcance real por vara:**
  * **Vara de Bambu** (`bamboo`, grátis): `8.0m`
  * **Vara Flexível Filgaia** (`filgaia`, grátis): `11.0m`
  * **Vara Reforçada a Vapor** (`steam`, `150` moedas): `15.5m`
  * **Vara Ancestral das Runas** (`rune`, `400` moedas): `21.0m`
* **Arco de alcance e bloqueio:** arco pontilhado desenhado na água mostra o limite da vara equipada; mirar além de `equippedRod.maxDist` deixa o anel vermelho, exibe `⛔ Fora do alcance` e bloqueia o início do arremesso até mirar dentro do limite ou melhorar a vara.

### 3.4 Técnicas Rítmicas Cadenciadas e Silhuetas Espaçadas
* **Cadência ~50% mais calma:** `BOF_BAR_MAX = 1.85s` e batida ideal em torno de `~0.95s` (`TECH 0→1`: `0.45–1.35s`, fechando progressivamente até `0.78–1.12s` no `TECH 4`, com `grace` de `2.25s → 1.70s` e decaimento suave `BOF_DECAY_RATE = 0.45`).
* **Anti-repetição após `TECH 1`:** repetir a mesma técnica mantém o nível atual sem subir; é necessário variar entre os 4 estilos (`TWITCHING` `A↔D`, `PULO_DUPLO` `W→W`, `QUEDA_FUNDO` `S→S`, `STOP_GO` `Espaço`).
* **Movimento contido da isca (~70% menos deslocamento):** impulsos em `triggerTech()` e `triggerStopAndGoTap()` reduzidos para manter a isca próxima ao peixe escolhido; segurar **Recolher** continua puxando rápido até o píer.
* **Visualização clara no HUD:** adicionada a mini-faixa `#techStrip` ao lado da barra vertical `SINC` (`#leftMetersDock`), indicando estado do ritmo (`INICIE`, `ESPERE`, `🟢 AGORA!`, `✨ +TECH`, `↺ VARIE!`), destaque na última técnica usada (`↺`) e quais estão livres, além de pulso esmeralda na barra e ícones 3D sobre a isca.
* **Espaçamento de peixes:** `spawnFishes()` busca posições com distância mínima (`>= 2.8m`) em `NORMAL_ZONE` (`x: -11.2..-0.55`, `z: -4.2..8.2`), e peixes em patrulha aplicam repulsão suave (`2.35m`) para manter silhuetas legíveis e separadas.

### 3.5 Ecossistema, Combate e Apresentação
* **Peixe na mão + Card lateral (`SHOWCASE`):** remoção do modal central ao capturar; o peixe aparece na mão do personagem e apenas nome + tamanho (`cm`) surgem no `#catchSideCard` à direita.
* **Pássaro ladrão de balde (`updateBirdThief`):** se houver mais de 3 peixes no balde e o jogador se afastar `> 2.8m` de `BUCKET_POS`, um pássaro mergulha para roubar 1 peixe (emite `playBirdSteal()` se concluir; `playBirdScared()` se o jogador se aproximar a tempo).
* **Micro-hitstop e tremor na briga:** breve pausa de impacto na fisgada e no Puxão Crítico durante saltos, além de tremor progressivo da ponta da vara acima de `78%` de tensão.
* **Toasts unificados no canto superior esquerdo:** avisos de zona de mira (`#aimZoneLine`) e banners (`#centerBanner`) agrupados em `.hud-top-left-stack` com esmaecimento automático após `3.0s`.

### 3.6 Áudio Procedural (`prototype/audio.js`)
* **Carregamento contínuo do arremesso (`updateCastChargeAudio`):** som orgânico contínuo de vara envergando e linha tensionando que sobe de frequência, filtro e intensidade conforme `castPower` vai de `0%` a `100%`, com harmônico na faixa verde e silenciamento imediato ao soltar/cancelar/mutar.
* **Nova música ambiente *Wild ARMs* (`startGuitarLoop`):**
  * **Dia:** dedilhado de violão acústico em arpejos (`Dm9 → Cmaj7 → Bbmaj7 → A7sus4`), baixo acústico e melodia assobiada/flauta com vibrato leve e pausas naturais;
  * **Noite:** dedilhado esparso melancólico, pad sustentado e notas cristalinas (`playStarBell`), cedendo espaço automaticamente para a música de batalha contra Lendários.

### 3.7 UI e Menus Estilo *Wild ARMs 1/2* (Steampunk Faroeste)
* **Tema completo (`prototype/styles.css` e `index.html`):** janelas clássicas em gradiente azul-índigo (`#1b2e6c → #0b122e`) com bordas duplas em latão/cobre (`#c98f3a` / `#5e3914` / `#f2cf7e`), títulos em serifa faroeste (`--font-western`), visual retrô limpo sem excesso de ornamentos nos cantos, controles de pesca estilizados em bronze/índigo e título `⚙️ Wild Waters • Filgaia`.
* **Controles reorgânicos:** barras verticais paralelas `TENS` e `SINC` (+ `#techStrip`) acima do `SWIPE/VARA` à esquerda; botão grande de **`MENU` (`M`)** ao lado de `ARREMESSAR`; **`Sonar`** oculto por padrão (`game.showSonar = false`) com botão de ativar/desativar dentro do Menu (`M`).
* **Correção de estouro nos modais:** `.modal-card` agora trava `max-height: 100%` com `overflow: hidden` e flex-column; cabeçalho, abas e rodapé ficam fixos (`flex-shrink: 0`) enquanto `.modal-list` usa `flex: 1 1 auto; min-height: 0; overflow-y: auto` e grade de 2 colunas (`.modal-list-grid`) na **Oficina R-02**, **Bestiário (`B`)** e **Menu (`M`)**.

---

## 4. Decisões de Design Tomadas

1. **Identidade da UI:** Janelas azul-índigo clássicas de *Wild ARMs 1/2* com borda dupla de latão/cobre em estilo retrô PS1 mais limpo (sem engrenagens ou ornamentos extras nos cantos), aplicada de forma unificada da barra superior aos modais e botões.
2. **Layout da Loja e Modais:** Painel largo no quadro `16:9` com faixa compacta no topo (retrato do Golem + diálogo + encomenda) e grade rolável de 2 colunas com rodapé fixo (`Resgatar` / `Vender Balde` / `Fechar`).
3. **Captura e HUD limpos:** Sem janela grande no meio da tela durante a pesca ou na captura — apenas o peixe na mão + nome e `cm` na lateral direita, avisos esmaecendo em 3s no canto superior esquerdo e Sonar oculto por padrão (ligável via Menu `M`).
4. **Expansão do Lago e Píer:** Área de pesca ~2× maior (~`16m × 20m`) com píer em "T"; varas iniciais (**Bambu** e **Filgaia**) permanecem gratuitas para margem/canal próximo, exigindo compra da **Vapor** e da **Runas** para águas fundas e o Abismo das Ruínas.
5. **Ritmo e Isca:** Cadência ~50% mais pausada (`~0.95s` ideal), anti-repetição após `TECH 1` e deslocamento ~70% menor da isca durante técnicas para facilitar pescar exatamente a silhueta escolhida.

---

## 5. Bugs Conhecidos, Limitações e Cuidados Técnicos

* **Estado da última verificação automatizada:** Todos os 5 módulos passaram em `node --check` e no smoke test headless (WebGL1 mockado + DOM mockado verificando 58 IDs, regras CSS anti-estouro, cálculo balístico em todas as varas com erro `< 0.01m`, cadência de técnica e bloqueio fora de alcance). Não há erros conhecidos no carregamento.
* **Limitações atuais:**
  * As alterações mais recentes (UI *Wild ARMs*, modais 2 colunas, lago ampliado, píer em T e nova cadência/áudio) ainda precisam de **teste manual em navegador real** (desktop e toque mobile) para validar conforto visual, volume relativo do áudio e ergonomia dos toques.
  * Saves antigos em `localStorage` (`wild_waters_save_v1`) funcionam com segurança, mas caso queira testar a progressão do zero (moedas, varas iniciais e encomendas), use o botão **`🗑️ Resetar Save`** dentro do Bestiário (`B`).
  * A pasta `UnityProject/` do plano original (`GDD.md`) ainda não foi iniciada; todo o trabalho atual está no protótipo Web em `index.html` e `prototype/`.
* **Armadilhas para quem for editar o código:**
  * O identificador da técnica *Queda Funda* em `game.js` é **`QUEDA_FUNDO`** (com `O` no final).
  * Todo novo elemento com `document.getElementById('...')` adicionado em `prototype/game.js` precisa ter o `id` correspondente em `index.html`.
  * No Windows PowerShell 5.1, não encadeie comandos com `&&` (use comandos separados ou `;`).

---

## 6. Próximos Passos Pendentes

1. **Validação manual no navegador (Curto Prazo):**
   * Abrir `index.html` no PC e via link no celular (GitHub Pages) para testar o enquadramento do lago expandido, caminhada no píer em T, mira em 1ª/3ª pessoa, limites reais das varas, cadência de técnicas e mixagem da música/som de carregamento.
2. **Balanceamento fino (Curto Prazo):**
   * Ajustar, se necessário após teste em jogo real, os preços das varas/upgrades, raio de atração das iscas no lago maior e tempo de permanência dos cardumes/lendários.
3. **Expansão de Conteúdo do `GDD.md` (Médio Prazo):**
   * Adicionar seleção de mapa e novas áreas previstas (*Riacho das Engrenagens*, *Poço das Runas*, *Viaduto de Ferro*, *Santuário Submerso*), além de sala de aquários na Base Central e mais missões/NPCs para desbloquear técnicas.
4. **Produção Mobile (Longo Prazo):**
   * Iniciar o projeto oficial em **Unity (URP)** dentro de `UnityProject/` portando as mecânicas validadas no protótipo Web para Android e iOS.

---

### Como retomar rapidamente em outro computador
1. Clone ou atualize o repositório:
   ```bash
   git clone https://github.com/SEU_USUARIO/wild-waters.git
   # ou, se já clonado:
   git pull
   ```
2. Ao abrir uma nova conversa com o assistente no outro computador, peça:
   > *"Leia `HANDOFF.md`, `README.md` e `GDD.md` para retomar o projeto Wild Waters de onde paramos."*
