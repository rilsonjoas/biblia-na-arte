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
  },
  '2026-12-09': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Jovem, sozinho, apoiado na vara: João antes de falar em público. O Advento também é tempo de silêncio, enquanto Deus prepara quem vai abrir o caminho do Senhor.",
    referencia: "Lucas 1:76",
    texto: "E tu, ó menino, serás chamado profeta do Altíssimo, Porque hás de ir ante a face do Senhor, a preparar os seus caminhos;",
  },
  '2026-12-10': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "A mão erguida e os olhos no alto: Oseias fala de um Senhor que virá, certo como a manhã. É essa vinda que o Advento espera.",
    referencia: "Oseias 6:3",
    texto: "Então conheçamos, e prossigamos em conhecer ao Senhor; a sua saída, como a alva, é certa; e ele a nós virá como a chuva, como chuva serôdia que rega a terra.",
  },
  '2026-12-11': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Joel lê com toda a atenção. A promessa que ele anunciou, o Espírito sobre toda a carne, é o que Cristo, esperado no Advento, veio cumprir.",
    referencia: "Joel 2:28",
    texto: "E há de ser que, depois derramarei o meu Espírito sobre toda a carne, e vossos filhos e vossas filhas profetizarão, os vossos velhos terão sonhos, os vossos jovens terão visões.",
  },
  '2026-12-12': {
    titulo: "Advento, 2ª semana: os profetas e João Batista",
    reflexao: "Sob um céu carregado, Jeremias fala a um povo abatido e anuncia um Renovo da casa de Davi. A esperança do Advento nasce em tempo difícil.",
    referencia: "Jeremias 23:5",
    texto: "Eis que vêm dias, diz o Senhor, em que levantarei a Davi um Renovo justo; e, sendo rei, reinará e agirá sabiamente, e praticará o juízo e a justiça na terra.",
  },
  '2026-12-13': {
    titulo: "3º domingo do Advento: alegria",
    reflexao: "O anjo estende a mão e o velho sacerdote se curva: a oração de anos foi ouvida. Neste domingo da alegria, o Natal começa a se mover.",
    referencia: "Lucas 1:13",
    texto: "Mas o anjo lhe disse: Zacarias, não temas, porque a tua oração foi ouvida, e Isabel, tua mulher, dará à luz um filho, e lhe porás o nome de João.",
  },
  '2026-12-14': {
    titulo: "Advento, 3ª semana: alegria pelos nascimentos anunciados",
    reflexao: "O nascimento de João trouxe alegria à casa e aos vizinhos. Era o primeiro sinal de que o Salvador estava perto.",
    referencia: "Lucas 1:14",
    texto: "E terás prazer e alegria, e muitos se alegrarão no seu nascimento,",
  },
  '2026-12-15': {
    titulo: "Advento, 3ª semana: alegria pelos nascimentos anunciados",
    reflexao: "Zacarias recobrou a voz e a usou para bendizer a Deus, que visitou o seu povo.",
    referencia: "Lucas 1:68",
    texto: "Bendito o Senhor Deus de Israel, Porque visitou e remiu o seu povo,",
  },
  '2026-12-16': {
    titulo: "Advento, 3ª semana: alegria pelos nascimentos anunciados",
    reflexao: "Maria recebe a promessa e responde com louvor. A alegria do Advento está em Deus, o Salvador.",
    referencia: "Lucas 1:46-47",
    texto: "Disse então Maria: A minha alma engrandece ao Senhor, E o meu espírito se alegra em Deus meu Salvador;",
  },
  '2026-12-17': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "Em sonho, José ouve o nome do menino e o motivo da sua vinda: salvar o povo dos seus pecados.",
    referencia: "Mateus 1:21",
    texto: "E dará à luz um filho e chamarás o seu nome JESUS; porque ele salvará o seu povo dos seus pecados.",
  },
  '2026-12-18': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "José teve medo, ouviu a Deus e seguiu com Maria. A obediência dele abre caminho até Belém.",
    referencia: "Mateus 1:20",
    texto: "E, projetando ele isto, eis que em sonho lhe apareceu um anjo do Senhor, dizendo: José, filho de Davi, não temas receber a Maria, tua mulher, porque o que nela está gerado é do Espírito Santo;",
  },
  '2026-12-19': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "O anjo diz a Zacarias para que o filho nasceria: preparar ao Senhor um povo bem disposto.",
    referencia: "Lucas 1:17",
    texto: "E irá adiante dele no espírito e virtude de Elias, para converter os corações dos pais aos filhos, e os rebeldes à prudência dos justos, com o fim de preparar ao Senhor um povo bem disposto.",
  },
  '2026-12-20': {
    titulo: "4º domingo do Advento: o anúncio",
    reflexao: "Gabriel anuncia a Maria o nome do Filho. A promessa antiga ganha corpo.",
    referencia: "Lucas 1:31",
    texto: "E eis que em teu ventre conceberás e darás à luz um filho, e pôr-lhe-ás o nome de Jesus.",
  },
  '2026-12-21': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "Maria não entende tudo e se entrega assim mesmo. O Advento pede esse sim.",
    referencia: "Lucas 1:38",
    texto: "Disse então Maria: Eis aqui a serva do Senhor; cumpra-se em mim segundo a tua palavra. E o anjo ausentou-se dela.",
  },
  '2026-12-22': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "Isabel, cheia do Espírito Santo, reconhece o Senhor ainda no ventre de Maria.",
    referencia: "Lucas 1:42",
    texto: "E exclamou com grande voz, e disse: Bendita és tu entre as mulheres, e bendito o fruto do teu ventre.",
  },
  '2026-12-23': {
    titulo: "Advento, a chegada se aproxima",
    reflexao: "Um decreto do imperador leva José e Maria a Belém, e a profecia se cumpre dentro da história comum.",
    referencia: "Lucas 2:4-5",
    texto: "E subiu também José da Galiléia, da cidade de Nazaré, à Judéia, à cidade de Davi, chamada Belém (porque era da casa e família de Davi), A fim de alistar-se com Maria, sua esposa, que estava grávida.",
  },
  '2026-12-24': {
    titulo: "Véspera de Natal",
    reflexao: "A noite antes do nascimento. O povo que andava em trevas está para ver uma grande luz.",
    referencia: "Isaías 9:2",
    texto: "O povo que andava em trevas, viu uma grande luz, e sobre os que habitavam na região da sombra da morte resplandeceu a luz.",
  },
  '2026-12-25': {
    titulo: "Natal do Senhor",
    reflexao: "Nasceu o Salvador. O que o Advento esperou chegou numa manjedoura.",
    referencia: "Lucas 2:11",
    texto: "Pois, na cidade de Davi, vos nasceu hoje o Salvador, que é Cristo, o Senhor.",
  },
  '2026-12-26': {
    titulo: "Tempo do Natal",
    reflexao: "Estêvão, o primeiro mártir, é lembrado logo depois do Natal. O menino de Belém é o Senhor por quem se vive e se morre.",
    referencia: "Atos 7:59",
    texto: "E apedrejaram a Estêvão que em invocação dizia: Senhor Jesus, recebe o meu espírito.",
  },
  '2026-12-27': {
    titulo: "Tempo do Natal",
    reflexao: "João, o evangelista, resume o Natal numa frase: o Verbo se fez carne e habitou entre nós.",
    referencia: "João 1:14",
    texto: "E o Verbo se fez carne, e habitou entre nós, e vimos a sua glória, como a glória do unigênito do Pai, cheio de graça e de verdade.",
  },
  '2026-12-28': {
    titulo: "Tempo do Natal",
    reflexao: "O Natal também acontece num mundo violento. A Escritura não esconde o choro das mães de Belém.",
    referencia: "Mateus 2:18",
    texto: "Em Ramá se ouviu uma voz, Lamentação, choro e grande pranto: Raquel chorando os seus filhos, E não quer ser consolada, porque já não existem.",
  },
  '2026-12-29': {
    titulo: "Tempo do Natal",
    reflexao: "O velho Simeão toma o menino nos braços e pode partir em paz: seus olhos viram a salvação.",
    referencia: "Lucas 2:29-30",
    texto: "Agora, Senhor, despedes em paz o teu servo, Segundo a tua palavra; Pois já os meus olhos viram a tua salvação,",
  },
  '2026-12-30': {
    titulo: "Tempo do Natal",
    reflexao: "Recém-nascido, Jesus já é perseguido e precisa fugir. Deus guarda o Filho pelo cuidado de uma família.",
    referencia: "Mateus 2:13",
    texto: "E, tendo eles se retirado, eis que o anjo do Senhor apareceu a José num sonho, dizendo: Levanta-te, e toma o menino e sua mãe, e foge para o Egito, e demora-te lá até que eu te diga; porque Herodes há de procurar o menino para o matar.",
  },
  '2026-12-31': {
    titulo: "Tempo do Natal",
    reflexao: "No último dia do ano, a família descansa em terra estranha, guardada até a hora de voltar.",
    referencia: "Mateus 2:15",
    texto: "E esteve lá, até à morte de Herodes, para que se cumprisse o que foi dito da parte do Senhor pelo profeta, que diz: Do Egito chamei o meu Filho.",
  },
  '2027-01-01': {
    titulo: "Tempo do Natal",
    reflexao: "No oitavo dia o menino recebe o nome anunciado pelo anjo. O ano começa no nome de Jesus.",
    referencia: "Lucas 2:21",
    texto: "E, quando os oito dias foram cumpridos, para circuncidar o menino, foi-lhe dado o nome de Jesus, que pelo anjo lhe fora posto antes de ser concebido.",
  },
  '2027-01-02': {
    titulo: "Tempo do Natal",
    reflexao: "O Filho de Deus cresceu numa casa, em sabedoria e graça.",
    referencia: "Lucas 2:40",
    texto: "E o menino crescia, e se fortalecia em espírito, cheio de sabedoria; e a graça de Deus estava sobre ele.",
  },
  '2027-01-03': {
    titulo: "Tempo do Natal",
    reflexao: "Os pastores voltaram glorificando a Deus pelo que viram e ouviram.",
    referencia: "Lucas 2:20",
    texto: "E voltaram os pastores, glorificando e louvando a Deus por tudo o que tinham ouvido e visto, como lhes havia sido dito.",
  },
  '2027-01-04': {
    titulo: "Tempo do Natal",
    reflexao: "Uma estrela leva gente de longe a perguntar pelo Rei. Cristo veio também para as nações.",
    referencia: "Mateus 2:2",
    texto: "Dizendo: Onde está aquele que é nascido rei dos judeus? porque vimos a sua estrela no oriente, e viemos a adorá-lo.",
  },
  '2027-01-05': {
    titulo: "Tempo do Natal",
    reflexao: "Ao verem a estrela parada, os magos se alegraram com grande alegria.",
    referencia: "Mateus 2:10",
    texto: "E, vendo eles a estrela, regozijaram-se muito com grande alegria.",
  },
  '2027-01-06': {
    titulo: "Epifania: Cristo revelado às nações",
    reflexao: "Os magos se prostram e oferecem o que têm. O ciclo do Natal termina em adoração.",
    referencia: "Mateus 2:11",
    texto: "E, entrando na casa, acharam o menino com Maria sua mãe e, prostrando-se, o adoraram; e abrindo os seus tesouros, ofertaram-lhe dádivas: ouro, incenso e mirra.",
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
