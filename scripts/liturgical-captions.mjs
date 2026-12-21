/**
 * Legendas dos tempos litúrgicos que dependem da Páscoa: Quaresma, Semana Santa, Páscoa e
 * Pentecostes. As datas são calculadas pela Páscoa do ano (Meeus/Jones/Butcher), então valem
 * para qualquer ano. Tempo Comum devolve null: a legenda fica só com a obra.
 *
 * Diferente do Advento (`advent-captions.mjs`), aqui o texto não descreve a imagem, porque a
 * obra de um dia comum vem do lecionário. Só os dias-chave (Cinzas, Ramos, Quinta, Sexta,
 * Sábado, Páscoa, Ascensão e Pentecostes) trazem versículo próprio, e para eles o servidor
 * escolhe uma obra do tema (`server/src/lib/liturgical-plan.ts`). Versículos: ACF, conferidos
 * contra o texto do acervo.
 */

const DIA_MS = 86_400_000;

const ms = (iso) => Date.parse(`${iso}T00:00:00Z`);
const iso = (valor) => new Date(valor).toISOString().slice(0, 10);

/** Domingo de Páscoa (calendário gregoriano) como AAAA-MM-DD. */
export function pascoa(ano) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

const QUARESMA = {
  1: ['deserto e tentação', 'Jesus jejuou quarenta dias no deserto e respondeu à tentação com a Palavra de Deus. A Quaresma começa com essa mesma fome e essa mesma resposta.'],
  2: ['escutar o Filho', 'No monte, uma voz do céu mandou escutar o Filho amado. A Quaresma pede menos pressa e mais ouvido.'],
  3: ['sede e água viva', 'Junto ao poço, Jesus falou de uma água que mata a sede para sempre. A Quaresma lembra a sede de quem procura a Deus.'],
  4: ['da cegueira à luz', 'Jesus disse: Enquanto estou no mundo, sou a luz do mundo, e deu vista a um cego de nascença. A Quaresma é tempo de pedir olhos novos.'],
  5: ['vida que vence a morte', 'Diante do túmulo de Lázaro, Jesus disse: Eu sou a ressurreição e a vida. A Quaresma chega à Semana Santa com essa promessa.'],
};

const PASCOA = {
  1: ['o Senhor ressuscitou', 'O Ressuscitado apareceu a Maria Madalena e aos onze, e o medo deu lugar à alegria. A Páscoa é um tempo, não um dia.'],
  2: ['ver e crer', 'Tomé só creu quando viu as marcas das mãos e do lado de Jesus. Jesus chamou de bem-aventurados os que não viram e creram.'],
  3: ['a mesa de Emaús', 'Em Emaús, os discípulos reconheceram Jesus ao partir do pão. A Páscoa continua à mesa.'],
  4: ['o bom pastor', 'Jesus disse: Eu sou o bom pastor, e dou a minha vida pelas ovelhas. O Ressuscitado continua a cuidar do rebanho.'],
  5: ['o caminho', 'Jesus disse: Eu sou o caminho, e a verdade, e a vida. Ele é o caminho que a Páscoa abriu.'],
  6: ['o Consolador prometido', 'Jesus prometeu outro Consolador, o Espírito da verdade, para ficar com os discípulos para sempre.'],
  7: ['esperar a promessa', 'Jesus mandou os discípulos esperar em Jerusalém a promessa do Pai. Ela se cumpriria em Pentecostes.'],
};

const DIAS_CHAVE = {
  cinzas: {
    titulo: 'Quarta-feira de Cinzas',
    reflexao: 'Hoje começa a Quaresma. O profeta Joel pediu que o povo rasgasse o coração, e não as vestes, e voltasse ao Senhor.',
    referencia: 'Joel 2:13',
    texto: 'E rasgai o vosso coração, e não as vossas vestes, e convertei-vos ao Senhor vosso Deus; porque ele é misericordioso, e compassivo, e tardio em irar-se, e grande em benignidade, e se arrepende do mal.',
    pergunta: 'O que você quer entregar a Deus nesta Quaresma?',
    hashtag: '#Quaresma',
  },
  ramos: {
    titulo: 'Domingo de Ramos',
    reflexao: 'A multidão recebe Jesus em Jerusalém com hosanas. Começa a semana que termina na cruz e no túmulo vazio.',
    referencia: 'Mateus 21:9',
    texto: 'E a multidão que ia adiante, e a que seguia, clamava, dizendo: Hosana ao Filho de Davi; bendito o que vem em nome do Senhor. Hosana nas alturas!',
    pergunta: 'O que você diria a Jesus se estivesse nessa multidão?',
    hashtag: '#SemanaSanta',
  },
  quinta: {
    titulo: 'Quinta-feira Santa',
    reflexao: 'Na noite em que foi entregue, Jesus partiu o pão com os discípulos e pediu que o lembrassem.',
    referencia: 'Lucas 22:19',
    texto: 'E, tomando o pão, e havendo dado graças, partiu-o, e deu-lho, dizendo: Isto é o meu corpo, que por vós é dado; fazei isto em memória de mim.',
    pergunta: 'O que você leva desta mesa para o resto da semana?',
    hashtag: '#SemanaSanta',
  },
  sexta: {
    titulo: 'Sexta-feira Santa',
    reflexao: 'Jesus foi crucificado e disse: Está consumado. Hoje a Igreja olha em silêncio para a cruz.',
    referencia: 'João 19:30',
    texto: 'E, quando Jesus tomou o vinagre, disse: Está consumado. E, inclinando a cabeça, entregou o espírito.',
    pergunta: 'O que a cruz diz a você hoje?',
    hashtag: '#SemanaSanta',
  },
  sabado: {
    titulo: 'Sábado Santo',
    reflexao: 'O corpo de Jesus está no sepulcro, e os discípulos esperam em silêncio. A Páscoa chega amanhã.',
    referencia: 'Mateus 27:60',
    texto: 'E o pôs no seu sepulcro novo, que havia aberto em rocha, e, rodando uma grande pedra para a porta do sepulcro, retirou-se.',
    pergunta: 'Como você espera quando Deus parece calado?',
    hashtag: '#SemanaSanta',
  },
  pascoa: {
    titulo: 'Domingo de Páscoa: Cristo ressuscitou',
    reflexao: 'O túmulo está vazio. O anjo disse às mulheres que Jesus não estava ali, porque já tinha ressuscitado.',
    referencia: 'Mateus 28:6',
    texto: 'Ele não está aqui, porque já ressuscitou, como havia dito. Vinde, vede o lugar onde o Senhor jazia.',
    pergunta: 'O que a ressurreição muda em você hoje?',
    hashtag: '#Páscoa',
  },
  ascensao: {
    titulo: 'Ascensão do Senhor',
    reflexao: 'Quarenta dias depois da Páscoa, Jesus foi elevado ao céu diante dos discípulos. Dois homens de branco disseram que ele voltará do mesmo modo.',
    referencia: 'Atos 1:9',
    texto: 'E, quando dizia isto, vendo-o eles, foi elevado às alturas, e uma nuvem o recebeu, ocultando-o a seus olhos.',
    pergunta: 'O que você faz enquanto espera a volta de Cristo?',
    hashtag: '#Páscoa',
  },
  pentecostes: {
    titulo: 'Pentecostes: o Espírito Santo desceu',
    reflexao: 'Em Jerusalém, todos foram cheios do Espírito Santo e começaram a falar em outras línguas. Hoje a Igreja lembra esse dia.',
    referencia: 'Atos 2:4',
    texto: 'E todos foram cheios do Espírito Santo, e começaram a falar noutras línguas, conforme o Espírito Santo lhes concedia que falassem.',
    pergunta: 'O que você pede ao Espírito Santo neste Pentecostes?',
    hashtag: '#Pentecostes',
  },
};

const SEMANA_SANTA_DIAS = {
  1: 'segunda-feira',
  2: 'terça-feira',
  3: 'quarta-feira',
};
const SEMANA_SANTA_REFLEXAO =
  'Jesus está em Jerusalém, ensina no templo e caminha para a cruz. Cada dia desta semana conta um passo desse caminho.';

/** Legenda do tempo litúrgico da data (AAAA-MM-DD, fuso de São Paulo), ou null no Tempo Comum. */
export function legendaLiturgica(data) {
  if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return null;
  const t = ms(data);
  if (Number.isNaN(t)) return null;
  const ano = Number(data.slice(0, 4));
  const pasc = ms(pascoa(ano));
  const d = Math.round((t - pasc) / DIA_MS); // dias desde a Páscoa

  if (d === -46) return { ...DIAS_CHAVE.cinzas };
  if (d > -46 && d < -42) {
    return { titulo: 'Quaresma, primeiros dias: voltar-se para Deus', reflexao: 'A Quaresma caminha quarenta dias até a Páscoa, e o primeiro passo é voltar o coração para Deus.', hashtag: '#Quaresma' };
  }
  if (d >= -42 && d <= -8) {
    const semana = Math.floor((d + 42) / 7) + 1; // 1..5
    const [tema, reflexao] = QUARESMA[semana];
    const domingo = (d + 42) % 7 === 0;
    return { titulo: domingo ? `${semana}º domingo da Quaresma: ${tema}` : `Quaresma, ${semana}ª semana: ${tema}`, reflexao, hashtag: '#Quaresma' };
  }
  if (d === -7) return { ...DIAS_CHAVE.ramos };
  if (d >= -6 && d <= -4) {
    const dia = SEMANA_SANTA_DIAS[d + 7];
    return { titulo: `Semana Santa: ${dia}`, reflexao: SEMANA_SANTA_REFLEXAO, hashtag: '#SemanaSanta' };
  }
  if (d === -3) return { ...DIAS_CHAVE.quinta };
  if (d === -2) return { ...DIAS_CHAVE.sexta };
  if (d === -1) return { ...DIAS_CHAVE.sabado };
  if (d === 0) return { ...DIAS_CHAVE.pascoa };
  if (d === 39) return { ...DIAS_CHAVE.ascensao };
  if (d === 49) return { ...DIAS_CHAVE.pentecostes };
  if (d >= 1 && d <= 48) {
    const semana = Math.floor(d / 7) + 1; // 1..7
    const [tema, reflexao] = PASCOA[semana];
    const domingo = d % 7 === 0;
    return { titulo: domingo ? `${semana}º domingo da Páscoa: ${tema}` : `Páscoa, ${semana}ª semana: ${tema}`, reflexao, hashtag: '#Páscoa' };
  }
  return null;
}
