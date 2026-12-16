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

---

## 2. Novos Encontros & Expansões de Conteúdo

### 2.1 Chefe Polvo Gigante (*Wild Arms 2*) *(A discutir detalhes de design)*
* **Especialistas:** `wild-graphics`, `wild-fishing`, `wild-physics`, `wild-audio`, `wild-systems`
* **Conceito:**
  * Chefe **Polvo Gigante** estilizado no tema *Wild Arms 2* (criatura antiga/fantástica, ruínas/runas/latão).
  * Durante a batalha, o polvo usa seus **8 tentáculos** e **joga tinta** no jogador.
  * **Mecânica principal:** o jogador precisa "pescar" os **8 tentáculos** do polvo, acertando a isca nas pontas dos tentáculos e coletando-os **1 a 1**; os **2 últimos tentáculos se movem**, elevando a tensão e exigindo mira e timing.
  * *Nota:* discutir detalhes de enquadramento, efeito visual da tinta, ritmo da luta e recompensa antes da implementação (ideal usar `/grill-me` + `/plan`).

### 2.2 Mundo 2 — Gruta Celestial *(Na memória — pós-Barco com 2 Turbinas)*
* **Especialistas:** Todos os 5 especialistas em paralelo + **Diretor Macro**
* **Conceito:**
  * Acessado subindo a cachoeira com o **Barco Escalador de Cachoeira (madeira + 2 turbinas metálicas)** construído no Estaleiro com os 10 Fragmentos do Passado.
  * **Cenário:** caverna cristalina com lago interno, cristais espalhados, **fábrica abandonada** de mineração e processamento de cristais à beira do lago, e um **redemoinho inacessível** (base física `sampleWhirlpoolField` já pronta em `prototype/physics.js`) reservado para a passagem à **Fase 3**.
  * **Proporção de gameplay:** 80% pesca / 20% exploração.
