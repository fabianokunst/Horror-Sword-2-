# Horror Sword — O Caçador da Noite

Jogo de ação em mundo aberto com clima gótico (Drácula / Van Helsing), feito em **Three.js** com visual estilo PlayStation 1.

**Idiomas:** português e inglês. Na primeira visita o jogo segue o idioma do navegador; o botão IDIOMA / LANGUAGE na tela de título troca (recarrega a página; ele some depois que a caçada começa para não interromper). Os textos ficam lado a lado no código como `L('português', 'English')` ([`src/i18n.js`](src/i18n.js)); os do `index.html` são trocados por `translatePage()`. Ao escrever um texto novo, coloque as duas versões.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/
```

O jogo precisa do build: abrir o `index.html` da raiz direto (ou servir a raiz do repositório) não funciona, porque ele aponta para `src/` e importa `three` do `node_modules`.

### Teste automático

```bash
npm test         # alguns minutos: monta uma cópia de desenvolvimento, joga no Chrome sem janela e confere o básico
```

[`tests/smoke.mjs`](tests/smoke.mjs) gera um build de desenvolvimento numa pasta temporária (mantém o gancho `window.__hs`), serve numa porta livre e joga no Chrome instalado (variável `CHROME_PATH` para escolher outro). Falha se houver qualquer erro na página ou se quebrar: início da caçada, vez de atacar, aviso de golpe, esquiva perfeita e contra-ataque, runas (efeitos dos golpes e Arte), trilha da espada e criaturas mortas caídas no chão, trava de alvo, colisão da câmera, a vista isométrica (ângulo certo e a silhueta do caçador aparecendo através de uma casa), criaturas contornando uma casa, a rota até o objetivo (pelas estradas e pela ponte) com o marcador na tela, o mapa do vale (abrir e fechar no teclado, no controle e no toque, com a caçada pausada) e o layout dos botões de toque. [`tests/stories.mjs`](tests/stories.mjs) confere as histórias de Borgo, a forja, o diário, as relíquias, os arremessos, os presságios, os encontros na estrada e os truques do Conde. As três partes do teste rodam ao mesmo tempo, cada uma no seu navegador. Como usa pasta e porta próprias, várias sessões podem rodar ao mesmo tempo. As páginas do teste ignoram controles de verdade ligados ao computador (o Chrome sem janela também os enxerga e um botão apertado iniciaria a caçada sozinho); o teste do controle usa um controle simulado.

### Publicar

`npm run build` gera a pasta `dist/`, que roda em qualquer servidor de arquivos estáticos. O `vite.config.js` usa `base: './'`, então o build funciona em qualquer subcaminho.

## Controles

| Tecla | Ação |
|---|---|
| WASD / Mouse | mover / câmera |
| Shift | correr |
| Espaço | pular |
| Clique esquerdo | espada (combo de 3 golpes, mira assistida). **Segurar e soltar:** golpe carregado · **no ar:** mergulho · **logo após esquiva ou corrida:** estocada |
| Clique direito / Ctrl | esquiva com invencibilidade |
| Q / F / botão do meio | besta de prata (6 virotes, recarregam sozinhos) |
| R | travar alvo (câmera, espada e besta miram a criatura; um movimento rápido do mouse para o lado troca de alvo) |
| V | **Arte** da lâmina, com a barra de Fúria cheia (veja Runas e Fúria) |
| 1–6 / X / roda do mouse | escolher / trocar a **runa** da espada |
| Tab / I | inventário (no celular: botão ITENS) |
| Mouse nas telas de escolha | no inventário, nas cartas de dom e no mercador aparece um ponteiro em forma de espada: aponte (ele fica dourado sobre o que dá para clicar) e clique; botão direito volta |
| G / H | arremessar o que está na mão / trocar entre pedra, pote de fogo e sal consagrado |
| E | pegar item brilhando no chão · rezar no santuário · conversar · usar o que está por perto |
| J | **diário**: histórias, páginas encontradas e relíquias |
| M | **mapa do vale** (M de novo ou clique direito fecha; veja Mapa e guia) |
| C | troca a câmera: terceira pessoa ⇄ isométrica (veja Vista isométrica) |
| N | liga/desliga o som (também há o botão SOM no menu) |
| Esc | pausa |

### Controle (Xbox, PlayStation e similares)

| Botão | Ação |
|---|---|
| Analógico esquerdo / direito | mover / câmera |
| A (✕) | pular · nos menus: confirmar / CAÇAR / CONTINUAR |
| B (◯) | esquiva · nos menus: voltar |
| X (▢) | espada (segure para o combo) |
| RB | golpe carregado (segure e solte; no ar, mergulho) |
| Y (△) | besta |
| RT | Arte da lâmina (Fúria cheia) |
| Direcional ◀ ▶ | trocar a runa da espada |
| LB | travar alvo |
| R3 | arremessar (toque) · trocar o arremesso (segure) |
| LT / L3 | correr (segurando) |
| Direcional ↑ | pegar item · no inventário e nas cartas de dom: mover o cursor |
| Direcional ↓ | mapa do vale (B ou ↓ fecha; Y abre o diário) |
| Back / Select | inventário |
| Start | pausa / continuar |

O controle vibra ao levar golpe e na esquiva perfeita (onde o navegador permite). Em **Configurações → Controles** dá para trocar a perspectiva (terceira pessoa ou isométrica, veja abaixo), mudar a sensibilidade da câmera (mouse, toque e controle), inverter o eixo vertical e desligar a vibração; em **Mapa**, se o minimapa gira com a câmera e se o marcador do objetivo aparece na tela; em **Som**, os volumes de música, efeitos e ambiente.

**Vista isométrica** (**C** durante a caçada, ou Configurações → Controles → Perspectiva, que guarda a mesma escolha; no controle e no toque, só pelo menu): a câmera sobe e olha o caçador de cima, no ângulo isométrico de verdade (35°), começando na diagonal mais próxima. Mouse, analógico direito e o lado direito da tela ainda giram a vista em volta dele, mas ela não inclina e não gira sozinha com o alvo travado. Sem alvo, espada, besta e R miram para onde o caçador anda ou está virado. Quando uma casa, árvore ou morro fica entre a câmera e ele, a silhueta do caçador aparece através, pontilhada na cor do título.

### Celular e tablet

Funciona de celulares pequenos (iPhone SE) a monitores ultrawide, em paisagem ou retrato (paisagem é recomendada). Em tela de toque os controles aparecem sozinhos:

| Toque | Ação |
|---|---|
| Arrastar no lado esquerdo | analógico flutuante para mover |
| Arrastar no lado direito | câmera (dá para mover e girar ao mesmo tempo) |
| Botão da espada | golpe; segure para o combo completo |
| ESQUIVA / BESTA / PULO | como no teclado (o número na besta é a munição) |
| ALVO | trava/solta o alvo (aceso enquanto travado); deslizar rápido no lado direito troca de alvo |
| ARTE | Arte da lâmina (o botão acende quando a Fúria enche) |
| RUNA | troca a runa da espada (mostra o símbolo da runa na lâmina) |
| PESADO | segure e solte: golpe carregado; no ar, mergulho |
| LANÇAR | arremessa; toque no nome do item, no canto, para trocar |
| CORRER | liga a corrida; desliga ao soltar o analógico |
| ITENS / ❚❚ | inventário / pausa |
| Toque no aviso do item | pegar item |
| Toque no minimapa | mapa do vale (toque de novo para voltar; o botão DIÁRIO abre o diário) |

Ao tocar em CAÇAR o jogo entra em tela cheia (no Android também trava em paisagem). Se o app for para segundo plano, o jogo pausa. Usar mouse/teclado ou toque no meio da partida troca o esquema de controle automaticamente.

**Instalar como app e jogar offline:** o site é um PWA. No Android/Chrome, use "Instalar app" (ou "Adicionar à tela inicial"); no iPhone, Compartilhar → "Adicionar à Tela de Início"; no computador, o ícone de instalar na barra de endereço. Depois da primeira visita o jogo abre sem internet. Os ícones são desenhados por código em [`scripts/make-icons.mjs`](scripts/make-icons.mjs) (`npm run icons` regrava `public/*.png`) e o `dist/sw.js` é gerado no build pelo plugin em [`vite.config.js`](vite.config.js), com a lista exata de arquivos e um nome de cache que muda a cada versão (páginas: rede primeiro; arquivos: cache primeiro).

## Combate

- **Aviso de golpe:** quando uma criatura começa um ataque, o corpo pisca em vermelho e um brilho vermelho acende nos olhos até o golpe cair (além do som de aviso). O lobisomem se agacha antes do salto e pula para onde você estava no fim do agachamento.
- **Um botão, vários golpes:** o combo no chão; o **golpe carregado** (segurar), largo e forte, que arremessa criaturas e quebra armaduras; a **estocada**, longa e rápida, logo depois de uma esquiva ou no meio da corrida; o **mergulho**, de cima para baixo, no ar. Golpes seguidos quebram o **equilíbrio** da criatura (a barra fina sob a vida das grandes) e a deixam aberta por um instante.
- **Perigos no chão:** todo ataque pesado aparece antes como uma área vermelha que vai se enchendo. Poças de veneno, fogo, sangue, gelo ou chão santo ferem quem pisa nelas, e várias também ferem as criaturas.
- **Arremessos:** a **pedra** não acaba, atordoa por um instante e o barulho atrai quem caça pelo ouvido; o **pote de fogo** estoura e deixa o chão em chamas; o **sal consagrado** faz um círculo onde as criaturas queimam. Os dois últimos (até 5 de cada) vêm do mercador, de baús e de quem cai.
- **A noite respira:** calmaria, criaturas soltas, uma **onda** (horda saindo da terra, enxame do céu, matilha pelos dois flancos, vampiros na névoa, um cortejo pela estrada...) e calmaria de novo. De dia o vale fica quase quieto.
- **Elites** têm um poder com nome sobre a cabeça e cor própria: Veloz, Sanguessuga, Explosivo, Blindado (só golpes pesados quebram a armadura), Gélido, Peçonhento, Tormentoso, Invocador, Protetor e Espectral. Cada um pede uma resposta diferente.
- **Sequência de abates:** cada criatura abatida a tempo mantém a sequência. Quanto maior, mais rápido a Fúria enche e mais almas caem; uma boa sequência paga um bônus ao terminar.
- **Vez de atacar:** só algumas criaturas atacam ao mesmo tempo; as outras rondam em volta esperando a vez. Peregrino 2, Caçador 3, Van Helsing 3, Pesadelo 4, e +1 por ciclo de novo jogo+ (até +2). Chefes não esperam.
- **Esquiva perfeita:** esquivar no último instante antes do golpe (até 0,25 s antes) deixa as criaturas em câmera lenta por ~1 s (a imagem esfria), devolve stamina e abre uma janela de contra-ataque em que a espada causa 1,75× de dano.
- **Golpes especiais:** o **vampiro** dá uma investida rápida em linha reta a meia distância (se encolhe e os olhos brilham antes); a **noiva** grita quando você está perto — sem esquiva, o caçador fica atordoado por um instante; a **bruxa** (nova, a partir do capítulo III) fica a 8–13 m, lança fogo-fátuo verde que persegue um pouco e foge quando você se aproxima — a besta é a melhor resposta. Todos dão para interromper com um golpe e contam na vez de atacar.
- **O Conde em três fases** (marcadas na barra de vida): **I** golpes e teleporte em névoa com morcegos; **II** (abaixo de 66%) ele vira névoa por um instante (intocável), chama morcegos e passa a lançar leques de 3 orbes de sangue quando você se afasta — com o mesmo brilho nos olhos antes, e também dá para fazer esquiva perfeita neles; **III** (abaixo de 33%) fúria: aura vermelha, mais rápido, golpe duplo, teleporta mais e lança 5 orbes. Um golpe enorme não pula fases. Entre um golpe e outro ele tem **truques**, um de cada vez, e cada um pede uma resposta: a capa que varre tudo em volta; a chuva de sangue que cai onde o caçador está; as faixas do chão que acendem alternadas; os reflexos (só o verdadeiro sangra); o elo que bebe a sua vida, cortado com a besta, com um golpe ou com a fonte no meio; e a escuridão, de onde ele sai três vezes. Antes do duelo ele tem algo a dizer sobre o que você fez no vale, e a tela de vitória conta o que foi feito de cada um.
- **Cada criatura, um problema diferente:**

  | Criatura | Como vencer |
  |---|---|
  | Esqueleto | o escudo barra a frente: golpe carregado, mergulho, arremesso ou pelas costas; caído, levanta mais uma vez se os ossos não forem quebrados |
  | Arqueiro Ossudo | mantém distância; a lâmina devolve as flechas |
  | Aparição | só pode ser ferida enquanto ataca, ou à luz de uma fogueira ou em chão sagrado |
  | Gárgula | dorme em pedra até alguém chegar perto, mergulha do céu e fica presa no chão quando erra |
  | Espantalho | só anda quando ninguém está olhando; qualquer fogo o devora |
  | Escutador | cego, caça pelo barulho: ande devagar, ou jogue uma pedra para longe |
  | Ladrão de Almas | foge com um saco de almas; alcance-o antes que cave a saída |
  | Cavaleiro sem Cabeça | investe em linha reta: faça-o bater numa árvore; sem o cavalo, continua a pé |

  Na primeira vez que uma criatura nova aparece, uma linha na tela dá a dica.
- **Caminhos:** criaturas a pé que não enxergam o caçador (uma casa, um muro, a cerca do cemitério no caminho) dão a volta pelo obstáculo em vez de empacar nele. O lobisomem só salta com o caminho livre, e o vampiro reaparece em chão aberto atrás de você ou, com uma parede às suas costas, pelos lados. Morcegos e noivas voam por cima de tudo.
- **Travar alvo:** R (ALVO no toque) trava a criatura para onde a câmera aponta ou a mais próxima. A câmera acompanha, o caçador fica de frente para ela ao andar (correr quebra) e espada e besta miram nela. Quando ela morre, a trava passa para a criatura mais próxima; longe demais (34 m), solta.
- **Runas e Fúria:** a espada recebe **runas** que mudam a cor da lâmina, o efeito de cada golpe e o golpe especial. Cada capítulo concluído revela uma (a nova já entra na lâmina); troque com 1–6, X ou a roda do mouse (◀ ▶ no controle, RUNA no toque). A linha da runa fica sob as barras de vida e stamina: símbolo, nome e nível, as runas encontradas e a **barra de Fúria**.

  | Runa | Capítulo | Cada golpe | Arte (V / RT / ARTE) | Maestria III |
  |---|---|---|---|---|
  | † Aço | início | — | **Lâmina Giratória**: giro que corta tudo em volta | — |
  | ✹ Brasa | I | incendeia (dano contínuo; feras queimam 50% mais) | **Círculo de Brasas**: onda de fogo em volta | o fogo pula para as vizinhas quando uma cai queimando |
  | ❦ Sangria | II | cura o caçador; cada criatura abatida cura mais | **Lua Crescente**: lâmina de sangue que voa à frente, atravessa a fila e cura a cada criatura | abates curam o dobro |
  | ↯ Tempestade | III | o 3º golpe do combo e o contra-ataque soltam um raio que pula entre as criaturas | **Juízo dos Céus**: raios caem sobre as criaturas em volta e as atordoam | os raios em corrente atordoam |
  | ❄ Geada | IV | gela e deixa lenta; no 3º acerto congela (sem se mexer, +50% de dano recebido; o Conde só por um instante) | **Inverno Eterno**: sopro gelado que congela tudo à frente | congeladas estilhaçam ao cair e gelam as vizinhas |
  | ☼ Aurora | V | marca um selo de luz: a criatura explode ao cair (mortos-vivos sofrem 50% mais) | **Amanhecer**: clarão que cega tudo em volta, sela e queima os mortos-vivos | as explosões selam quem atingem (reação em cadeia) |

  A **Fúria** enche com golpes de espada (até 3 criaturas por golpe; contra-ataques valem mais), abates e esquivas perfeitas. Cheia, a barra pulsa e a Arte da runa na lâmina fica pronta: durante ela o caçador não leva dano, e a Arte também quebra caixões. Os abates feitos com uma runa na lâmina dão **maestria** a ela (II com 25 abates, III com 70; elites contam 3, chefes 10), e cada nível fortalece o efeito e a Arte. O nível máximo é III no primeiro ciclo; cada ciclo de novo jogo+ desperta mais um (IV, depois V, com 140 e 240 abates). O **Incenso de Ira** (mercador, pelo vale ou caído de criaturas) enche a Fúria na hora.

## Campanha

A caçada é dividida em capítulos; cada um tem um objetivo (linha no topo da tela, alvo ◆ no minimapa e na tela; veja Mapa e guia):

| Cap. | Nome | Objetivo |
|---|---|---|
| I | A Primeira Noite | acender as três fogueiras de Borgo; depois, sobreviver até o amanhecer lutando perto do fogo, que cura o caçador e queima as criaturas |
| II | O Cemitério | quebrar os três túmulos profanados (o último acorda o Coveiro); depois, destruir o caixão |
| III | Uivos no Moinho | caçar os três batedores da matilha, cada um com um poder; depois, enfrentar o Lobo Alfa junto ao caixão |
| IV | As Noivas da Abadia | apagar as três velas negras, cada uma guardada por uma noiva diferente; depois, a Abadessa e o caixão |
| V | Lua de Sangue | purificar os três altares de sangue, resistindo dentro do círculo; depois, derrubar os dois vigias do portão do castelo |
| VI | O Conde Drácula | invadir o pátio e derrotar o Conde |

Só o caixão do capítulo atual pode ser quebrado. A cada capítulo as criaturas ganham vida/dano e a chance de virem como **elite** (maiores, com brilho vermelho, 3× almas). Ao derrotar o Conde começa o **Ciclo II** (novo jogo+): tudo volta ao lugar, mais forte, com todas as criaturas soltas desde o capítulo I; o ciclo se repete sem limite.

**Dificuldade** (escolhida ao começar uma caçada nova):

| | Criaturas | Ao cair |
|---|---|---|
| Peregrino | 70% vida, 60% dano | volta ao último checkpoint (início do capítulo ou último santuário) mantendo a experiência |
| Caçador | normal | volta ao último checkpoint, no nível dele |
| Van Helsing | +40% vida, +35% dano, mais criaturas e elites, +25% XP | igual ao Caçador |
| Pesadelo | +80% vida, +70% dano, +50% XP | o save é apagado (fica só o recorde) |

**Evolução:** almas dão experiência; cada nível dá +4 de vida, +2% de dano e a escolha de 1 entre 3 **dons** (vigor, couraça, fôlego, lâmina rúnica, alcance, golpe de misericórdia, sede de sangue, colheita de almas, aljava, prata benta, mãos ágeis, virote perfurante, passo fantasma, pés ligeiros, ira santa (Fúria enche mais rápido), ressonância (efeitos das runas mais fortes), mestre de armas (Artes mais fortes); cada um com vários níveis). Concluir um capítulo dá meio nível de bônus. Os títulos mudam a cor da lâmina, da lanterna e dos golpes: Aprendiz (ciano) → Juramentado (nv 5, ouro) → Matador de Vampiros (10, carmesim) → Inquisidor (15, violeta) → Lenda da Noite (22, prata). No level-up o jogo pausa: toque/clique na carta, teclas 1-2-3 ou mova o mouse e clique.

**Presságios:** a partir da segunda noite, ao anoitecer, o caçador escolhe uma entre três cartas. Cada uma piora a noite de um jeito e paga por isso de outro, até o amanhecer: Noite de Asas, Névoa Cega, Noite Faminta, Lua de Ferro, Noite em Brasa, Terra Inquieta, Corte Sombria, Chuva de Estrelas e Dança das Lâminas. As mesmas cartas não voltam na noite seguinte, e a Lua de Sangue e o duelo final não têm presságio.

**Encontros na estrada:** à noite, longe de Borgo e fora dos duelos, o vale apronta alguma coisa, sem repetir as duas últimas: uma **estrela cadente** que é preciso alcançar antes que esfrie; um **baú amaldiçoado** que chama criaturas e só abre para quem aguenta dentro do círculo; um **duelo** com alguém parado no meio da estrada; um **morador cercado** (os salvos voltam para Borgo e enchem a praça); e o **homem do guarda-chuva**, com três ofertas não muito justas.

## Borgo e suas histórias

Sete moradores têm nome, retrato e coisas diferentes a dizer em cada capítulo. Alguns pedem favores (**!** sobre a cabeça e no mapa), e nenhum se resolve do mesmo jeito que o outro. Vale conversar para saber mais; o diário (**J**) guarda cada passo e nada disso é obrigatório para terminar a caçada.

| História | O que se faz |
|---|---|
| O Cachecol Vermelho | seguir pegadas e trazer Matei para casa, assustado, no ritmo dele |
| O Enforcado Inocente | juntar três pistas, dizer um nome ao fantasma e decidir o que contar (três finais) |
| Os Quatro Sinos | tocar com a espada os sinos da estrada do cemitério, na ordem escondida num verso e nas inscrições; o toque errado acorda os mortos |
| Flores que Escutam | colher flores da lua à noite, no lago, sem correr |
| Ferraduras em Brasa | seguir as marcas de casco pelas estradas e derrubar o Cavaleiro sem Cabeça |
| O Diário de Van Helsing | achar as oito páginas perdidas pelo vale; o diário dá uma pista de onde está cada uma |

- **Relíquias:** as histórias, os segredos e as criaturas mais raras deixam relíquias, cada uma com um poder próprio (sobreviver a um golpe mortal uma vez por noite, deixar fogo ao correr, absorver um golpe inteiro...). Dá para usar três ao mesmo tempo, escolhidas no diário.
- **Forja de Radu:** almas melhoram a lâmina (+12% de dano), a besta (+20% de dano e recarga mais rápida) e o casaco (-7% de dano recebido), até quatro vezes cada (35, 80, 150 e 260 almas).
- **Confissão:** por 60 almas, o Padre Anselmo devolve os dons para escolher de novo.
- **Remédio:** Baba Dochia entrega um por noite depois de receber as flores.

## Catacumbas

Debaixo do Cemitério dos Esquecidos há um lugar inteiro que não é obrigatório: **E** na porta do mausoléu (⚰ no mapa), a qualquer hora em que não haja um guardião por perto. Lá embaixo não há dia, noite nem clima. São salas com armadilhas, enigmas, emboscadas, uma passagem alagada, um quarto escondido e, no fundo, o **Rei dos Ossos**; as respostas estão escritas nas paredes. O mapa (M) mostra a planta do que já foi visto, há um lugar de descanso antes do trono, e o progresso fica guardado: dá para sair e voltar. Nicu, o coveiro, sabe alguma coisa a respeito. A cada ciclo o rei acorda de novo.

## O vale

- **Clima:** céu limpo, névoa, chuva e tempestade se revezam, e perto do castelo caem cinzas. Mexe de leve na caçada: na chuva o fogo apaga antes, na névoa quem está longe perde o seu rastro, e na tempestade um raio às vezes escolhe uma criatura.
- **Vida miúda:** capim, samambaias e flores que se mexem com o vento, corvos que levantam voo quando alguém chega, ratos, mariposas nos lampiões, fumaça nas chaminés, folhas, fogos-fátuos sobre os túmulos. Caixotes, barris e urnas quebram com a espada e às vezes guardam alguma coisa.
- **Céu:** nuvens, serras ao longe, fases da lua e, em noites limpas, estrelas cadentes.
- **À beira da estrada:** acampamentos frios, túmulos, ruínas, carroças quebradas e placas entre um lugar e outro.

**Mapa e guia:** quando o objetivo é um lugar (os caixões, o pátio do castelo), o jogo mostra o caminho de três jeitos:

- **Na tela:** um ◆ dourado com a distância flutua sobre o objetivo; fora da vista, ele fica preso na borda com uma seta para o lado certo (embaixo quando está às suas costas).
- **Minimapa:** um recorte do mesmo pergaminho do mapa do vale (estradas, florestas, rio, os desenhos dos lugares), com o nome curto de cada lugar (Borgo, Ponte, Moinho...), santuários, mercador, criaturas em pontos vermelhos e o caminho até o objetivo tracejado em vermelho. Gira com a câmera: para cima é para onde você olha, e a ficha escura com **N** na borda aponta o norte. O objetivo aparece como ◆ vermelho; fora do alcance, uma seta vermelha na borda mostra a direção e a distância. Embaixo dele aparecem a tecla do mapa e o nome do lugar onde você está.
- **Mapa do vale** (M, ↓ no controle ou toque no minimapa): o vale inteiro desenhado em pergaminho, com relevo, rio, florestas, estradas e o nome de cada lugar, os santuários (apagados depois de usados na noite), o mercador, os caixões do Conde (riscados quando destruídos), você e, em tinta vermelha, o objetivo e o caminho até ele. A caçada pausa enquanto ele está aberto.

A rota (`src/route.js`) segue as estradas sempre que isso compensa em vez de cortar pelo mato: atravessa o rio pela ponte e só sai da estrada no último trecho. Se um muro ou uma casa fica no caminho, ela dá a volta até o portão. Em **Configurações → Mapa** dá para fixar o norte no minimapa e esconder o marcador da tela.

**Santuários e mercador:** os 8 santuários de beira de estrada (✝ dourado no minimapa) são pontos de descanso: **E** (toque no aviso, ou ↑ no controle) para rezar — vida, stamina e virotes cheios e o progresso é salvo ali, então ao cair você volta ao último santuário. Cada santuário atende uma vez por noite (a luz fica fraca depois). As almas (✦ no HUD) são também moeda: o **mercador** na praça de Borgo (¤ no minimapa) vende Erva Verde (8), Erva Vermelha (10), Água Benta (18), Ervas Mistas V+R (30) e Incenso de Ira (25, enche a Fúria), pote de fogo (12) e sal consagrado (14). O jogo pausa enquanto a loja está aberta (números / ← → Enter / toque / controle).

**Save:** fica no `localStorage` do navegador (`horror-sword:save`, recordes em `horror-sword:records`). O checkpoint é gravado ao começar e ao concluir cada capítulo e ao rezar num santuário (posição, hora do dia, nível, dons, inventário, almas, runas e maestria). No menu aparece CONTINUAR com o resumo do save, ou "Nova caçada" para escolher outra dificuldade.

## Estrutura

- `src/ps1.js` — pipeline retrô: baixa resolução com pixels inteiros, vertex snapping, texturas afins/reduzidas, paletas com dithering (Bayer 2×2/4×4/8×8 ou ruído), filtro de monitor CRT e o acabamento liso (sombreamento suave, texturas filtradas, antisserrilhado e sombras suaves, usado pela predefinição "3D limpo"); materiais e texturas procedurais.
- `src/fog.js` — névoa do vale, no lugar da névoa do three.js em todos os materiais: medida pela distância até o olho (na vista isométrica, um ponto logo atrás da cabeça do caçador em vez da câmera lá no alto; girar a câmera não faz nada aparecer ou sumir nas bordas de telas largas), espessa até alguns metros acima do chão do caçador e rala acima disso, então o monte do castelo, as colinas e a serra saem dela juntos (o castelo não fica mais flutuando sobre um morro já sumido); à noite as luzes (janelas, lampiões, olhos) atravessam o escuro bem mais longe. `main.js` ajusta tudo pela hora do dia.
- `src/settings.js` — painel de configurações (botão no menu/pausa): predefinições (TV de tubo, PS1 puro, Monitor arcade, Pixel sombrio, Daguerreótipo, Nítido e 3D limpo) e ajuste ao vivo de resolução, cores, acabamento, texturas, dithering e CRT, mais perspectiva (terceira pessoa ou isométrica), sensibilidade da câmera, eixo invertido, vibração e volumes de música/efeitos/ambiente, salvo no `localStorage`.
- `src/world.js` — vale desenhado à mão e fechado por montanhas: relevo projetado (rio, lago, colinas, monte do castelo), terreno pintado, estradas, florestas, minimapa pré-renderizado, colisão em grade, ponte caminhável (`groundAt`), caixões/portão/arena e pool de luzes pontuais.
- `src/structures.js` — construções únicas: Vilarejo de Borgo (casas enxaimel, igreja, poço, feira), Cemitério dos Esquecidos (mausoléu, anjo), Moinho Queimado (pás girando), Abadia de São Miguel (rosácea), Colina da Forca, Ponte do Rio Argeș, santuários e o Castelo Drácula. As peças soltas que elas usam (caixotes, cercas, cruzes, ruínas...) estão em `src/pieces.js`, e o que há à beira das estradas, em `src/wayside.js`.
- `src/surfaces.js` — texturas do vale em pixel art, desenhadas por código e guardadas numa textura só, para uma construção inteira misturar pedra, madeira, reboco, telha e capim num único desenho.
- `src/sky.js` — céu em faixas com dithering, nuvens, serras, lua com fases e estrelas cadentes. `src/weather.js` — clima. `src/valley.js` — vida miúda e o que se quebra. `src/quads.js` — figuras que encaram a câmera ou deitam no chão, quantas forem, num desenho só.
- `src/characters.js` — personagens com malha contínua e esqueleto (`SkinnedMesh`): tubos e elipsoides suaves fundidos numa malha só, pesos de skinning calculados por distância aos ossos; acessórios rígidos (espada, chapéu, coroa, besta nas costas e na mão) presos aos ossos; a aba do casaco do caçador tem osso próprio para esvoaçar.
- `src/anim.js` — ferramentas de animação procedural: `Poser` (cada quadro a animação escreve a pose inteira; trocar de ação faz uma transição suave a partir da pose na tela, e o corpo pode inclinar em torno de qualquer ponto, como os pés ou o meio do corpo), quadros-chave (`clip`/`sample`, com espelhamento esquerda/direita), molas para movimento secundário e recuos, passada e pés nivelados com o chão.
- `src/hunteranim.js` — animação do caçador: passada que segue a direção real (de lado e de costas com o alvo travado), quadril e ombros torcendo, inclinação na velocidade, na aceleração e nas curvas, espada arrastando baixa na corrida; guarda de esgrima que respira e, parado alguns segundos, gira a espada e a apoia no ombro; combo com preparo, golpe, acompanhamento e um passo à frente em cada golpe; Artes (giro com o braço estendido, salto com cambalhota e golpe no chão), rolamento encolhido no chão, pulo/queda/aterrissagem, saque rápido da besta, recuo ao levar golpe, mãos nos ouvidos no grito da noiva, nado e morte (cambaleia, cai de joelhos e tomba de cara no chão); casaco e cachecol em molas; pontas da lâmina para a trilha do golpe.
- `src/creatureanim.js` — animação das criaturas, cada uma com seu jeito: carniçal mancando, cabeça tombando e com tiques, golpe com os dois braços; vampiro deslizando com as garras prontas, golpe alternando os braços, agachamento antes da investida e voo rasante; lobisomem de quatro (passo que vira galope), rondando baixo enquanto espera, empinando para o golpe duplo, tremendo antes do salto, esticado no ar e amassando ao cair; noiva flutuando com o vestido ondulando e asas batendo de verdade, cabeça jogada para trás para gritar; bruxa curvada no cajado, erguendo a lanterna para lançar; morcego com batida assimétrica, inclinando nas curvas e fechando as asas no mergulho; o Conde ergue os braços para lançar e cruza-os ao mudar de fase. Todas recuam ao levar golpe, e as que andam tombam no chão ao morrer.
- `src/models.js` — primitivas (caixa, cilindro, frontão) e `bake()` para construções e acessórios.
- `src/player.js` — movimento, combo, esquiva, besta, tempo das Artes (`startArt`); atributos vindos dos dons (`applyStats`), cor do título (`setRank`) e da runa (`setRuneColor`).
- `src/runes.js`, `src/runes.css` — runas da espada: catálogo, efeito de cada golpe, barra de Fúria, Artes (anel de fogo, lâmina de sangue, raios, sopro gelado, clarão), maestria por abates (gravada no save) e a linha da runa no HUD.
- `src/enemies.js` — IA (teleporte em névoa, salto do lobisomem, rasante das noivas), aviso visual dos golpes, vez de atacar, detecção da esquiva perfeita e câmera lenta das criaturas, spawns definidos pelo capítulo, escala de dificuldade, elites e guardiões nomeados, almas, virotes; efeitos das runas nas criaturas (fogo, lentidão e congelamento, selo de luz que explode ao cair).
- `src/bestiary/` — as criaturas além das primeiras, um arquivo por família; cada uma registra seu modelo, sua animação, sua voz e seus bandos. `kit.js` traz o que elas compartilham, como o barulho que o caçador faz (`G.noise`).
- `src/count.js` — o duelo final: os truques do Conde, o que ele diz antes e o epílogo.
- `src/crypt.js`, `src/crypt/` — as catacumbas: `plan.js` (planta, paredes, portões e caminhos), `stone.js` e `things.js` (paredes e peças), `rooms.js` (o que há em cada sala), `king.js` (o Rei dos Ossos), `words.js` (inscrições e textos) e `sounds.js`. Ficam longe a leste do vale (x > 600), e `world.js` pergunta a elas pelo chão e pelas paredes quando o caçador está lá (`setRealm`).
- `src/bus.js` — avisos do jogo (abate, golpe, anoitecer, capítulo...): quem faz acontecer emite, quem se interessa escuta, e nenhum sistema precisa conhecer o outro.
- `src/extras.js` — monta os sistemas em volta do núcleo e descreve os ganchos que `main.js` chama em cada um (`start`, `update`, `frame`, `sky`, `swing`, `near`, `marks`). Um sistema novo entra aqui.
- `src/spawner.js` — quem aparece, quando e como: calmaria, subida e onda; os bandos (`PACKS`) se liberam sozinhos conforme o capítulo solta as criaturas deles.
- `src/affixes.js` — poderes das elites. `src/hazards.js` — áreas avisadas, poças e explosões. `src/streak.js` — sequência de abates. `src/combattext.js` — textos sobre as criaturas.
- `src/quests.js` — objetivos físicos dos capítulos: fogueiras, túmulos, velas e altares (usar, quebrar ou resistir dentro do círculo).
- `src/omens.js`, `src/omens.css` — presságios da noite. `src/events.js` — encontros na estrada, um de cada vez.
- `src/relics.js` — relíquias e seus poderes. `src/pouch.js`, `src/pouch.css` — arremessos.
- `src/story/` — Borgo: `people.js` (modelos e animação dos moradores), `talk.js` (caixa de conversa com retrato e escolhas; as falas são roteiros `async`), `tales.js` (moradores, páginas e as seis histórias), `journal.js` (diário), `forge.js` (bigorna de Radu), `strays.js` (moradores em perigo) e `index.js` (junta tudo e grava em `save.story`).
- `src/interact.js`, `src/interact.css` — santuários (rezar: cura, recarga e checkpoint, uma vez por noite) e o mercador de Borgo (loja com almas, aviso na tela tocável).
- `src/nav.js` — navegação das criaturas a pé: grade de 1 m numa janela de 112 m em volta do caçador, desenhada a partir dos círculos de colisão do mundo (refeita a cada 2 m andados ou 1 s), teste de linha de visão e campo de fluxo (Dijkstra em 8 direções) calculado só quando alguma criatura perde o caçador de vista. A guia do objetivo usa a mesma grade para contornar muros e casas.
- `src/route.js` — rota até o objetivo: as estradas viram um grafo (cruzamentos e bifurcações) e o caminho segue por elas quando sair da estrada (mato, morros, rio) sairia mais caro.
- `src/worldmap.js`, `src/worldmap.css` — mapa do vale (`paintSheet` desenha a folha; o minimapa usa a mesma folha sem os nomes, que ele escreve na vertical por cima): o relevo é pintado uma vez (a partir de `heightAt`, com sombreamento e curvas de nível) quando o jogo está ocioso; árvores, montanhas, estradas, desenhos dos lugares e nomes são feitos no tamanho da tela; por cima, a cada quadro, santuários, caixões, o caçador, o objetivo e a rota.
- `src/lockon.js` — trava de alvo: escolha e troca de alvo, marcador sobre a criatura, ângulo da câmera.
- `src/camcollide.js` — colisão da câmera: um raio por quadro da cabeça do caçador até a câmera, contra as construções (malhas grandes como o castelo são divididas em pedaços de 6 m para o raio testar só os triângulos próximos) e o relevo. Paredes e telhados puxam a câmera na hora; ela volta suave quando o caminho abre; colada demais, o caçador some para não tapar a tela. Árvores ficam de fora de propósito (a câmera ficaria entrando e saindo nas florestas).
- `src/isoview.js` — vista isométrica: câmera ortográfica a 35°, girada pelo mesmo controle da câmera; silhueta do caçador através do que fica na frente dele (cópias das malhas dele, desenhadas logo antes dele e só onde a cena já está mais perto da câmera, com pontilhado no estilo PS1); ponto de onde a névoa é medida.
- `src/campaign.js` — capítulos e objetivos, escala por capítulo/ciclo, XP e level-up, checkpoints, morte por dificuldade e novo jogo+.
- `src/progress.js` — dificuldades, dons, títulos, curva de XP e leitura/gravação do save no `localStorage`.
- `src/menu.js`, `src/campaign.css` — painel do menu (continuar / nova caçada / dificuldade) e estilos de XP, toast e cartas de dom.
- `src/inventory.js`, `src/items.js` — inventário à moda antiga da Capcom: 8 espaços, usar/combinar/examinar/descartar, eletrocardiograma de condição, item girando em 3D; ervas (verde, vermelha e misturas) e água benta brilhando pelo vale ou caídas dos inimigos.
- `src/gamepad.js` — controles de videogame (mapeamento padrão): botões viram as mesmas teclas virtuais do teclado, conforme o contexto (jogo, inventário/dons, menus).
- `src/touch.js` — controles de toque (analógico, câmera, botões); viram teclas virtuais no `Input`, então o loop do jogo não distingue toque de teclado.
- `src/audio.js` — todo o som é sintetizado em tempo real (veja abaixo).
- `src/effects.js`, `src/hud.js`, `src/input.js`, `src/main.js` — partículas, trilha da lâmina (fita suavizada que acompanha a espada em cada golpe, na cor da runa ou do título), ondas de choque e raios, HUD (minimapa em pergaminho que gira com a câmera, recortado da folha do mapa do vale; marcador do objetivo na tela), entrada e loop/ciclo dia-noite (a ondulação da água roda no shader de vértice). O build separa o three.js (`assets/three-*.js`) do código do jogo, então uma atualização só baixa de novo a parte que mudou.

## Som

Não há nenhum arquivo de áudio: efeitos, ambiente e trilha são gerados pela Web Audio API em `src/audio.js`.

- **Espaço:** reverb de catedral gerado por código. Os sons das criaturas vêm do lado (esquerda/direita) e da distância em que estão, e soam mais abafados e com mais eco quando estão longe.
- **Criaturas:** cada uma tem voz própria (vozes por formantes): gemido do carniçal, sibilo e grito do vampiro, guincho do morcego, lamento e cantarola da noiva, rosnado e uivo do lobisomem, risada do Conde. Cada uma tem três sons: **aviso antes do ataque** (dá tempo de esquivar), morte, e sons ocasionais quando está perto.
- **Caçador:** golpes com brilho de lâmina rúnica (o 3º do combo é mais pesado), impacto, passos (terra/água), pulo, aterrissagem, esquiva, esquiva perfeita, trava de alvo, besta (disparo, virote cravando, recarga, clique vazio), coração batendo com pouca vida.
- **Mundo:** sino de igreja (3 badaladas ao anoitecer), vento, grilos à noite (ficam quietos quando há monstros perto), coruja, corvos ao entardecer, pássaros de dia, trovão e dissonância na Lua de Sangue.
- **Trilha:** generativa em Ré menor: pad, caixinha de música e, quando o perigo aumenta, tambores taiko e cordas. No duelo final entra um coro. A entrada do Conde toca, num órgão sintetizado, a abertura da *Tocata e Fuga em Ré menor* de Bach (domínio público).
- No modo dev, `__hs.sfx.<nome>()` no console toca qualquer efeito.

## Licenças

Tudo o que o jogo usa é livre e redistribuível: three.js e simplex-noise (MIT) e as fontes Pirata One e VT323 (SIL OFL 1.1). As fontes são embutidas no build via `@fontsource` e não carregadas do Google Fonts, então o jogo não envia o IP do jogador a terceiros (exigência da LGPD/GDPR). O texto completo das licenças fica em [`public/THIRD-PARTY-NOTICES.txt`](public/THIRD-PARTY-NOTICES.txt), é copiado para `dist/` e tem link no menu. Ao adicionar uma dependência, fonte ou asset, use apenas licenças abertas e acrescente o aviso nesse arquivo. Ferramentas só de desenvolvimento (Vite, MIT; puppeteer-core, Apache-2.0, usado pelo `npm test`) não vão para o build publicado.
