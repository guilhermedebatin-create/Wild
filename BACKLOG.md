# Backlog de Melhorias Futuras — Wild Waters • Filgaia

> Lista viva de melhorias, correções e expansões anotadas para as próximas etapas de desenvolvimento, organizadas por tema e especialistas responsáveis (`ARCHITECTURE.md`).

---

## 1. Melhorias de Experiência, Câmera, Combate e Polimento (Mundo 1)

### 1.1 Revisão Geral dos Sons Ambientes (Mapa 1.0 e Geral)
* **Especialista:** `wild-audio` (`prototype/audio.js`)
* **Problema atual:** existe um ruído contínuo e incômodo de água no Mapa 1.0 (Cânion).
* **Objetivo:** revisar e reequilibrar todas as camadas sonoras ambientes em execução (água/rio, cachoeira, vento, fogueira, balde de peixes, fauna) para criar uma paisagem sonora agradável, limpa e relaxante.

### 1.2 Câmera de Pesca Mais Elevada em 3ª Pessoa
* **Especialista:** **Diretor Macro** (`prototype/game.js`)
* **Problema atual:** na câmera em 3ª pessoa, objetos do cenário e o próprio personagem frequentemente ficam na frente do peixe, atrapalhando a leitura da direção do movimento durante a pesca e a batalha.
* **Objetivo:** elevar o ângulo/altura da câmera durante a pesca e o combate para garantir visão limpa e desobstruída do lago, da boia e do peixe.

### 1.3 Direção Intuitiva do Peixe na Batalha (Sem Indicativos Sobre o Peixe)
* **Especialistas:** `wild-fishing` (`prototype/fishing.js`), `wild-physics` (`prototype/physics.js`) e **Diretor Macro** (`prototype/game.js`)
* **Objetivo:**
  * Remover os indicativos/setas exibidos sobre o peixe durante a batalha (`FIGHTING`).
  * Tornar o nado, deslocamento lateral, orientação do sprite, marola na água e ângulo da linha muito mais expressivos e intuitivos, de modo que o jogador identifique naturalmente a direção do peixe apenas observando-o na água para responder com a vara (`A`/`D`).

### 1.4 Reformulação & Correções da Área 1.1 (Santuário do Sino Afogado)
* **Especialistas:** `wild-graphics` (`prototype/world3d.js`), `wild-physics` (`prototype/physics.js`), `wild-systems` (`prototype/systems.js`) e **Diretor Macro** (`prototype/game.js`)
* **Itens anotados:**
  * **Câmera/Visão na chegada:** corrigir a "montanha"/rocha que hoje bloqueia a visão ao entrar na Área 1.1, eliminando a necessidade de girar a câmera manualmente para enxergar o cenário.
  * **Correção de bug visual:** investigar e corrigir o pássaro que fica voando parado no ar exibindo uma exclamação (`!`) na Área 1.1.
  * **Nova Ilha com Acampamento:** adicionar uma pequena ilha na Área 1.1 contendo **deck**, **barraca** e **fogueira** (dando um ponto de descanso, troca de horário e culinária diretamente no Santuário).

### 1.5 Cenário, Iluminação e Ambientação do Mapa 1.0 (Cânion de Filgaia)
* **Especialistas:** `wild-graphics` (`prototype/world3d.js`, `prototype/textures.js`, `prototype/shaders.js`) e **Diretor Macro** (`prototype/game.js`)
* **Itens anotados:**
  * **Substituir os pinheiros:** remover os pinheiros atuais e trocar por árvores que combinem com deserto/fronteira (*Wild Arms 2* — ex.: árvores secas retorcidas, acácias/algarobas, yuccas/Joshua trees ou palmeiras de oásis).
  * **Corrigir luz da lanterna do Vesper:** realinhar a posição do ponto de luz/brilho do Cartógrafo Vesper para ficar exatamente sobre a lanterna dele.
  * **Refazer o Moinho:** criar um moinho muito mais detalhado, crível e funcional/usual (estrutura, pás articuladas girando, eixo/engrenagens em latão/madeira).
  * **Background panorâmico ao redor do mapa:** expandir e enriquecer o horizonte em volta do mapa (não precisa ser geometria ultra-detalhada, apenas um fundo em camadas que transmita forte sensação de mundo vasto ao jogador).
  * **Rotacionar o Mural de Troféus:** girar o mural no acampamento para que fique voltado **de frente para o lago** (alinhando também a orientação dos troféus expostos).
  * **Caminho / calçada do Portão ao Píer:** aplicar um terreno mais escuro/trilhado no trecho entre o Portal de Entrada e o Píer, deixando claro visualmente o caminho principal de circulação.
  * **Reorganizar e triplicar a área do Acampamento (3×):** expandir o platô do acampamento para **3× o tamanho atual**, redistribuindo Ark/Oficina, Estaleiro, Fogueira, Mural, Moinho e Vesper de forma espaçosa, organizada e de fácil acesso, já reservando área nobre para a futura **Casa do Jogador** *(envolve também `wild-physics` para novos `WALK_RECTS`/obstáculos e `wild-systems` para coordenadas em `data.js`)*.
  * **Mais vida no mapa (Fauna & Evento Raro):** adicionar animais rondando as áreas ao redor — como **lobos** que surgem e atravessam o entorno e outros animais de deserto — além de um evento **bem raro** em que um **Golem antigo aparece voando** pelos céus (*Wild Arms 2*).

---

## 2. Novos Encontros, Acampamento & Expansões de Conteúdo

### 2.1 Upgrades do Acampamento no Ark, Recursos & Casa do Jogador
* **Especialistas:** `wild-systems` (`prototype/data.js`, `prototype/systems.js`), `wild-graphics` (`prototype/world3d.js`, `prototype/textures.js`), `wild-physics` (`prototype/physics.js`), `wild-audio` (`prototype/audio.js`) e **Diretor Macro**
* **Recursos e Upgrades no Ark:**
  * Adicionar seção de **Upgrades do Acampamento** na oficina do Ark.
  * Introduzir recursos coletáveis no mapa, começando por **Madeira Velha** no Mapa 1.0 para construir a **Casa do Jogador** (com espaço para novos materiais em mapas futuros irem ampliando e evoluindo a casa).
* **Casa do Jogador (Exterior + Interior):**
  * **Estrutura inicial:** cabana simples no acampamento com **chaminé metálica visível do lado de fora** (saindo do aquecedor antigo interno).
  * **Cama de palha no chão:** interativa para **salvar o jogo** ou **dormir** (passar o tempo / trocar fase do dia).
  * **Janela com feixe de luz dinâmico:** efeito visual de **luz do sol entrando durante o dia** e **luz da lua entrando à noite** (acompanhando o ciclo de horários).
  * **Baú:** posicionado no interior *(inicialmente sem utilidade, reservado para expansão futura)*.
  * **Quadro de Peixe:** interativo, permitindo ao jogador **escolher qual espécie/peixe capturado ficará exposto** no quadro da parede.
  * **Aquecedor antigo:** conectado à **chaminé metálica** que atravessa o teto/parede e é visível pelo lado de fora da casa.

### 2.2 Chefe Polvo Gigante (*Wild Arms 2*) *(A discutir detalhes de design)*
* **Especialistas:** `wild-graphics`, `wild-fishing`, `wild-physics`, `wild-audio`, `wild-systems`
* **Conceito:**
  * Chefe **Polvo Gigante** estilizado no tema *Wild Arms 2* (criatura antiga/fantástica, ruínas/runas/latão).
  * Durante a batalha, o polvo usa seus **8 tentáculos** e **joga tinta** no jogador.
  * **Mecânica principal:** o jogador precisa "pescar" os **8 tentáculos** do polvo, acertando a isca nas pontas dos tentáculos e coletando-os **1 a 1**; os **2 últimos tentáculos se movem**, elevando a tensão e exigindo mira e timing.
  * *Nota:* discutir detalhes de enquadramento, efeito visual da tinta, ritmo da luta e recompensa antes da implementação (ideal usar `/grill-me` + `/plan`).

### 2.3 Mundo 2 — Gruta Celestial *(Na memória — pós-Barco com 2 Turbinas)*
* **Especialistas:** Todos os 5 especialistas em paralelo + **Diretor Macro**
* **Conceito:**
  * Acessado subindo a cachoeira com o **Barco Escalador de Cachoeira (madeira + 2 turbinas metálicas)** construído no Estaleiro com os 10 Fragmentos do Passado.
  * **Cenário:** caverna cristalina com lago interno, cristais espalhados, **fábrica abandonada** de mineração e processamento de cristais à beira do lago, e um **redemoinho inacessível** (base física `sampleWhirlpoolField` já pronta em `prototype/physics.js`) reservado para a passagem à **Fase 3**.
  * **Proporção de gameplay:** 80% pesca / 20% exploração.
