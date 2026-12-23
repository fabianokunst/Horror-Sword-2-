// What is written on the walls of the catacombs, and the names of its rooms. King Aurel buried a daughter, and the
// Count promised she would wake in exchange for bones: the king gave him the dead of his whole people, one by one.
import { L } from '../i18n.js';

export const WORDS = {
  gate: { title: L('PEDRA DA ENTRADA', 'STONE AT THE ENTRANCE'), text: L(
    'Aqui descansa a casa de Aurel, primeiro rei do vale. Quem desce com luz, que suba com luz.\n\n(Embaixo, riscado a faca:) Não descansa ninguém aqui embaixo.',
    'Here rests the house of Aurel, first king of the valley. Whoever comes down with a light, may they go up with it.\n\n(Below, scratched with a knife:) Nobody rests down here.') },
  door: { title: L('A PORTA DO REI', "THE KING'S DOOR"), text: L(
    'O selo do rei foi partido em dois. Uma metade ele deixou com os seus soldados, a oeste. A outra, com a sua rainha, a leste. "Assim ninguém me acorda sem antes ver o que eu fiz."',
    'The king\'s seal was broken in two. One half he left with his soldiers, to the west. The other, with his queen, to the east. "So nobody wakes me without first seeing what I did."') },
  blades: { title: L('RISCADO NA PAREDE', 'SCRATCHED ON THE WALL'), text: L(
    'Ande com as lâminas, não contra elas. Conte até dois. O primeiro de nós não contou.',
    'Walk with the blades, not against them. Count to two. The first of us did not count.') },
  figures: { title: L('AS TRÊS FIGURAS', 'THE THREE FIGURES'), text: L(
    'O Guerreiro guarda a porta por onde você entrou.\nA Rainha não tira os olhos do Guerreiro.\nO Monge reza voltado para o altar.\n\nSó então puxe a alavanca.',
    'The Warrior guards the door you came in by.\nThe Queen never takes her eyes off the Warrior.\nThe Monk prays facing the altar.\n\nOnly then pull the lever.') },
  soldiers: { title: L('LISTA DOS SOLDADOS', "THE SOLDIERS' ROLL"), text: L(
    'Trezentos nomes. Ao lado de cada um, a mesma letra trêmula: "entregue", "entregue", "entregue". O último nome não tem corpo ao lado: "o capitão se ofereceu".',
    'Three hundred names. Beside each one, in the same shaking hand: "handed over", "handed over", "handed over". The last has a note: "the captain offered himself".') },
  lullaby: { title: L('A CANTIGA DA RAINHA', "THE QUEEN'S LULLABY"), text: L(
    'Primeiro acorda a aurora,\ndepois o sol do meio-dia,\no poente vai embora,\ne a lua faz companhia.\n\n(As velas de Ilinca eram acesas nesta ordem, todas as noites.)',
    'First the dawn opens her eyes,\nthen the sun at noon stands high,\nthen the dusk says her goodbyes,\nand the moon sits watching by.\n\n(Ilinca\'s candles were lit in this order, every night.)') },
  queen: { title: L('ELENA, RAINHA', 'ELENA, THE QUEEN'), text: L(
    'Morreu três dias depois da filha, sem febre nenhuma. O rei mandou gravar só duas palavras: "Volto já."',
    'She died three days after her daughter, of no fever at all. The king had only two words carved: "Back soon."') },
  ilinca: { title: L('ILINCA, SETE ANOS', 'ILINCA, SEVEN YEARS OLD'), text: L(
    'A febre veio com o inverno. O Conde me jurou que ela acordaria; só pediu ossos em troca. Dei-lhe os do meu povo, um por um, e a cada noite acendi as velas dela.\n\nEla não acordou. Quem não dorme mais sou eu.',
    'The fever came with the winter. The Count swore to me she would wake; he only asked for bones. I gave him those of my people, one by one, and every night I lit her candles.\n\nShe never woke. I am the one who no longer sleeps.') },
  vigil: { title: L('ÚLTIMA INSCRIÇÃO', 'THE LAST INSCRIPTION'), text: L(
    'Não me chamem de rei. Se alguém descer até aqui, diga a ela que o pai ficou acordado.',
    'Do not call me king. If anyone comes down this far, tell her that her father stayed awake.') },
};

// name of each place and, the first time the hunter walks in, what is said under it
export const NAMES = {
  entry: [L('A Descida', 'The Descent'), L('O ar cheira a cera e a terra molhada.', 'The air smells of wax and wet earth.')],
  hub: [L('Salão dos Reis', 'Hall of Kings'), L('Três caminhos e uma porta que não abre.', 'Three ways, and a door that will not open.')],
  gallery: [L('Galeria das Lâminas', 'Gallery of Blades'), L('Conte o tempo. Não corra às cegas.', 'Count the beat. Do not run blindly.')],
  statues: [L('Sala das Figuras', 'Room of the Figures'), L('Cada uma olha para onde não devia.', 'Each one is looking the wrong way.')],
  ossuary: [L('Ossário dos Soldados', "The Soldiers' Ossuary"), L('Os sarcófagos estão fechados. Por enquanto.', 'The sarcophagi are shut. For now.')],
  torches: [L('Câmara das Quatro Horas', 'Chamber of the Four Hours'), L('Quatro braseiros frios, quatro sinais.', 'Four cold braziers, four signs.')],
  flood1: [L('Galeria Alagada', 'Flooded Gallery'), L('A lanterna mal aguenta. O teto também.', 'The lantern barely holds. So does the ceiling.')],
  queen: [L('Cripta da Rainha', "The Queen's Crypt"), L('Alguém ainda troca as flores.', 'Someone still changes the flowers.')],
  hidden: [L('O Quarto de Ilinca', "Ilinca's Room"), L('Velas acesas. Recentes.', 'Candles, lit. Recently.')],
  vigil: [L('A Vigília', 'The Vigil'), L('Última luz antes do trono.', 'The last light before the throne.')],
  throne: [L('Sala do Trono', 'Throne Room'), ''],
};
for (const [a, b] of [['stairs', 'entry'], ['porch', 'entry'], ['down', 'statues'], ['back1', 'ossuary'], ['back2', 'ossuary'], ['hall', 'torches'], ['sink', 'flood1'], ['flood2', 'flood1'], ['flood3', 'flood1'], ['niche', 'flood1'], ['rise', 'queen'], ['back3', 'queen'], ['back4', 'queen'], ['back5', 'queen'], ['royal', 'hub'], ['neck', 'throne']]) NAMES[a] = [NAMES[b][0], ''];

export const SAY = {
  enter: L('Descer às catacumbas', 'Go down to the catacombs'),
  leave: L('Subir ao cemitério', 'Climb back to the cemetery'),
  title: L('CATACUMBAS', 'CATACOMBS'),
  subtitle: L('Aqui embaixo não há dia nem noite.', 'Down here there is no day and no night.'),
  asleep: L('As catacumbas dormem, enfim.', 'The catacombs sleep, at last.'),
  barredGuard: L('Não com essa criatura à solta: acabe com ela primeiro.', 'Not with that creature loose: finish it first.'),
  barredFight: L('Não há mais para onde fugir: o Conde espera.', 'There is nowhere left to run: the Count is waiting.'),
  read: L('Ler a inscrição', 'Read the inscription'),
  seal: L('O SELO DO REI', "THE KING'S SEAL"),
  tune: L('A CANTIGA DE ILINCA', "ILINCA'S LULLABY"),
  half: [L('Você tem metade do selo do rei.', "You have half of the king's seal."), L('O selo está completo. A porta do rei fica no salão, ao norte.', "The seal is whole. The king's door is in the hall, to the north.")],
  take: L('Pegar a metade do selo', 'Take the half of the seal'),
  locked: L('A porta do rei: faltam', "The king's door: missing"),
  halves: L('metades do selo', 'halves of the seal'),
  oneHalf: L('metade do selo', 'half of the seal'),
  openDoor: L('Encaixar o selo', 'Fit the seal'),
  turn: { warrior: L('Girar o Guerreiro', 'Turn the Warrior'), queen: L('Girar a Rainha', 'Turn the Queen'), monk: L('Girar o Monge', 'Turn the Monk') },
  lever: L('Puxar a alavanca', 'Pull the lever'),
  wrongLever: L('As figuras não estão no lugar. Os mortos vieram dizer.', 'The figures are not in place. The dead came to say so.'),
  rightLever: L('As três figuras concordam. Um portão se abre ao norte.', 'The three figures agree. A gate opens to the north.'),
  light: { dawn: L('Acender o braseiro da Aurora', 'Light the brazier of Dawn'), noon: L('Acender o braseiro do Meio-dia', 'Light the brazier of Noon'), dusk: L('Acender o braseiro do Poente', 'Light the brazier of Dusk'), moon: L('Acender o braseiro da Lua', 'Light the brazier of the Moon') },
  wrongLight: L('Um sopro frio apaga tudo. Não era essa a ordem.', 'A cold breath puts everything out. That was not the order.'),
  rightLight: L('As quatro horas ardem juntas. A grade ao norte se ergue.', 'The four hours burn together. The grate to the north rises.'),
  ambush: L('Eles acordaram!', 'They have woken!'),
  captain: L('O CAPITÃO QUE SE OFERECEU', 'THE CAPTAIN WHO OFFERED HIMSELF'),
  maid: L('A AIA DA RAINHA', "THE QUEEN'S HANDMAID"),
  maidSay: L('"Majestade, tem alguém mexendo nas suas coisas."', '"Your Majesty, someone is touching your things."'),
  drowned: L('Algo se mexe debaixo da água!', 'Something moves under the water!'),
  crack: L('Há luz por trás desta parede...', 'There is light behind this wall...'),
  broke: L('A parede cede: um quarto escondido!', 'The wall gives way: a hidden room!'),
  rest: L('Descansar à luz do círio', 'Rest by the candlelight'),
  rested: L('✝ Vida e virotes restaurados · progresso salvo aqui', '✝ Health and bolts restored · progress saved here'),
  chest: L('Abrir o baú', 'Open the chest'),
  full: L('Sem espaço: ficou no chão ao lado.', 'No room for it: left on the floor beside you.'),
  box: L('CAIXINHA DE MÚSICA', 'MUSIC BOX'),
  boxSub: L('Era de Ilinca, e ainda toca. O pai dela vai reconhecer a cantiga.', "It was Ilinca's, and it still plays. Her father will know the tune."),
  wake: L('"Quem está aí? É você, Ilinca?"', '"Who is there? Is it you, Ilinca?"'),
  rage: L('"Então ela não vem. Ninguém mais sai daqui."', '"So she is not coming. Then nobody else leaves."'),
  rageTitle: L('A COROA ARDE', 'THE CROWN BURNS'),
  listen: L('A caixinha toca sozinha. O rei para e escuta.', 'The music box plays by itself. The king stops to listen.'),
  down: L('O REI DORME', 'THE KING SLEEPS'),
  downSub: L('"Já amanheceu? Então apague as velas. Deixe-a dormir."', '"Is it morning? Then put out the candles. Let her sleep."'),
};
