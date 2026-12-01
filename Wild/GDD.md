# Documento de Design do Jogo (GDD) — *Projeto Wild Waters* (Nome Provisório)

> **Resumo Executivo:** Jogo mobile de pesca relaxante em modo paisagem (16:9) inspirado na mecânica profunda de *Breath of Fire IV* e na estética *"Rusty Fantasy"* (Velho Oeste + Anime anos 90 + Ruínas antigas) de *Wild Arms 2* em estilo 3D PS1 retrô com iluminação dinâmica Dia/Noite.

---

## 1. Ficha Técnica
* **Gênero:** Simulação de Pesca / Aventura Relaxante (*Cozy RPG Fishing*)
* **Plataformas:** Android e iOS
* **Engine:** Unity (Universal Render Pipeline - URP)
* **Orientação:** Modo Paisagem (*Landscape* 16:9)
* **Público-alvo:** Jogadores casuais e fãs de JRPGs clássicos (PS1/PS2) que buscam uma experiência tátil, relaxante e com progressão recompensadora.

---

## 2. Pilares do Jogo
1. **Pescaria Tátil e Estratégica (BoF4):** Ver a silhueta dos peixes na água, executar **Técnicas** com gestos antes da fisgada e gerenciar a **tensão da linha** inclinando a vara durante a briga.
2. **Estética "Rusty Fantasy" PS1:** Cânions de arenito vermelho, águas turquesa, ruínas antigas com runas brilhantes e maquinário enferrujado com shaders retrô otimizados e iluminação moderna Dia/Noite.
3. **Clima Relaxante & Melódico:** Trilha sonora acústica centrada em **violão estilo western** combinada com sons suaves da natureza (água corrente, vento no cânion, grilos à noite).
4. **Loop de Viagem Curta e Progressão Clara:** Limite de captura ligado ao **Viveiro do Barco**, incentivando voltar à **Base Central**, expor peixes em aquários, evoluir equipamentos e desbloquear novas áreas.

---

## 3. Direção de Arte & Áudio
### 3.1 Visual Aprovado: *Cânion de Filgaia (Wild Arms 2)*
* **Cenário 3D Low-Poly + Texturas Pixeladas:** Geometria limpa estilo PlayStation 1 com texturas de baixa resolução (*Point filtering*) e dithering sutil.
* **Personagem 2D/2.5D Anime Western:** Proporções mais realistas (anime dos anos 90), usando poncho, chapéu de aba larga, lenço e coldre para a carretilha.
* **Estratégia de Shaders (~60% Prontos / ~40% Customizados):**
  * *Base Pronta:* Shader PS1/Retro (limitação de precisão de vértices moderada, *posterization*/dithering para performance mobile).
  * *Customizados:* Shader de água turquesa translúcida (para visualizar sombras de peixes submersos), reflexos lunares/solares, emissão de runas antigas e transição de iluminação Dia/Noite.

### 3.2 Áudio
* **Trilha Sonora:** Temas instrumentais em **violão western acústico** (variando entre dedilhados calmos de dia e melodias introspectivas à noite).
* **SFX:** Som de arremesso, cliques mecânicos satisfatórios da carretilha, tensão da linha esticando, espirros d'água e sons ambientais por bioma.

---

## 4. Mecânica Principal de Pesca (Gameplay Loop)

### 4.1 Câmera e Visibilidade
* **Câmera 2.5D Lateral/Diagonal:** Posicionada próxima à margem ou ao barco, permitindo enxergar tanto o pescador e a ponta da vara quanto a lâmina d'água e as **silhuetas/sombras reais dos peixes nadando abaixo da superfície**.

### 4.2 Controles Touch (Modo Paisagem)
* **Polegar Esquerdo — Zona de Gestos (Swipe / Vara):**
  * *Antes da fisgada:* Deslizes rápidos (*flicks/swipes*) para cima ou para os lados movimentam a vara e dão trancos na isca, ativando **Técnicas** específicas.
  * *Durante a briga:* Inclinar/arrastar o dedo na direção em que o peixe está nadando (esquerda/direita) para acompanhar o movimento e aliviar a tensão da linha.
* **Polegar Direito — Botão da Carretilha (`RECOLHER`):**
  * Segurar para puxar a linha e diminuir a distância até o peixe.
  * Soltar para pausar o recolhimento (deixando a isca afundar ou aliviando a tensão durante arrancadas do peixe).

### 4.3 Sistema de Técnicas Pré-Fisgada
* **Desbloqueio Progressivo:**
  1. Um **tutorial inicial** ensina a 1ª técnica básica (ex: *Twitching / Toque Leve*).
  2. Técnicas avançadas e secretas são aprendidas conversando/cumprindo missões com **NPCs** ou desbloqueadas ao adquirir **Varas especiais**.
* **Uso Estratégico:**
  * *Peixes Reais (Comuns):* Mordem a isca apenas com recolhimento simples ou pausas.
  * *Peixes Imaginários/Raros:* Ignoram iscas paradas e exigem a execução correta da técnica correspondente perto de sua sombra (exibindo um banner de confirmação na tela, como *Técnica: Pulo Duplo!*).

### 4.4 Combate e Tensão da Linha
* Barra de Tensão dividida em zonas: **Segura (Verde)**, **Alerta (Amarela)** e **Crítica (Vermelha)**.
* Quando o peixe entra em modo de fuga (*dash*), o jogador deve **soltar a carretilha** e **inclinar a vara na direção do peixe** até ele cansar, para então retomar o recolhimento.

---

## 5. Mundo, Ciclo Dia/Noite e Áreas

### 5.1 Mapa Ilustrado e Alternância Dia/Noite
* Na tela de seleção de mapa, o jogador visualiza todas as áreas disponíveis com um indicador claro de **☀️ Dia** ou **🌙 Noite**.
* Cada vez que o jogador entra em um ponto de pesca e retorna para a Base Central, o ciclo **Dia/Noite gira/alterna de forma aleatória** entre os mapas, incentivando revisitar locais em diferentes horários para capturar espécies e encontrar eventos únicos.

### 5.2 Escopo Inicial (1 Base + 5 Áreas)
| Local | Status Inicial | Visual & Tema | Destaques |
| :--- | :--- | :--- | :--- |
| **Base: Rancho do Cânion** | Central (Sempre aberto) | Porto de madeira, tendas, oficina e sala de aquários | Venda de peixes, upgrade de barco, fabricação/compra de varas e iscas, NPCs |
| **1. Cânion de Meria** | Inicial | Paredões de arenito vermelho, água turquesa, trilhos antigos | Ideal para aprender as bases e pescar espécies reais comuns |
| **2. Riacho das Engrenagens** | Inicial | Corredeira leve com moinhos enferrujados e vegetação seca | Peixes de correnteza, exige controle de isca em movimento |
| **3. Poço das Runas** | Inicial | Lago calmo cercado por pilares de pedra com inscrições | Excelente ponto para pesca noturna e busca de Relíquias |
| **4. Viaduto de Ferro** | Desbloqueável 1 | Ponte ferroviária em treliça sobre rio agitado | Exige upgrade de barco; peixes médios/grandes combativos |
| **5. Santuário Submerso** | Desbloqueável 2 | Ruína tecnológica ancestral inundada | Peixes imaginários raros, lendários e NPCs secretos |

---

## 6. Progressão, Base, Equipamentos e Economia

### 6.1 Personagem & Relíquias Antigas
* **Protagonista:** 1 personagem jogável inicialmente (arquitetura preparada para futuros personagens).
* **Slot de Relíquia (1 por personagem):** Relíquias Antigas concedem bônus passivos ou habilidades especiais na pescaria.
  * *Exemplos de Relíquias:* **Olho do Coyote** (destaca silhuetas de peixes raros à noite), **Engrenagem Estabilizadora** (reduz ganho de tensão da linha em 15%), **Selo da Maré** (aumenta a janela de acerto das Técnicas).
  * *Como obter:* Pescadas em pontos brilhantes/baús raros no fundo dos mapas **e** entregues como recompensa por NPCs comuns e secretos.

### 6.2 Barco e Viveiro (Limite de Sessão)
* **Viveiro Limitado:** A quantidade de peixes que o jogador pode trazer por viagem é limitada pela capacidade do viveiro do barco (ex: começa com **5 espaços**).
* **Decisão Tática:** Se o viveiro encher durante a pescaria e o jogador fisgar um peixe novo, ele pode **soltar** um exemplar comum do viveiro para abrir espaço para o novo peixe ou encerrar a viagem e voltar à Base.
* **Upgrades do Barco:** Aumentam a capacidade do viveiro (5 → 8 → 12 → 18), a resistência para acessar áreas novas e adicionam lanterna/sonar para pesca noturna.

### 6.3 Base Central (Rancho & Aquários)
* **Aquários de Exposição:** O jogador pode escolher peixes capturados para exibir nos aquários do rancho em vez de vendê-los (completando coleções visuais e desbloqueando marcos).
* **Oficina & Loja:**
  * **Varas:** Variam em resistência máxima da linha, alcance do arremesso e técnicas compatíveis.
  * **Iscas:** Variam em profundidade (superfície, meia-água, fundo) e afinidade (iscas naturais para peixes reais vs. iscas mecânicas/brilhantes para peixes imaginários).

### 6.4 NPCs Comuns e Secretos
* **NPCs Comuns:** Lojista/Ferreiro de carretilhas, Pescador Veterano (tutorial e missões iniciais), Curador dos Aquários.
* **NPCs Secretos:** Aparecem em condições específicas (ex: apenas em determinado mapa durante a **Noite** ou após atingir certo nível de coleção). Ensinam as **técnicas mais raras**, entregam **Relíquias Antigas únicas** e dão pistas sobre peixes lendários.

---

## 7. Fauna Inicial (Mix Real + Imaginário)

| Categoria | Espécies Exemplo | Dificuldade & Mecânica |
| :--- | :--- | :--- |
| **Reais (Simples/Comuns)** | Truta Arco-Íris, Black Bass, Bagre do Cânion, Carpa Dourada | Fáceis de fisgar; não exigem técnicas complexas. Base de renda em moedas. |
| **Imaginários (Incomuns/Raros)** | Truta de Arenito (escamas minerais), Enguia-Runa (bioluminescente à noite), Bagre Blindado de Ferro | Exigem iscas específicas, técnica correta antes da mordida e bom controle da vara na briga. |
| **Lendários (Chefes Fluviais)** | Pirarucu Couraçado do Viaduto, Leviatã de Meria | Aparecem em condições específicas (Dia/Noite), exigem varas evoluídas, técnicas secretas e maestria na tensão. |

---

## 8. Arquitetura Sugerida para Unity (Próximo Passo)
```text
Assets/
├── Art/
│   ├── Shaders/          # PS1 Retro base + Water/DayNight custom
│   ├── Models/           # Low-poly canyons, boat, props, ruins
│   └── Sprites/          # Protagonist 2D/2.5D, Fish icons, UI Western
├── Audio/
│   ├── Music/            # Acoustic Western Guitar (Day/Night/Base)
│   └── SFX/              # Reel clicks, splash, tension creak
├── Data/ (ScriptableObjects)
│   ├── FishDatabase/     # Espécies, raridade, técnica exigida, horário
│   ├── GearDatabase/     # Varas, Iscas, Relíquias, Upgrades do Barco
│   └── MapDatabase/      # 5 Áreas + tabela de spawns Dia/Noite
└── Scripts/
    ├── Core/             # GameManager, DayNightCycleManager, SaveSystem
    ├── Fishing/          # RodController, LurePhysics, TechniqueDetector (Swipe), TensionSystem, FishAI
    ├── Base/             # AquariumManager, ShopSystem, BoatUpgradeSystem
    └── UI/               # MapSelectorUI, FishingHUD, EncyclopediaUI
```
