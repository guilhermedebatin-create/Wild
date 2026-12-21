# Backlog Priorizado & Ordem Lógica de Execução — Wild Waters • Filgaia

> Roadmap organizado por **dependências técnicas**, **impacto imediato na jogabilidade** e **aproveitamento paralelo dos 5 especialistas** (`ARCHITECTURE.md`), evitando retrabalho de coordenadas, câmera e assets.

---

## Visão Geral da Ordem Lógica

```mermaid
flowchart LR
    B1["Bloco 1\nConforto, Câmera, Batalha & Bugs\n(Alto impacto imediato)"]
    B2["Bloco 2\nAcampamento 3x & Cenário 1.0\n(Base espacial obrigatória)"]
    B3["Bloco 3\nVida no Mapa 1.0 & Ilha na 1.1\n(Mundo vivo completo)"]
    B4["Bloco 4\nRecursos, Upgrades Ark & Casa do Jogador\n(Usa lote do Bloco 2)"]
    B5["Bloco 5\nChefe Polvo Gigante\n(Design via /grill-me + Boss)"]
    B6["Bloco 6\nMundo 2 — Gruta Celestial\n(Expansão paralela 5 agentes)"]

    B1 --> B2 --> B3 --> B4 --> B5 --> B6
```

---

## Bloco 1 — Polimento Crítico de Jogabilidade, Áudio & Bugs *(Prioridade Máxima)*
> **Por que primeiro?** Melhora imediatamente a experiência em toda sessão de jogo e de teste, além de corrigir bugs ativos antes de expandirmos cenários e chefes.

* [x] **1.1 Revisão geral dos sons ambientes (Mapa 1.0 e geral)** — *`wild-audio`*
  * Remover/suavizar o barulho contínuo e incômodo de água no Mapa 1.0 (cachoeira estritamente espacial só perto da corredeira; marola `water_lap` bem mais suave e quente).
  * Auditar e equilibrar todas as camadas contínuas por fase do dia (Amanhecer com pássaros leves, Dia calmo de cânion, Entardecer suave, Noite com grilos sutis destacando a fogueira) e adicionar timbre sutil de carretilha na batalha (alívio vs tensão).
* [x] **1.2 Câmera mais elevada durante a pesca em 3ª pessoa** — *Diretor Macro (`game.js`)*
  * Subir ângulo/altura da câmera durante pesca e batalha (Píer, Mirantes e Barco) para que objetos do cenário e o próprio personagem nunca obstruam o peixe ou a boia.
* [x] **1.3 Direção intuitiva do peixe na batalha (sem indicativos sobre o peixe)** — *`wild-fishing` + `wild-physics` + Diretor Macro*
  * Remover as setas/indicativos sobre o peixe durante `FIGHTING`.
  * Reforçar deslocamento lateral alinhado à tela, orientação do sprite, rastro de espuma em "V" atrás da cauda, ângulo da linha e feedback sonoro para o jogador ler naturalmente para qual lado o peixe puxa e responder com `A`/`D`.
* [x] **1.4 Correções imediatas da Área 1.1 (câmera de chegada + bug do pássaro)** — *Diretor Macro + `wild-graphics`*
  * Corrigir a "montanha"/rocha que bloqueia a visão ao chegar na Área 1.1 (câmera anti-penhasco com visão limpa imediata sem precisar girar a câmera).
  * Corrigir o pássaro que fica voando parado no ar exibindo `!` na Área 1.1.

*Paralelismo possível:* `wild-audio` (1.1) em paralelo com `wild-fishing` / Diretor Macro (1.2 + 1.3 + 1.4).

---

## Bloco 2 — Reorganização 3× do Acampamento & Renovação Visual do Mapa 1.0 *(Fundação Espacial)*
> **Por que antes da Casa e da Fauna?** Triplicar e redistribuir o acampamento primeiro evita retrabalho de coordenadas, colisões (`WALK_RECTS`), iluminação e posicionamento de objetos — e já reserva o terreno exato da futura Casa do Jogador.

* [x] **2.1 Triplicar e reorganizar a área do Acampamento (3×)** — *`wild-graphics` + `wild-physics` + `wild-systems` + Diretor Macro*
  * Expandir o platô do acampamento para 3× a área atual, redistribuindo Ark/Oficina, Estaleiro, Fogueira, Mural de Troféus, Moinho e Cartógrafo Vesper com acesso amplo e organizado.
  * Reservar lote dedicado e nivelado para a futura **Casa do Jogador**.
  * Atualizar `WALK_RECTS`, `PLAYER_OBSTACLES`, `getTerrainY` e coordenadas em `data.js`.
* [x] **2.2 Caminho / calçada entre o Portão de Entrada e o Píer** — *`wild-graphics`*
  * Terreno mais escuro/trilhado ligando claramente o Portal de Entrada até o Píer, acompanhado de placas rústicas nos cruzamentos e lampiões baixos que acendem ao Entardecer/Noite.
* [x] **2.3 Rotacionar o Mural de Troféus de frente para o lago** — *`wild-graphics` + Diretor Macro*
  * Girar o mural e alinhar os troféus montados voltados para o lago.
* [x] **2.4 Corrigir luz da lanterna do Cartógrafo Vesper** — *`wild-graphics` + Diretor Macro*
  * Alinhar exatamente o brilho/luz da lanterna à posição real da lanterna dele.
* [x] **2.5 Substituir pinheiros por árvores de deserto** — *`wild-graphics`*
  * Remover todos os pinheiros e trocar por árvores coerentes com deserto/fronteira (*Wild Arms 2*: acácias secas, árvores retorcidas, yuccas/palmeiras de oásis) + tufos secos e poeira dourada leve ao vento.
* [x] **2.6 Refazer o Moinho (mais detalhado e usual)** — *`wild-graphics` + `wild-audio` + Diretor Macro*
  * Novo modelo estruturado com pás bem articuladas girando (acelerando no clima `WIND`), eixo/engrenagens em madeira/latão e leve rangido espacial ao chegar perto.
* [x] **2.7 Background panorâmico ao redor do mapa** — *`wild-graphics`*
  * Enriquecer o horizonte em volta do mapa com camadas distantes (mesas, cânions, ruínas/arcos ao longe) dando forte sensação de mundo vasto sem pesar na performance.

---

## Bloco 3 — Mundo Vivo (Fauna + Golem Voador) & Ilha Acampamento na Área 1.1
> **Por que aqui?** Com o terreno 1.0 finalizado e a câmera 1.1 corrigida, colocamos vida orgânica nos arredores finais e fechamos o loop de exploração da Área 1.1.

* [x] **3.1 Mais vida e fauna no Mapa 1.0** — *`wild-graphics` + `wild-audio` + Diretor Macro*
  * Animais rondando as áreas ao redor do mapa: **lobos** que surgem e atravessam o entorno (com uivo distante suave à Noite) + outros animais de deserto/fronteira.
  * **Evento super raro:** bem raramente, um **Golem antigo aparece voando** pelos céus ao fundo (*Wild Arms 2*), projetando sombra colossal deslizando sobre a água e eco grave distante.
* [x] **3.2 Nova Ilha Acampamento na Área 1.1 (Santuário)** — *`wild-graphics` + `wild-physics` + `wild-systems`*
  * Adicionar pequena ilha atracável na Área 1.1 com **deck**, **lanterna alta de sinalização**, **barraca**, **caderno/quadro de dicas das espécies raras** e **fogueira** funcional (descanso, troca de horário e culinária sem voltar à 1.0).

---

## Bloco 4 — Upgrades do Acampamento no Ark, Recursos & Casa do Jogador
> **Por que depois do Bloco 2?** Usa o lote reservado no acampamento 3× e inaugura o sistema de recursos/construção que continuará nos próximos mundos.

* [x] **4.1 Recursos coletáveis & Upgrades do Acampamento no Ark** — *`wild-systems` + `wild-graphics`*
  * Nova aba **Upgrades do Acampamento** na oficina do Ark.
  * Recurso inicial **Madeira Velha** coletável no Mapa 1.0 para construir a Casa do Jogador (estrutura em níveis expansível com novos materiais nos próximos mundos, ex.: Cristais e Ferro no Mundo 2).
* [x] **4.2 Casa do Jogador — Exterior & Interior** — *`wild-graphics` + `wild-systems` + `wild-physics` + `wild-audio` + Diretor Macro*
  * **Exterior no acampamento:** cabana construída no lote reservado com **chaminé metálica visível do lado de fora** (com fumaça suave subindo, especialmente à Noite/Chuva).
  * **Interior inicial:**
    * **Cama de palha no chão:** interativa para **salvar o jogo** ou **dormir** (com dica de clima/fase ao acordar).
    * **Janela com iluminação dinâmica:** feixe de **luz do sol** entrando de dia, **luz da lua** à noite, som abafado de chuva no telhado e reflexo de Chuva de Éter pela janela.
    * **Baú:** presente no interior *(ainda sem utilidade, reservado para expansão futura)*.
    * **Quadro de Peixe Emoldurado:** jogador escolhe qual peixe capturado fica exposto na parede (expansível para mais quadros nos níveis futuros).
    * **Aquecedor antigo:** com **chaminé metálica** saindo para fora da casa (visível também no exterior).

---

## Bloco 5 — Chefe Polvo Gigante (*Wild Arms 2*) *(Alinhar design via `/grill-me` antes)*
> **Por que aqui?** Já aproveita a câmera elevada (Bloco 1), combate mais intuitivo (Bloco 1) e a Área 1.1 completa (Bloco 3) para brilhar como grande clímax do Mundo 1.

* [x] **5.1 Batalha de Chefe: Polvo Gigante (`Área 1.2 • Oráculo da Fenda`)** — *Todos os 5 especialistas + Diretor Macro*
  * Polvo colossal estilizado no tema *Wild Arms 2* × *Ultros* (FF6), com tema musical próprio de chefe em 148 BPM (Ré menor harmônico) e nova arena dedicada acessada na primeira viagem com o Barco Turbo (derrota com 3 hits retorna ao Mapa 1.0).
  * **Fase de Ataque:** jatos de tinta disparados dos tentáculos restantes; jogador desvia com `A`/`D` (3 hits = derrota, com splash translúcido nas bordas).
  * **Fase Cansada & 8 Tentáculos:** após alguns jatos, o Polvo cansa (olhos espirais), jogador arremessa a isca na ponta de 1 tentáculo (os **2 últimos se movem lateralmente**) e puxa com mini-luta rápida para cortar `1 a 1`.
  * **Recompensa:** Troféu Único (`trophyKrakenUrl` exibível no Quadro da Casa), `+800G`, `+450 XP` e liberação da rota do Barco Turbo para o Mundo 2 (Gruta Celestial).

---

## Bloco 6 — Mundo 2: Gruta Celestial *(Próxima Grande Expansão)*
> **Por que por último?** Fecha o arco do **Barco com 2 Turbinas** (10 Fragmentos do Passado) e aproveita toda a arquitetura modular + física de vórtice já pronta para rodar os 5 especialistas em paralelo.

* [x] **6.1 Bioma Mundo 2 — Gruta Celestial (`Área 2.0`)** — *Todos os 5 especialistas em paralelo + Diretor Macro*
  * Acesso subindo a cachoeira com o **Barco de Madeira com 2 Turbinas Metálicas** (ou após derrotar o Oráculo da Fenda) pelo Mapa de Expedição.
  * Caverna cristalina com lago interno, **2 espécies cristalino-mecânicas** (`Prisma de Caverna`, `Autômato Escamado`), ambiência/ecos reais de caverna, cristais luminosos espalhados e **fábrica abandonada** interativa (alavanca ligando os holofotes sobre o lago + coleta de **Cristais & Ferro** para o **Nv.2 — Expansão Oficina de Cristais** da Casa do Jogador no Ark).
  * **Redemoinho inacessível** (`grottoWhirlpoolRing` girando + rugido espacial grave com empurrão seguro fora do núcleo `dist >= 3.45m`) reservado para a passagem à **Fase 3**.
  * Proporção 80% pesca / 20% exploração.
