// ============================================================================
// NEON — Motor de Correção de Redação ENEM
//
// Estima as 5 competências da matriz do ENEM (0 a 200 cada, total 0 a 1000),
// regras eliminatórias (nota zero), heurísticas de correção e feedback
// qualitativo por competência.
//
// Base oficial (INEP):
//  C1 — Domínio da norma culta da língua escrita (gramática, ortografia,
//     acentuação, pontuação, regência, concordância)
//  C2 — Compreensão da proposta e aplicação de argumentos (tese, não fugir
//     ao tema, defesa de ponto de vista)
//  C3 — Seleção, organização e coerência de informações (coesão, progressão
//     temática, repertório)
//  C4 — Conectivos e mecanismos linguísticos da argumentação
//  C5 — Proposta de intervenção (agente, ação, meio/modo, efeito, detalhamento)
// ============================================================================

export type CompetenciaId = 'c1' | 'c2' | 'c3' | 'c4' | 'c5';

export interface RedacaoResultado {
  texto: string;
  tema: string;
  total: number; // 0-1000
  competencias: {
    c1: number; // 0-200 Norma culta
    c2: number; // 0-200 Compreensão da proposta
    c3: number; // 0-200 Organização e coerência
    c4: number; // 0-200 Conectivos e linguagem
    c5: number; // 0-200 Proposta de intervenção
  };
  anulado: boolean;
  motivoAnulacao?: 'fuga_tema' | 'elementos_graficos' | 'identificacao' | 'branco' | 'lingua_estrangeira' | 'muito_curto';
  feedback: Record<CompetenciaId, string>;
  palavras: number;
  linhas: number;
  elementosGraficos: boolean;
  temAssinatura: boolean;
  fugaTema: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Constantes de apoio                                                       */
/* -------------------------------------------------------------------------- */

// Palavras de parada (stop words) do português — removidas na análise de tema.
const STOP_WORDS = new Set([
  'a','o','as','os','um','uma','uns','umas','de','da','do','das','dos',
  'em','na','no','nas','nos','por','para','per','sem','sob','sobre',
  'e','ou','mas','porque','pois','que','quem','qual','quais','onde',
  'quando','como','porquê','por que','à','é','ê','se','ser','estar',
  'ter','haver','fazer','ir','vir','querer','poder','dever','saber',
  'isto','esse','essa','aquele','aquela','este','esta','meu','minha',
  'seu','sua','nosso','nossa','teu','tua','mais','menos','muito','muitos',
  'muita','muitas','pouco','pouca','poucos','poucas','todo','toda','todos',
  'todas','cada','qualquer','nenhum','nenhuma','algum','alguma','alguns',
  'algumas','outro','outra','outros','outras','mesmo','mesma','mesmos',
  'mesmas','tal','tais','não','sim','já','ainda','sempre','nunca','agora',
  'hoje','ontem','amanhã','aqui','ali','lá','cá','aí','então','logo','assim',
  'também','tampouco','tanto','tanta','tantos','tantas','bem','mal','melhor',
  'pior','maior','menor','grande','pequeno','novo','velho','bom','boa','ruim',
  'falso','verdadeiro','verdadeira','isso','aquilo','lhe','lhes','me','te',
  'se','nos','vos','lo','la','los','las','no','na','nos','nas','num','numa',
  'nuns','numas','pelo','pela','pelos','pelas','dele','dela','deles','delas',
]);

// Conectivos discursivos / marcadores de relação de sentido (C4)
const CONECTIVOS_C4 = [
  'além disso','ademais','por conseguinte','portanto','logo','assim',
  'contudo','entretanto','no entanto','todavia','mesmo assim','ainda que',
  'embora','apesar de','ao passo que','enquanto','por outro lado','porém',
  'não obstante','em suma','por fim','em conclusão','dessa forma','deste modo',
  'tal como','tais como','por exemplo','isto é','ou seja','nomeadamente',
  'a saber','em outras palavras','diz-se que','acrescente-se','saliente-se',
  'ressalte-se','convém lembrar','importa destacar','vale ressaltar',
  'vale lembrar','é importante','é fundamental','é essencial',
  'primeiramente','em primeiro lugar','segundamente','em segundo lugar',
  'terceiramente','em terceiro lugar','por último','finalmente',
  'conclusão','logo em seguida','depois','antes','antes de tudo','primeiro',
  'segundo','terceiro','último','posteriormente','anteriormente',
  'simultaneamente','enquanto isso','durante','desde','até','quando','assim que',
  'não só','mas também','tanto quanto','seja','seja','quer','quer','ora',
  'pois','já que','visto que','uma vez que','porquanto','na medida em que',
  'conforme','segundo','de acordo com','em virtude de','graças a','devido a',
  'em razão de','por causa de','resultado de','consequência de','efeito de',
];

// Conectivos de progressão temática (C3)
const CONECTIVOS_PROGRESSAO = [
  'primeiro','segundo','terceiro','além disso','adicionalmente','também',
  'mesmo','ainda','portanto','logo','assim','dessa forma','deste modo',
  'consequentemente','por conseguinte','por isso','então','portanto',
];

// Palavras comuns em inglês / espanhol para detecção de língua estrangeira.
const PALAVRAS_INGLES = new Set([
  'the','and','of','to','a','in','is','it','you','that','he','was','for','on',
  'are','with','as','i','his','they','be','at','one','have','this','from','or',
  'had','by','but','what','some','we','can','out','other','were','all','there',
  'when','up','use','your','how','said','an','each','she','which','do','their',
  'time','if','will','way','about','many','then','them','write','would','like',
  'so','these','her','long','make','thing','see','him','two','has','look','more',
  'day','could','go','come','did','number','sound','no','most','people','my',
  'over','know','water','than','call','first','who','may','down','side','been',
  'now','find','any','new','work','part','take','get','place','made','live',
  'where','after','back','little','only','round','man','year','came','show',
  'every','good','me','give','our','under','name','very','through','just','form',
  'sentence','great','think','say','help','low','line','differ','turn','cause',
  'much','mean','before','move','right','boy','old','too','same','tell','does',
  'set','three','want','air','well','also','play','small','end','put','home',
  'read','hand','port','large','spell','add','even','land','here','must','big',
  'high','such','follow','act','why','ask','men','change','went','light','kind',
  'off','need','house','picture','try','us','again','animal','point','mother',
  'world','near','build','self','earth','father','head','stand','own','page',
  'should','country','found','answer','school','grow','study','still','learn',
  'plant','cover','food','sun','four','between','state','keep','eye','never',
  'last','let','thought','city','tree','cross','farm','hard','start','might',
  'story','saw','far','sea','draw','left','late','run','press','close','night',
  'real','life','few','north','open','seem','together','next','white','children',
  'begin','got','walk','example','ease','paper','group','always','music','those',
  'both','mark','often','letter','until','mile','river','car','feet','care',
  'second','book','carry','took','science','eat','room','friend','began','idea',
  'fish','mountain','stop','once','base','hear','horse','watch','color','face',
  'wood','main','enough','plain','girl','usual','young','ready','above','ever',
  'red','list','though','feel','talk','bird','soon','body','dog','family',
  'direct','pose','leave','song','measure','door','product','black','short',
  'numeral','class','wind','question','happen','complete','ship','area','half',
  'rock','order','fire','south','problem','piece','told','knew','pass','since',
  'top','whole','king','space','heard','best','hour','better','true','during',
  'hundred','five','remember','step','early','hold','west','ground','interest',
  'reach','fast','verb','sing','listen','six','table','travel','less','morning',
  'ten','simple','several','vowel','toward','war','lay','against','pattern',
  'slow','center','love','person','money','serve','appear','road','map','rain',
  'rule','govern','pull','cold','notice','voice','unit','power','town','fine',
  'certain','fly','fall','lead','cry','dark','machine','note','wait','plan',
  'figure','star','box','noun','field','rest','correct','able','pound','done',
  'beauty','drive','stood','contain','front','teach','week','final','gave','green',
  'oh','quick','develop','ocean','warm','free','minute','strong','special','mind',
  'behind','clear','tail','produce','fact','street','inch','multiply','nothing',
  'course','stay','wheel','full','force','blue','object','decide','surface','deep',
  'moon','island','foot','system','busy','test','record','boat','common','gold',
  'possible','plane','stead','dry','wonder','laugh','thousand','ago','ran','check',
  'game','shape','equip','circle','divide','labor','atom','bought','hurt','cloth',
  'safe','half','solve','coat','building','custom','regular','outside','general',
  'forward','throw','ball','knife','among','cloud','fight','watch','surface',
  'produce','building','ocean','note','nothing','rest','carefully','scientist',
  'inside','important','wheel','green','different','doctor','custom','before',
  'prison','beautiful','middle','clean','quiet','clear','money','seem','next',
  'regular','outside','general','forward','often','throw','ball','still','less',
  'wind','story','knife','among','cloud','game','fight','true','watch','color',
  'face','wood','main','enough','plain','girl','usual','young','ready','above',
  'ever','red','list','though','feel','talk','bird','soon','body','dog','family',
  'direct','pose','leave','song','measure','door','product','black','short',
  'numeral','class','wind','question','happen','complete','ship','area','half',
  'rock','order','fire','south','problem','piece','told','knew','pass','since',
  'top','whole','king','space','heard','best','hour','better','true','during',
  'hundred','five','remember','step','early','hold','west','ground','interest',
  'reach','fast','verb','sing','listen','six','table','travel','less','morning',
  'ten','simple','several','vowel','toward','war','lay','against','pattern',
  'slow','center','love','person','money','serve','appear','road','map','rain',
  'rule','govern','pull','cold','notice','voice','unit','power','town','fine',
  'certain','fly','fall','lead','cry','dark','machine','note','wait','plan',
  'figure','star','box','noun','field','rest','correct','able','pound','done',
  'beauty','drive','stood','contain','front','teach','week','final','gave','green',
  'oh','quick','develop','ocean','warm','free','minute','strong','special','mind',
  'behind','clear','tail','produce','fact','street','inch','multiply','nothing',
  'course','stay','wheel','full','force','blue','object','decide','surface','deep',
  'moon','island','foot','system','busy','test','record','boat','common','gold',
  'possible','plane','stead','dry','wonder','laugh','thousand','ago','ran','check',
  'game','shape','equip','air','circle','north','divide','figure','labor','atom',
  'bought','hurt','cloth','hour','safe','half','solve',
]);

const PALAVRAS_ESPANHOL = new Set([
  'el','la','los','las','de','del','que','y','a','en','un','una','es','por','con',
  'no','una','su','para','como','las','del','más','pero','sus','le','lo','porque',
  'para','mi','me','te','se','un','unos','bueno','bien','muy','ser','estar',
  'tener','hacer','ir','decir','ver','haber','querer','poder','saber','donde',
  'cuando','como','quien','cual','cuales','este','esta','estos','estas','ese',
  'esa','esos','esas','aquel','aquella','aquellos','aquellas','algo','alguien',
  'nadie','nada','cualquiera','también','tampoco','siempre','nunca','ahora','hoy',
  'ayer','mañana','aquí','allí','allá','acá','entonces','así','porque','ya','aún',
  'todavía','antes','después','durante','hasta','desde','sin','sobre','entre',
  'tras','según','durante','mediante','excepto','salvo','incluso','menos','más',
  'menos','mayor','menor','mejor','peor','bueno','malo','grande','pequeño','novo',
  'viejo','bueno','malo','falso','verdadero','falsa','verdadera','falsos',
  'verdaderos','falsas','verdaderas',
]);

// Padrões de assinatura / identificação
const ASSINATURA_PADROES = [
  /^\s*(?:assinatura:|assinado por:?)\s+[^\n]+$/im,
  /^\s*(?:nome completo|cpf|rg)\s*:\s*[^\n]+$/im,
];

// Elementos gráficos: sequências de símbolos não alfabéticos repetidos
const ELEMENTOS_GRAFICOS_REGEX = /[^\w\sáàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]{3,}/g;

/* -------------------------------------------------------------------------- */
/*  Funções auxiliares de texto                                               */
/* -------------------------------------------------------------------------- */

/** Remove pontuação e divide em palavras minúsculas. */
function tokenizar(texto: string): string[] {
  return texto
    .toLowerCase()
    .replace(/[.,;:!?()"\'…—-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

/** Remove stop words e retorna palavras significativas. */
function palavrasSignificativas(texto: string): string[] {
  return tokenizar(texto).filter((t) => !STOP_WORDS.has(t));
}

/** Conta palavras (sequências de letras com pelo menos um caractere alfabético). */
function contarPalavras(texto: string): number {
  const palavras = texto.match(/[A-Za-zÀ-ÿ0-9]+/g);
  return palavras ? palavras.length : 0;
}

/** Conta linhas não vazias. */
function contarLinhas(texto: string): number {
  return texto.split(/\r?\n/).reduce((total, line) => {
    const words = line.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return total;
    let width = 0;
    let lines = 1;
    for (const word of words) {
      if (width && width + 1 + word.length > 70) {
        lines++;
        width = 0;
      }
      width += width ? 1 + word.length : word.length;
    }
    return total + lines;
  }, 0);
}

/** Detecta se há excesso de símbolos não alfabéticos (desenhos/cifras). */
function detectarElementosGraficos(texto: string): boolean {
  const matches = texto.match(ELEMENTOS_GRAFICOS_REGEX) || [];
  if (matches.length === 0) return false;
  const totalSimbolos = matches.reduce((s, m) => s + m.length, 0);
  const totalChars = texto.length;
  // Mais de 12% de símbolos não alfabéticos → considera elementos gráficos
  return totalChars > 0 && totalSimbolos / totalChars > 0.12;
}

/** Detecta padrões de assinatura / identificação pessoal. */
function detectarAssinatura(texto: string): boolean {
  // Padrões explícitos
  for (const padrao of ASSINATURA_PADROES) {
    if (padrao.test(texto)) return true;
  }
  return false;
}

/** Detecta presença excessiva de língua estrangeira (inglês/espanhol). */
function detectarLinguaEstrangeira(texto: string): boolean {
  const tokens = tokenizar(texto);
  if (tokens.length === 0) return false;
  let estrangeiras = 0;
  for (const t of tokens) {
    if (PALAVRAS_INGLES.has(t) || PALAVRAS_ESPANHOL.has(t)) estrangeiras++;
  }
  const marcadores = tokens.filter(token => /^(the|and|with|this|these|they|have|were|which|that|should|for|los|las|una|quienes|también|aunque|pero|hacen|ellos|tienen|pueden|desde)$/.test(token));
  return estrangeiras / tokens.length > 0.45 && marcadores.length / tokens.length > 0.15;
}

/** Extrai palavras-chave do tema (remove stop words). */
function palavrasChaveTema(tema: string): string[] {
  return palavrasSignificativas(tema);
}

/** Sobreposição de palavras-chave entre tema e texto (0 a 1). */
function sobreposicaoTema(tema: string, texto: string): number {
  const chaves = new Set(palavrasChaveTema(tema));
  if (chaves.size === 0) return 0;
  const textoPalavras = new Set(palavrasSignificativas(texto));
  let interseccao = 0;
  for (const c of chaves) {
    if (textoPalavras.has(c)) interseccao++;
  }
  return interseccao / chaves.size;
}

/** Conta ocorrências de conectivos C4 no texto. */
function contarConectivos(texto: string): { total: number; unicos: Set<string> } {
  const terms = [...new Set(CONECTIVOS_C4)].sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[^\p{L}\s]/gu, '')).filter(Boolean);
  const pattern = new RegExp(`(?<![\\p{L}])(?:${terms.join('|')})(?![\\p{L}])`, 'giu');
  const matches = texto.toLocaleLowerCase('pt-BR').match(pattern) ?? [];
  return { total: matches.length, unicos: new Set(matches) };
}

/** Conta parágrafos (blocos separados por linha em branco). */
function contarParagrafos(texto: string): number {
  const blocos = texto.split(/\n\s*\n/).filter((b) => b.trim().length > 0);
  return blocos.length;
}

/** Verifica se há progressão temática (repetição de palavras-chave entre parágrafos). */
function temProgressaoTematica(texto: string, temaPalavras: string[]): boolean {
  const paragrafos = texto.split(/\n\s*\n/).map((p) => new Set(palavrasSignificativas(p)));
  if (paragrafos.length < 2) return false;
  let repeticoes = 0;
  for (let i = 1; i < paragrafos.length; i++) {
    for (const p of temaPalavras) {
      if (paragrafos[i - 1].has(p) && paragrafos[i].has(p)) repeticoes++;
    }
  }
  return repeticoes > 0;
}

/* -------------------------------------------------------------------------- */
/*  Avaliação por competência                                                 */
/* -------------------------------------------------------------------------- */

/** C1 — Norma culta da língua escrita (0-200). */
function avaliarC1(texto: string): { nota: number; feedback: string; detalhes: string[] } {
  const detalhes: string[] = [];
  let nota = 200;

  const palavras = contarPalavras(texto);
  const linhas = contarLinhas(texto);

  // Pontuação final
  const trimmed = texto.trim();
  if (!/[.!?…]$/.test(trimmed)) {
    nota -= 15;
    detalhes.push('Texto sem pontuação final adequada.');
  }

  const desvios = [
    { regex: /\b(concerteza|derrepente|menas|poblema|previlégio|enchergar)\b/giu, label: 'Grafias a revisar' },
    { regex: /\b(houveram\s+(?:problemas|casos)|fazem\s+\d+\s+anos)\b/giu, label: 'Concordância com verbo impessoal' },
    { regex: /\b(a gente vamos|nós vai|nós tem)\b/giu, label: 'Concordância verbal' },
  ];
  for (const item of desvios) {
    const occurrences = texto.match(item.regex) ?? [];
    if (occurrences.length) {
      nota -= 20 + Math.min(occurrences.length - 1, 3) * 10;
      detalhes.push(`${item.label}: ${[...new Set(occurrences)].slice(0, 3).join(', ')}.`);
    }
  }

  // Letras maiúsculas no início de frase (heurística simples)
  const frases = texto.split(/[.!?]+/).filter((f) => f.trim().length > 0);
  let frasesMaiuscula = 0;
  for (const f of frases) {
    const t = f.trim();
    if (t.length > 0 && /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]/.test(t)) frasesMaiuscula++;
  }
  if (frases.length > 0 && frasesMaiuscula / frases.length < 0.7) {
    nota -= 15;
    detalhes.push('Início de frases sem letra maiúscula — revisar pontuação e maiúsculas.');
  }

  // Concordância simples: detectar "aonde" usado como advérbio (heurística fraca)
  if (/\baonde\b/i.test(texto)) {
    // Não penalizar automaticamente — depende do contexto, só sinalizar
    detalhes.push('Verificar uso de "aonde" vs "a onde" (regência verbal).');
  }

  if (nota < 0) nota = 0;
  if (nota > 200) nota = 200;

  const feedback = gerarFeedbackC1(nota, detalhes);
  return { nota, feedback, detalhes };
}

/** C2 — Compreensão da proposta (0-200). */
function avaliarC2(
  tema: string,
  texto: string,
): { nota: number; feedback: string; detalhes: string[] } {
  const detalhes: string[] = [];
  const sobreposicao = sobreposicaoTema(tema, texto);
  let nota = 200;

  if (sobreposicao < 0.4) {
    nota = sobreposicao < 0.15 ? 80 : 120;
    detalhes.push('Os indícios temáticos são limitados. Confira se a tese desenvolve o recorte completo da proposta. Sinônimos e relações implícitas exigem leitura humana.');
  }

  // Verifica se há tese / ponto de vista na introdução (primeiro parágrafo)
  const primeiroParagrafo = texto.split(/\n\s*\n/)[0] || texto;
  const indicadoresTese = [
    'defendo', 'sou a favor', 'sou contra', 'aceito', 'rejeito', 'posição',
    'tese', 'argumento', 'considero', 'acredito', 'é necessário', 'é urgente',
    'defendo que', 'sustento que', 'manifesto', 'apoio', 'opono-me',
  ];
  const temTese = indicadoresTese.some((i) => primeiroParagrafo.toLowerCase().includes(i));
  if (!temTese && texto.length > 200) {
    nota -= 25;
    detalhes.push('Confira se a introdução deixa claro o ponto de vista que será defendido.');
  }

  // Verifica se o texto trata de argumentos (não apenas descrição)
  const verbosArgumentativos = [
    'porque','pois','logo','portanto','assim','contudo','entretanto','então',
    'é necessário','é urgente','deve','deveria','importa','relevante',
  ];
  let countArgumentos = 0;
  for (const v of verbosArgumentativos) {
    if (texto.toLowerCase().includes(v)) countArgumentos++;
  }
  if (countArgumentos < 3) {
    nota -= 20;
    detalhes.push('Poucos conectivos argumentativos — desenvolver a defesa do ponto de vista.');
  }

  if (nota < 0) nota = 0;
  if (nota > 200) nota = 200;

  const feedback = gerarFeedbackC2(nota, detalhes);
  return { nota, feedback, detalhes };
}

/** C3 — Organização e coerência (0-200). */
function avaliarC3(texto: string, temaPalavras: string[]): { nota: number; feedback: string; detalhes: string[] } {
  const detalhes: string[] = [];
  let nota = 200;

  const paragrafos = contarParagrafos(texto);

  if (paragrafos === 1) detalhes.push('Confira se tese, argumentos e conclusão são identificáveis no bloco de texto.');

  // Progressão temática
  if (!temProgressaoTematica(texto, temaPalavras)) {
    nota -= 20;
    detalhes.push('Confira se os argumentos avançam e sustentam a tese, mesmo quando o texto usa sinônimos.');
  }

  // Tamanho dos parágrafos (muito curtos ou muito longos)
  const blocos = texto.split(/\n\s*\n/).filter((b) => b.trim().length > 0);
  const tamanhos = blocos.map((b) => contarPalavras(b));
  const tamanhoMedio = tamanhos.length > 0 ? tamanhos.reduce((a, b) => a + b, 0) / tamanhos.length : 0;
  if (tamanhoMedio < 30) {
    nota -= 20;
    detalhes.push('Parágrafos muito curtos — desenvolver melhor cada ideia.');
  }

  // Coesão: uso de pronomes de retomada (ele, isso, isto, aquilo, este, este)
  const retomadas = (texto.match(/\b(ele|ela|isso|isto|aquilo|este|esta|esses|essas|tais|tais)\b/gi) || []).length;
  if (retomadas < 2 && paragrafos > 1) {
    detalhes.push('Confira se retomadas e referências deixam claro a que cada ideia se refere.');
  }

  if (nota < 0) nota = 0;
  if (nota > 200) nota = 200;

  const feedback = gerarFeedbackC3(nota, detalhes);
  return { nota, feedback, detalhes };
}

/** C4 — Conectivos e linguagem (0-200). */
function avaliarC4(texto: string): { nota: number; feedback: string; detalhes: string[] } {
  const detalhes: string[] = [];
  let nota = 200;

  const palavras = contarPalavras(texto);
  const { total, unicos } = contarConectivos(texto);

  // Taxa de conectivos por 100 palavras
  const taxa = palavras > 0 ? (total / palavras) * 100 : 0;

  if (total === 0) {
    nota -= 80;
    detalhes.push('Nenhum conectivo discursivo identificado — usar conectivos para organizar a argumentação.');
  } else if (taxa < 2) {
    nota -= 40;
    detalhes.push('Poucos conectivos — ampliar o uso de marcadores de relação de sentido.');
  } else if (taxa > 15) {
    nota -= 20;
    detalhes.push('Conectivos em excesso — pode tornar o texto artificial.');
  }

  // Variedade de conectivos
  if (unicos.size < 3 && total > 0) {
    nota -= 20;
    detalhes.push('Pouca variedade de conectivos — variar os marcadores de relação de sentido.');
  }

  // Verifica conectivos de adversidade, conclusão, adição (categorias importantes)
  const categorias = {
    adicao: ['além disso','ademais','também','mesmo','ainda'],
    conclusao: ['portanto','logo','assim','dessa forma','em conclusão','por fim'],
    adversidade: ['contudo','entretanto','no entanto','todavia','porém','apesar de'],
    explicacao: ['isto é','ou seja','por exemplo','a saber'],
  };
  let categoriasPresentes = 0;
  for (const [, exemplos] of Object.entries(categorias)) {
    const presente = exemplos.some((e) => texto.toLowerCase().includes(e));
    if (presente) categoriasPresentes++;
  }
  if (categoriasPresentes < 2) {
    nota -= 15;
    detalhes.push('Usar mais categorias de conectivos (adição, conclusão, adversidade, explicação).');
  }

  if (nota < 0) nota = 0;
  if (nota > 200) nota = 200;

  const feedback = gerarFeedbackC4(nota, detalhes);
  return { nota, feedback, detalhes };
}

/** C5 — Proposta de intervenção (0-200). */
function avaliarC5(texto: string): { nota: number; feedback: string; detalhes: string[] } {
  const detalhes: string[] = [];
  let nota = 200;

  const agent = /\b(?:governo|prefeituras?|municípios?|escolas?|ministério|secretarias?|equipes?|associações|empresas|instituições|universidades|comunidades|conselhos|organizações|bibliotecas|estado)\b/iu;
  const action = /\b(?:(?:devem?|deveriam?|podem?|precisam?)\s+[\p{L}]+(?:ar|er|ir)|cabe\s+.{3,80}\s+[\p{L}]+(?:ar|er|ir)|propõe-se|recomenda-se)\b/iu;
  const means = /\b(?:por meio de|por intermédio de|mediante|usando|utilizando|através de)\b/iu;
  const purpose = /\b(?:a fim de|para que|com o objetivo de|de modo a|visando|para\s+[\p{L}]+(?:ar|er|ir))\b/iu;
  const detail = /\b(?:por exemplo|tais como|em parceria com|especialmente|semanalmente|mensalmente|com prioridade para|sob responsabilidade de)\b/iu;
  const proposals = texto.split(/\r?\n\s*\r?\n/).filter(block =>
    action.test(block) && (agent.test(block) || /\b(?:cabe|propõe-se|recomenda-se|devem?|deveriam?)\b/iu.test(block)),
  );
  const evidence = proposals.map(block => [true, agent.test(block), means.test(block), purpose.test(block), detail.test(block)] as const);
  const best = evidence.sort((a, b) => b.filter(Boolean).length - a.filter(Boolean).length)[0];
  const count = best?.filter(Boolean).length ?? 0;
  nota = count * 40;

  const labels = ['ação', 'agente', 'meio', 'finalidade', 'detalhamento'];
  if (!best) {
    detalhes.push('Apresente uma ação concreta para enfrentar o problema discutido.');
  } else {
    detalhes.push(`Indícios na mesma proposta: ${labels.filter((_, index) => best[index]).join(', ')}.`);
    const missing = labels.filter((_, index) => !best[index]);
    if (missing.length) detalhes.push(`Explicite na mesma proposta: ${missing.join(', ')}.`);
  }
  detalhes.push('Revise a ligação da proposta com o tema e o respeito aos direitos humanos. Esses pontos exigem leitura contextual.');
  const feedback = detalhes.join(' ');
  return { nota, feedback, detalhes };
}

/* -------------------------------------------------------------------------- */
/*  Feedback qualitativo                                                      */
/* -------------------------------------------------------------------------- */

function gerarFeedbackC1(nota: number, detalhes: string[]): string {
  if (nota === 0) return 'Anulada por regra eliminatória.';
  if (nota >= 180) return 'Os padrões verificados apresentaram poucos sinais de desvio. Revise a adequação da linguagem e das construções ao contexto.';
  if (nota >= 150) return 'Bom domínio da norma culta, com pequenos deslizes pontuais de pontuação ou acentuação.';
  if (nota >= 100) return 'Domínio parcial da norma culta. Revisar ortografia, concordância e uso de maiúsculas.';
  if (nota >= 60) return 'Baixo domínio da norma culta. Muitos erros de pontuação e grafia prejudicam a leitura.';
  return 'Muito baixo domínio da norma culta. É necessário revisar fundamentos de gramática e ortografia.';
}

function gerarFeedbackC2(nota: number, detalhes: string[]): string {
  if (nota >= 180) return 'Há indícios de desenvolvimento do tema. Confira se a argumentação cobre o recorte completo e usa repertório pertinente.';
  if (nota >= 150) return 'Boa compreensão da proposta. Desenvolve o tema com tese definida, mas pode aprofundar os argumentos.';
  if (nota >= 100) return 'Compreensão parcial do tema. Tese pouco clara ou desenvolvimento superficial.';
  if (nota >= 60) return 'Baixa compreensão da proposta. O texto se afasta do tema ou não defende um ponto de vista.';
  return 'Muito baixa compreensão da proposta. Não há relação clara com o tema proposto.';
}

function gerarFeedbackC3(nota: number, detalhes: string[]): string {
  if (nota >= 180) return 'Há indícios de articulação entre as partes. Confira se a sequência de argumentos sustenta a tese.';
  if (nota >= 150) return 'Boa organização. Parágrafos coerentes, com progressão temática adequada.';
  if (nota >= 100) return 'Organização parcial. Alguns parágrafos desalinhados ou progressão temática fraca.';
  if (nota >= 60) return 'Baixa organização. Falta de coesão entre parágrafos e progressão temática comprometida.';
  return 'Muito baixa organização. Texto sem estrutura de parágrafos ou coerência temática.';
}

function gerarFeedbackC4(nota: number, detalhes: string[]): string {
  if (nota >= 180) return 'Foram encontrados conectivos variados. Confira se cada um expressa a relação de sentido pretendida.';
  if (nota >= 150) return 'Bom uso de conectivos. Relações de sentido claras entre as ideias.';
  if (nota >= 100) return 'Uso parcial de conectivos. Algumas relações de sentido não estão bem marcadas.';
  if (nota >= 60) return 'Pouco uso de conectivos. A argumentação fica difícil de seguir.';
  return 'Muito pouco uso de conectivos discursivos. Falta de encadeamento argumentativo.';
}

/* -------------------------------------------------------------------------- */
/*  Função principal de correção                                              */
/* -------------------------------------------------------------------------- */

function separarCopia(texto: string, textosBase: string[]) {
  const size = 8;
  const sourceWindows = new Set<string>();
  const tokenize = (input: string) => [...input.matchAll(/[\p{L}\p{N}]+/gu)];
  for (const source of textosBase) {
    const tokens = tokenize(source).map(word => word[0].toLocaleLowerCase('pt-BR'));
    for (let i = 0; i <= tokens.length - size; i++) sourceWindows.add(tokens.slice(i, i + size).join(' '));
  }
  const tokens = tokenize(texto);
  const words = tokens.map(word => word[0].toLocaleLowerCase('pt-BR'));
  const copied = new Set<number>();
  for (let i = 0; i <= words.length - size; i++) {
    if (sourceWindows.has(words.slice(i, i + size).join(' '))) {
      for (let j = i; j < i + size; j++) copied.add(j);
    }
  }
  let index = 0;
  const original = texto.replace(/[\p{L}\p{N}]+/gu, word => copied.has(index++) ? '' : word)
    .split(/\r?\n/).map(line => /[\p{L}\p{N}]/u.test(line) ? line : '').join('\n');
  return { original, copied: copied.size, proportion: words.length ? copied.size / words.length : 0 };
}

function faixa(nota: number) {
  return Math.max(0, Math.min(200, Math.floor((nota + 19) / 40) * 40));
}

export function corrigirRedacao(
  texto: string,
  tema: string,
  textosBase: string[] = [],
): RedacaoResultado {
  const { original, copied, proportion } = separarCopia(texto, textosBase);
  const palavras = contarPalavras(texto);
  const linhas = contarLinhas(original);
  const elementosGraficos = detectarElementosGraficos(texto);
  const temAssinatura = detectarAssinatura(texto);
  const result: RedacaoResultado = {
    texto, tema, palavras, linhas, elementosGraficos, temAssinatura, fugaTema: false,
    total: 0, anulado: false,
    competencias: { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 },
    feedback: { c1: '', c2: '', c3: '', c4: '', c5: '' },
  };
  let reason: RedacaoResultado['motivoAnulacao'];
  let message = '';
  if (!texto.trim()) {
    reason = 'branco';
    message = 'Texto em branco.';
  } else if (linhas <= 7) {
    reason = 'muito_curto';
    message = `A estimativa digital encontrou ${linhas} linhas autorais. No ENEM, um texto com até 7 linhas próprias é insuficiente.${copied ? ' Foram descontados trechos coincidentes com os textos motivadores.' : ''}`;
  } else if (temAssinatura) {
    reason = 'identificacao';
    message = 'Foi encontrado um padrão explícito de identificação pessoal no texto.';
  } else if (detectarLinguaEstrangeira(original)) {
    reason = 'lingua_estrangeira';
    message = 'Há indícios fortes de uso predominante de língua estrangeira. Confirme esse ponto em uma revisão humana.';
  }
  if (reason) {
    result.anulado = true;
    result.motivoAnulacao = reason;
    result.feedback = { c1: message, c2: message, c3: message, c4: message, c5: message };
    return result;
  }

  const c1 = avaliarC1(original);
  const c2 = avaliarC2(tema, original);
  const c3 = avaliarC3(original, palavrasChaveTema(tema));
  const c4 = avaliarC4(original);
  const c5 = avaliarC5(original);
  result.competencias = {
    c1: faixa(c1.nota), c2: faixa(proportion >= 0.25 ? Math.min(80, c2.nota) : c2.nota),
    c3: faixa(c3.nota), c4: faixa(c4.nota), c5: faixa(c5.nota),
  };
  result.total = Object.values(result.competencias).reduce((sum, score) => sum + score, 0);
  const feedback = (assessment: { feedback: string; detalhes: string[] }) =>
    assessment.detalhes.length ? assessment.detalhes.join(' ') : assessment.feedback;
  result.feedback = {
    c1: feedback(c1),
    c2: [feedback(c2), copied ? 'Há trechos coincidentes com o material motivador. Desenvolva o argumento com redação própria.' : ''].filter(Boolean).join(' '),
    c3: feedback(c3),
    c4: feedback(c4),
    c5: c5.feedback,
  };
  return result;
}

/* -------------------------------------------------------------------------- */
/*  Helpers de exibição                                                       */
/* -------------------------------------------------------------------------- */

/** Retorna a classificação textual de uma nota de competência (0-200). */
export function classificarCompetencia(nota: number): string {
  if (nota === 0) return 'Anulada';
  if (nota >= 180) return 'Excelente';
  if (nota >= 150) return 'Bom';
  if (nota >= 120) return 'Satisfatório';
  if (nota >= 80) return 'Parcial';
  if (nota >= 40) return 'Insuficiente';
  return 'Muito insuficiente';
}

/** Retorna a cor (Tailwind) associada à classificação de uma competência. */
export function corCompetencia(nota: number): string {
  if (nota === 0) return 'text-gray-400';
  if (nota >= 180) return 'text-emerald-600';
  if (nota >= 150) return 'text-green-600';
  if (nota >= 120) return 'text-amber-600';
  if (nota >= 80) return 'text-orange-600';
  if (nota >= 40) return 'text-red-600';
  return 'text-red-800';
}

/** Nota total em porcentagem (0-100). */
export function percentualTotal(total: number): number {
  return Math.round((total / 1000) * 100);
}
