/**
 * Legendas do Advento ao Natal de 2026 (29/11/2026 a 06/01/2027), chaveadas pela data
 * em São Paulo. Versículos extraídos da ACF por script. Datas fora desta tabela usam a
 * legenda comum. As obras do período vêm de server/src/lib/advent-plan.ts.
 * Para os anos seguintes é preciso acrescentar as datas novas aqui.
 */
const TEMPOS = {
  '2026-11-29': {
    titulo: "1º domingo do Advento: esperança",
    reflexao: "Séculos antes de Belém, o profeta Isaías anunciou o menino que viria. O Advento começa aqui, com um povo que espera a promessa de Deus.",
    referencia: "Isaías 9:6",
    texto: "Porque um menino nos nasceu, um filho se nos deu, e o principado está sobre os seus ombros, e se chamará o seu nome: Maravilhoso, Conselheiro, Deus Forte, Pai da Eternidade, Príncipe da Paz.",
  },
  '2026-11-30': {
    titulo: "Advento, 1ª semana: esperança e vigilância",
    reflexao: "Deus deu um sinal antes de cumpri-lo: Emanuel, Deus conosco. Esperar o Natal é confiar em quem prometeu.",
    referencia: "Isaías 7:14",
    texto: "Portanto o mesmo Senhor vos dará um sinal: Eis que a virgem conceberá, e dará à luz um filho, e chamará o seu nome Emanuel.",
  },
  '2026-12-01': {
    titulo: "Advento, 1ª semana: esperança e vigilância",
    reflexao: "Jesus contou a parábola das dez virgens para ensinar a esperar acordado. O Advento lembra a primeira vinda e prepara para a segunda.",
    referencia: "Mateus 25:13",
    texto: "Vigiai, pois, porque não sabeis o dia nem a hora em que o Filho do homem há de vir.",
  },
  '2026-12-02': {
    titulo: "Advento, 1ª semana: esperança e vigilância",
    reflexao: "Habacuque perguntou por que Deus demorava e recebeu como resposta que a visão se cumpriria no tempo certo. A espera do Advento aprende com ele.",
    referencia: "Habacuque 2:3",
    texto: "Porque a visão é ainda para o tempo determinado, mas se apressa para o fim, e não enganará; se tardar, espera-o, porque certamente virá, não tardará.",
  },
  '2026-12-03': {
    titulo: "Advento, 1ª semana: esperança e vigilância",
    reflexao: "O grito da meia-noite anuncia a chegada do noivo. O Advento pergunta se há azeite nas nossas lâmpadas.",
    referencia: "Mateus 25:6",
    texto: "Mas à meia-noite ouviu-se um clamor: Aí vem o esposo, saí-lhe ao encontro.",
  },
  '2026-12-04': {
    titulo: "Advento, 1ª semana: esperança e vigilância",
    reflexao: "O Advento também olha para a volta de Cristo. Para quem o espera, o juízo vem junto com a redenção.",
    referencia: "Lucas 21:28",
    texto: "Ora, quando estas coisas começarem a acontecer, olhai para cima e levantai as vossas cabeças, porque a vossa redenção está próxima.",
  },
  '2026-12-05': {
    titulo: "Advento, 1ª semana: esperança e vigilância",
    reflexao: "Miquéias chamou o povo ao arrependimento e apontou a cidade de onde viria o governante de Israel: a pequena Belém.",
    referencia: "Miquéias 5:2",
    texto: "E tu, Belém Efrata, posto que pequena entre os milhares de Judá, de ti me sairá o que governará em Israel, e cujas saídas são desde os tempos antigos, desde os dias da eternidade.",
  },
  '2026-12-06': {
    titulo: "2º domingo do Advento: preparai o caminho",
    reflexao: "João Batista apareceu pregando arrependimento. Preparar o Natal é preparar o caminho do Senhor no coração.",
    referencia: "Mateus 3:3",
    texto: "Porque este é o anunciado pelo profeta Isaías, que disse: Voz do que clama no deserto: Preparai o caminho do Senhor,Endireitai as suas veredas.",
  },
  '2026-12-07': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "A voz no deserto que Isaías anunciou se cumpre em João. Antes da festa vem o chamado à conversão.",
    referencia: "Isaías 40:3",
    texto: "Voz do que clama no deserto: Preparai o caminho do Senhor; endireitai no ermo vereda a nosso Deus.",
  },
  '2026-12-08': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Repare no dedo de João: deitado na relva, ele aponta para o cordeiro. É o convite do Advento, olhar para quem está chegando.",
    referencia: "João 1:29",
    texto: "No dia seguinte João viu a Jesus, que vinha para ele, e disse: Eis o Cordeiro de Deus, que tira o pecado do mundo.",
    pergunta: "Para onde o seu olhar tem apontado neste Advento?",
  },
  '2026-12-09': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Jovem, sozinho, apoiado na vara: João antes de falar em público. O Advento também é tempo de silêncio, enquanto Deus prepara quem vai abrir o caminho do Senhor.",
    referencia: "Lucas 1:76",
    texto: "E tu, ó menino, serás chamado profeta do Altíssimo, Porque hás de ir ante a face do Senhor, a preparar os seus caminhos;",
    pergunta: "Que silêncio você precisa guardar antes do Natal?",
  },
  '2026-12-10': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "A mão erguida e os olhos no alto: Oseias fala de um Senhor que virá, certo como a manhã. É essa vinda que o Advento espera.",
    referencia: "Oseias 6:3",
    texto: "Então conheçamos, e prossigamos em conhecer ao Senhor; a sua saída, como a alva, é certa; e ele a nós virá como a chuva, como chuva serôdia que rega a terra.",
    pergunta: "O que você espera de Deus com a certeza de que a manhã vem?",
  },
  '2026-12-11': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Joel lê com toda a atenção. Ele anunciou o Espírito derramado sobre toda a carne, e o Cristo que esperamos neste Advento é quem o derrama (Atos 2:33).",
    referencia: "Joel 2:28",
    texto: "E há de ser que, depois derramarei o meu Espírito sobre toda a carne, e vossos filhos e vossas filhas profetizarão, os vossos velhos terão sonhos, os vossos jovens terão visões.",
    pergunta: "Você tem lido alguma promessa com essa atenção?",
  },
  '2026-12-12': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Sob um céu carregado, Jeremias fala a um povo abatido e anuncia um Renovo da casa de Davi. A esperança do Advento nasce em tempo difícil.",
    referencia: "Jeremias 23:5",
    texto: "Eis que vêm dias, diz o Senhor, em que levantarei a Davi um Renovo justo; e, sendo rei, reinará e agirá sabiamente, e praticará o juízo e a justiça na terra.",
    pergunta: "Onde você precisa de esperança neste fim de ano?",
  },
  '2026-12-13': {
    titulo: "3º domingo do Advento: alegria",
    reflexao: "O anjo estende a mão e o velho sacerdote se curva: a oração de anos foi ouvida. Neste domingo da alegria, o Natal começa a se mover.",
    referencia: "Lucas 1:13",
    texto: "Mas o anjo lhe disse: Zacarias, não temas, porque a tua oração foi ouvida, e Isabel, tua mulher, dará à luz um filho, e lhe porás o nome de João.",
    pergunta: "Há uma oração antiga que você ainda guarda?",
  },
  '2026-12-14': {
    titulo: "Advento, 3ª semana: alegria pelos nascimentos anunciados",
    reflexao: "Zacarias, ainda sem voz, escreve o nome do filho, e o pintor põe o menino no colo de Maria. Nasceu quem vai abrir caminho para Cristo: o Salvador está perto.",
    referencia: "Lucas 1:14",
    texto: "E terás prazer e alegria, e muitos se alegrarão no seu nascimento,",
    pergunta: "Que sinal de que Deus está agindo você já viu neste ano?",
  },
  '2026-12-15': {
    titulo: "Advento, 3ª semana: alegria pelos nascimentos anunciados",
    reflexao: "Veja quantas mãos cuidam desta casa em festa. Nasce João, o que vai à frente, e o Advento se aproxima do seu centro.",
    referencia: "Lucas 1:68",
    texto: "Bendito o Senhor Deus de Israel, Porque visitou e remiu o seu povo,",
    pergunta: "Quem ajudou a preparar o caminho de Cristo na sua vida?",
  },
  '2026-12-16': {
    titulo: "Advento, 3ª semana: alegria pelos nascimentos anunciados",
    reflexao: "Um quarto escuro, uma pequena luz e uma jovem pensativa. É assim que Tanner pinta Maria: antes do louvor, ela guarda no coração o que ouviu de Deus.",
    referencia: "Lucas 1:46-47",
    texto: "Disse então Maria: A minha alma engrandece ao Senhor, E o meu espírito se alegra em Deus meu Salvador;",
    pergunta: "O que você tem guardado no coração neste Advento?",
  },
  '2026-12-17': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "O anjo toca José enquanto ele dorme. A tela mostra um sonho posterior, já com o menino; no primeiro, José ouviu o nome que esperamos: Jesus.",
    referencia: "Mateus 1:21",
    texto: "E dará à luz um filho e chamarás o seu nome JESUS; porque ele salvará o seu povo dos seus pecados.",
    pergunta: "O que o nome de Jesus significa para você hoje?",
  },
  '2026-12-18': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "Procure José dormindo à esquerda e, depois, Maria sobre o jumento. José ouve em sonho, levanta e caminha. Nós também podemos esperar obedecendo.",
    referencia: "Mateus 1:20",
    texto: "E, projetando ele isto, eis que em sonho lhe apareceu um anjo do Senhor, dizendo: José, filho de Davi, não temas receber a Maria, tua mulher, porque o que nela está gerado é do Espírito Santo;",
    pergunta: "Qual passo de obediência está diante de você?",
  },
  '2026-12-19': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "O castiçal, o incenso e o anjo diante do sacerdote: no meio do culto, Deus anuncia quem vai preparar um povo para o Senhor.",
    referencia: "Lucas 1:17",
    texto: "E irá adiante dele no espírito e virtude de Elias, para converter os corações dos pais aos filhos, e os rebeldes à prudência dos justos, com o fim de preparar ao Senhor um povo bem disposto.",
    pergunta: "O que precisa ser preparado em você antes do Natal?",
  },
  '2026-12-20': {
    titulo: "4º domingo do Advento: o anúncio",
    reflexao: "Olhe o canto de cima, à esquerda: Adão e Eva saem do jardim. Fra Angelico põe a queda ao lado do anúncio, porque o Filho prometido vem restaurar.",
    referencia: "Lucas 1:31",
    texto: "E eis que em teu ventre conceberás e darás à luz um filho, e pôr-lhe-ás o nome de Jesus.",
    pergunta: "Você já tinha reparado nesse detalhe?",
  },
  '2026-12-21': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "De mãos cruzadas sobre o peito e com a pomba acima, Maria recebe o anúncio. Ela não entende tudo e se entrega assim mesmo: ‘cumpra-se em mim’.",
    referencia: "Lucas 1:38",
    texto: "Disse então Maria: Eis aqui a serva do Senhor; cumpra-se em mim segundo a tua palavra. E o anjo ausentou-se dela.",
    pergunta: "A que você precisa dizer sim a Deus?",
  },
  '2026-12-22': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "Isabel abre os braços no alto da escada antes mesmo de Maria terminar de subir. Ela reconhece o Senhor que ainda não nasceu, como nós no Advento.",
    referencia: "Lucas 1:42",
    texto: "E exclamou com grande voz, e disse: Bendita és tu entre as mulheres, e bendito o fruto do teu ventre.",
    pergunta: "Com quem você quer dividir essa alegria?",
  },
  '2026-12-23': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "No meio da neve e da multidão, Maria vai sobre o jumento e quase passa despercebida. Assim o Salvador chega a Belém.",
    referencia: "Lucas 2:4-5",
    texto: "E subiu também José da Galiléia, da cidade de Nazaré, à Judéia, à cidade de Davi, chamada Belém (porque era da casa e família de Davi), A fim de alistar-se com Maria, sua esposa, que estava grávida.",
    pergunta: "Você a encontraria no meio de um dia comum?",
  },
  '2026-12-24': {
    titulo: "Véspera de Natal",
    reflexao: "Anoitece. José leva uma luz para dentro do abrigo em ruínas e Maria espera à porta. É a última noite do Advento.",
    referencia: "Isaías 9:2",
    texto: "O povo que andava em trevas, viu uma grande luz, e sobre os que habitavam na região da sombra da morte resplandeceu a luz.",
    pergunta: "Como você quer esperar esta noite?",
  },
  '2026-12-25': {
    titulo: "Natal do Senhor",
    reflexao: "Palha, um menino dormindo e o olhar de Maria. O que o Advento esperou chegou assim, pequeno e ao alcance das mãos. Feliz Natal!",
    referencia: "Lucas 2:11",
    texto: "Pois, na cidade de Davi, vos nasceu hoje o Salvador, que é Cristo, o Senhor.",
    pergunta: "O que mais te toca na cena do nascimento?",
  },
  '2026-12-26': {
    titulo: "Tempo do Natal",
    reflexao: "No dia seguinte ao Natal, muitas igrejas lembram Estêvão. De joelhos sob as pedras, ele entrega a vida ao Senhor que nasceu em Belém.",
    referencia: "Atos 7:59",
    texto: "E apedrejaram a Estêvão que em invocação dizia: Senhor Jesus, recebe o meu espírito.",
    pergunta: "O que muda quando o Natal vira entrega?",
  },
  '2026-12-27': {
    titulo: "Tempo do Natal",
    reflexao: "Pena na mão e olhos no alto, com a águia aos pés: João escreve o que o Natal quer dizer, o Verbo se fez carne.",
    referencia: "João 1:14",
    texto: "E o Verbo se fez carne, e habitou entre nós, e vimos a sua glória, como a glória do unigênito do Pai, cheio de graça e de verdade.",
    pergunta: "Como você explicaria o Natal em uma frase?",
  },
  '2026-12-28': {
    titulo: "Tempo do Natal",
    reflexao: "Uma mãe se curva sobre o filho. Muitas igrejas lembram hoje os meninos de Belém: o Natal chegou a um mundo violento, e a Escritura não esconde o choro.",
    referencia: "Mateus 2:18",
    texto: "Em Ramá se ouviu uma voz, Lamentação, choro e grande pranto: Raquel chorando os seus filhos, E não quer ser consolada, porque já não existem.",
    pergunta: "Por quem você pode orar hoje?",
  },
  '2026-12-29': {
    titulo: "Tempo do Natal",
    reflexao: "No templo escuro, a luz cai sobre Simeão com o menino. Ele esperava a consolação de Israel, e agora pode partir em paz.",
    referencia: "Lucas 2:29-30",
    texto: "Agora, Senhor, despedes em paz o teu servo, Segundo a tua palavra; Pois já os meus olhos viram a tua salvação,",
    pergunta: "O que você esperou por muito tempo?",
  },
  '2026-12-30': {
    titulo: "Tempo do Natal",
    reflexao: "O menino olha para nós enquanto a família foge. Poucos dias depois do Natal, Jesus já é perseguido, e Deus o guarda pelo cuidado dos seus.",
    referencia: "Mateus 2:13",
    texto: "E, tendo eles se retirado, eis que o anjo do Senhor apareceu a José num sonho, dizendo: Levanta-te, e toma o menino e sua mãe, e foge para o Egito, e demora-te lá até que eu te diga; porque Herodes há de procurar o menino para o matar.",
    pergunta: "Quem Deus usou para guardar você?",
  },
  '2026-12-31': {
    titulo: "Tempo do Natal",
    reflexao: "Uma pausa à sombra das árvores: a mãe alimenta o filho no caminho do exílio. No último dia do ano, descanse também.",
    referencia: "Mateus 2:15",
    texto: "E esteve lá, até à morte de Herodes, para que se cumprisse o que foi dito da parte do Senhor pelo profeta, que diz: Do Egito chamei o meu Filho.",
    pergunta: "Do que você é grato neste ano?",
  },
  '2027-01-01': {
    titulo: "Tempo do Natal",
    reflexao: "Na penumbra, a luz se concentra no menino e em sua mãe. No oitavo dia ele recebe o nome anunciado pelo anjo: o ano começa em Jesus.",
    referencia: "Lucas 2:21",
    texto: "E, quando os oito dias foram cumpridos, para circuncidar o menino, foi-lhe dado o nome de Jesus, que pelo anjo lhe fora posto antes de ser concebido.",
    pergunta: "O que você quer começar em nome de Jesus?",
  },
  '2027-01-02': {
    titulo: "Tempo do Natal",
    reflexao: "Um pastor se ajoelha para ver de perto o menino no colo da mãe. O Filho de Deus quis crescer dentro de uma casa.",
    referencia: "Lucas 2:40",
    texto: "E o menino crescia, e se fortalecia em espírito, cheio de sabedoria; e a graça de Deus estava sobre ele.",
    pergunta: "Onde Cristo tem espaço na sua casa?",
  },
  '2027-01-03': {
    titulo: "Tempo do Natal",
    reflexao: "Maria reclinada na palha, e os pastores se inclinam em silêncio. Eles voltaram glorificando a Deus pelo que viram.",
    referencia: "Lucas 2:20",
    texto: "E voltaram os pastores, glorificando e louvando a Deus por tudo o que tinham ouvido e visto, como lhes havia sido dito.",
    pergunta: "O que você viu neste Natal que merece ser contado?",
  },
  '2027-01-04': {
    titulo: "Tempo do Natal",
    reflexao: "Um risco de luz no céu e uma fila de viajantes na noite. Gente de longe sai à procura do Rei: Cristo veio também para as nações.",
    referencia: "Mateus 2:2",
    texto: "Dizendo: Onde está aquele que é nascido rei dos judeus? porque vimos a sua estrela no oriente, e viemos a adorá-lo.",
    pergunta: "O que faz você continuar procurando?",
  },
  '2027-01-05': {
    titulo: "Tempo do Natal",
    reflexao: "O mais velho dos magos se ajoelha, e duas crianças espiam à esquerda. Um homem rico e importante se curva diante de um bebê.",
    referencia: "Mateus 2:10",
    texto: "E, vendo eles a estrela, regozijaram-se muito com grande alegria.",
    pergunta: "Em qual personagem desta cena você se vê?",
  },
  '2027-01-06': {
    titulo: "Epifania: Cristo revelado às nações",
    reflexao: "Uma multidão inteira se volta para o menino. Os magos se prostram e oferecem o que têm: o ciclo do Natal termina em adoração.",
    referencia: "Mateus 2:11",
    texto: "E, entrando na casa, acharam o menino com Maria sua mãe e, prostrando-se, o adoraram; e abrindo os seus tesouros, ofertaram-lhe dádivas: ouro, incenso e mirra.",
    pergunta: "O que você tem para oferecer a Ele?",
  },
};

/** Data (AAAA-MM-DD) no fuso de São Paulo, o mesmo da Pintura do Dia. */
export function dataEmSaoPaulo(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
}

export function legendaDoAdvento(data) {
  const entrada = data ? TEMPOS[data] : undefined;
  if (!entrada) return null;
  const natal = data >= '2026-12-25';
  return { ...entrada, hashtag: natal ? '#Natal' : '#Advento' };
}
