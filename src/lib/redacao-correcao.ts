// ============================================================================
// AdaptIA — Motor de Correção de Redação ENEM
//
// Implementa as 5 competências oficiais do ENEM (0 a 200 cada, total 0 a 1000),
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
  /atenciosamente/i,
  /cordialmente/i,
  /assinado por/i,
  /assinatura:/i,
  /atenciosamente,/i,
  /cordialmente,/i,
  /[\s,](joão|maria|pedro|ana|lucas|carlos|fernanda|juliana|rafael|bruna)[\s,.]/i,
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
  return texto.split('\n').filter((l) => l.trim().length > 0).length;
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
  // Linha final com padrão "Nome, Cidade" ou apenas nome próprio isolado
  const linhas = texto.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const ultima = linhas[linhas.length - 1] || '';
  // Última linha curta (até 40 chars), sem ponto final, com padrão de nome próprio
  if (ultima.length > 0 && ultima.length <= 40 && !ultima.endsWith('.')) {
    const palavrasUltima = ultima.split(/\s+/);
    if (palavrasUltima.length >= 1 && palavrasUltima.length <= 6) {
      const temNomeProprio = palavrasUltima.some((p) => /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+$/.test(p));
      if (temNomeProprio) return true;
    }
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
  // Mais de 25% de palavras estrangeiras → considera língua estrangeira
  return estrangeiras / tokens.length > 0.25;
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
  const lower = texto.toLowerCase();
  const encontrados = new Set<string>();
  let total = 0;
  for (const c of CONECTIVOS_C4) {
    const regex = new RegExp(c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = lower.match(regex);
    if (matches) {
      total += matches.length;
      encontrados.add(c);
    }
  }
  return { total, unicos: encontrados };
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

  // Pontuação interna (vírgulas/pontos) proporcional ao tamanho
  const sinaisPontuacao = (texto.match(/[.,;:!?]/g) || []).length;
  const taxaPontuacao = palavras > 0 ? sinaisPontuacao / palavras : 0;
  if (taxaPontuacao < 0.05) {
    nota -= 20;
    detalhes.push('Pouca pontuação interna — dificulta a leitura e a respiração do texto.');
  } else if (taxaPontuacao > 0.25) {
    nota -= 10;
    detalhes.push('Pontuação excessiva — pode indicar frases fragmentadas.');
  }

  // Espaçamento duplo / espaços no início de linha
  if (/\s{2,}/.test(texto)) {
    nota -= 10;
    detalhes.push('Espaçamento duplo detectado — revisar digitação.');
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

  // Acrônimo/símbolos excessivos (não conta como erro de norma, mas sinaliza)
  const simbolos = (texto.match(/[^\w\sáàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]/g) || []).length;
  if (simbolos > palavras * 0.1) {
    nota -= 10;
    detalhes.push('Muitos símbolos não alfabéticos — evitar desenhos/cifras na redação.');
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
): { nota: number; feedback: string; fugaTema: boolean; detalhes: string[] } {
  const detalhes: string[] = [];
  const sobreposicao = sobreposicaoTema(tema, texto);
  const chaves = palavrasChaveTema(tema);

  let fuga = false;
  let nota = 200;

  // Regra: fuga total ao tema → C2 = 0 e redação anulada
  if (sobreposicao < 0.15 && chaves.length > 0) {
    fuga = true;
    nota = 0;
    detalhes.push('Fuga total ao tema: o texto não desenvolve o tema proposto.');
    const feedback = gerarFeedbackC2(nota, detalhes, true);
    return { nota: 0, feedback, fugaTema: true, detalhes };
  }

  // Penaliza sobreposição baixa (fuga parcial)
  if (sobreposicao < 0.4) {
    nota -= 60;
    detalhes.push('Baixa relação com o tema proposto — desenvolver mais o tema central.');
  } else if (sobreposicao < 0.6) {
    nota -= 30;
    detalhes.push('Relação parcial com o tema — ampliar o desenvolvimento.');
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
    detalhes.push('Tese não explicitada no início — defender claramente um ponto de vista.');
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

  const feedback = gerarFeedbackC2(nota, detalhes, false);
  return { nota, feedback, fugaTema: false, detalhes };
}

/** C3 — Organização e coerência (0-200). */
function avaliarC3(texto: string, temaPalavras: string[]): { nota: number; feedback: string; detalhes: string[] } {
  const detalhes: string[] = [];
  let nota = 200;

  const paragrafos = contarParagrafos(texto);

  // Número ideal de parágrafos: 3 a 5 (introdução, desenvolvimento 1-3, conclusão)
  if (paragrafos < 3) {
    nota -= 40;
    detalhes.push(`Poucos parágrafos (${paragrafos}) — ideal: introdução, desenvolvimento e conclusão.`);
  } else if (paragrafos > 6) {
    nota -= 20;
    detalhes.push(`Muitos parágrafos (${paragrafos}) — pode prejudicar a coesão.`);
  }

  // Progressão temática
  if (!temProgressaoTematica(texto, temaPalavras)) {
    nota -= 30;
    detalhes.push('Progressão temática fraca — repetir ideias-chave entre parágrafos.');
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
    nota -= 15;
    detalhes.push('Poucas retomadas coesivas — usar pronomes/demonstrativos para ligar ideias.');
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

  const lower = texto.toLowerCase();

  // Componentes da proposta de intervenção: agente, ação, meio, efeito
  const indicadoresAgente = [
    'governo','estado','poder público','sociedade','cidadão','população',
    'ministério','prefeitura','congresso','presidente','autoridade',
    'empresa','instituicao','instituição','órgão','órgao',
  ];
  const indicadoresAcao = [
    'deve','deveria','precisa','necessita','implementar','criar','criar',
    'estabelecer','garantir','assegurar','promover','desenvolver','executar',
    'realizar','adotar','tomar','fazer','viabilizar','assegurar',
  ];
  const indicadoresMeio = [
    'por meio de','através de','através','via','por meio','com','usando',
    'utilizando','por intermédio','por meio de leis','por programas',
    'por campanhas','por meio de',
  ];
  const indicadoresEfeito = [
    'para que','a fim de','com o objetivo de','visando','de modo que',
    'resultando em','gerando','provocando','resultará', 'resultará em',
    'melhorar','reduzir','eliminar','evitar','combater','superar',
  ];

  const temAgente = indicadoresAgente.some((a) => lower.includes(a));
  const temAcao = indicadoresAcao.some((a) => lower.includes(a));
  const temMeio = indicadoresMeio.some((m) => lower.includes(m));
  const temEfeito = indicadoresEfeito.some((e) => lower.includes(e));

  const componentes = [temAgente, temAcao, temMeio, temEfeito].filter(Boolean).length;

  if (componentes === 0) {
    nota -= 120;
    detalhes.push('Proposta de intervenção ausente — apresentar agente, ação, meio e efeito.');
  } else if (componentes === 1) {
    nota -= 80;
    detalhes.push('Proposta incompleta — faltam elementos (agente, ação, meio, efeito).');
  } else if (componentes === 2) {
    nota -= 45;
    detalhes.push('Proposta parcialmente desenvolvida — detalhar meio e efeito.');
  } else if (componentes === 3) {
    nota -= 20;
    detalhes.push('Proposta quase completa — detalhar melhor um dos elementos.');
  }

  // Detalhamento: proposta em parágrafo próprio (conclusão)
  const blocos = texto.split(/\n\s*\n/).filter((b) => b.trim().length > 0);
  const ultimoParagrafo = blocos[blocos.length - 1] || '';
  const ultimoTemIntervencao = indicadoresAcao.some((a) => ultimoParagrafo.toLowerCase().includes(a));
  if (!ultimoTemIntervencao) {
    nota -= 20;
    detalhes.push('Proposta de intervenção não está na conclusão — dedicar o último parágrafo à proposta.');
  }

  // Respeito aos direitos humanos (sinalizar se houver conteúdo discriminatório — heurística simples)
  const indicadoresDireitosHumanos = [
    'direitos humanos','dignidade','igualdade','respeito','cidadania',
    'inclusão','acesso','saúde','educação','trabalho','moradia',
  ];
  const respeitaDH = indicadoresDireitosHumanos.some((d) => lower.includes(d));
  if (!respeitaDH && componentes > 0) {
    nota -= 15;
    detalhes.push('Vincular a proposta aos direitos humanos e à dignidade da pessoa.');
  }

  if (nota < 0) nota = 0;
  if (nota > 200) nota = 200;

  const feedback = gerarFeedbackC5(nota, detalhes, componentes);
  return { nota, feedback, detalhes };
}

/* -------------------------------------------------------------------------- */
/*  Feedback qualitativo                                                      */
/* -------------------------------------------------------------------------- */

function gerarFeedbackC1(nota: number, detalhes: string[]): string {
  if (nota === 0) return 'Anulada por regra eliminatória.';
  if (nota >= 180) return 'Ótimo domínio da norma culta. Poucos ou nenhum erro de ortografia, acentuação e pontuação.';
  if (nota >= 150) return 'Bom domínio da norma culta, com pequenos deslizes pontuais de pontuação ou acentuação.';
  if (nota >= 100) return 'Domínio parcial da norma culta. Revisar ortografia, concordância e uso de maiúsculas.';
  if (nota >= 60) return 'Baixo domínio da norma culta. Muitos erros de pontuação e grafia prejudicam a leitura.';
  return 'Muito baixo domínio da norma culta. É necessário revisar fundamentos de gramática e ortografia.';
}

function gerarFeedbackC2(nota: number, detalhes: string[], fuga: boolean): string {
  if (fuga) return 'Fuga total ao tema. A redação não desenvolve o tema proposto (nota zero nesta competência).';
  if (nota >= 180) return 'Excelente compreensão da proposta. Tese clara, defesa consistente do ponto de vista e não foge ao tema.';
  if (nota >= 150) return 'Boa compreensão da proposta. Desenvolve o tema com tese definida, mas pode aprofundar os argumentos.';
  if (nota >= 100) return 'Compreensão parcial do tema. Tese pouco clara ou desenvolvimento superficial.';
  if (nota >= 60) return 'Baixa compreensão da proposta. O texto se afasta do tema ou não defende um ponto de vista.';
  return 'Muito baixa compreensão da proposta. Não há relação clara com o tema proposto.';
}

function gerarFeedbackC3(nota: number, detalhes: string[]): string {
  if (nota >= 180) return 'Excelente organização e coerência. Parágrafos bem estruturados com progressão temática clara.';
  if (nota >= 150) return 'Boa organização. Parágrafos coerentes, com progressão temática adequada.';
  if (nota >= 100) return 'Organização parcial. Alguns parágrafos desalinhados ou progressão temática fraca.';
  if (nota >= 60) return 'Baixa organização. Falta de coesão entre parágrafos e progressão temática comprometida.';
  return 'Muito baixa organização. Texto sem estrutura de parágrafos ou coerência temática.';
}

function gerarFeedbackC4(nota: number, detalhes: string[]): string {
  if (nota >= 180) return 'Excelente uso de conectivos e marcadores de relação de sentido. Argumentação bem encadeada.';
  if (nota >= 150) return 'Bom uso de conectivos. Relações de sentido claras entre as ideias.';
  if (nota >= 100) return 'Uso parcial de conectivos. Algumas relações de sentido não estão bem marcadas.';
  if (nota >= 60) return 'Pouco uso de conectivos. A argumentação fica difícil de seguir.';
  return 'Muito pouco uso de conectivos discursivos. Falta de encadeamento argumentativo.';
}

function gerarFeedbackC5(nota: number, detalhes: string[], componentes: number): string {
  if (nota === 0) return 'Anulada por regra eliminatória.';
  if (nota >= 180) return 'Excelente proposta de intervenção. Contém agente, ação, meio/modo e efeito, detalhada e respeitando direitos humanos.';
  if (nota >= 150) return 'Boa proposta de intervenção. Apresenta a maioria dos elementos, com bom detalhamento.';
  if (nota >= 100) return 'Proposta parcial. Falta detalhamento de alguns elementos (agente, ação, meio ou efeito).';
  if (nota >= 60) return 'Proposta fraca. Poucos elementos da intervenção presentes, sem detalhamento.';
  return 'Proposta de intervenção ausente ou muito insuficiente.';
}

/* -------------------------------------------------------------------------- */
/*  Função principal de correção                                              */
/* -------------------------------------------------------------------------- */

export function corrigirRedacao(
  texto: string,
  tema: string,
  textosBase: string[] = [],
): RedacaoResultado {
  const palavras = contarPalavras(texto);
  const linhas = contarLinhas(texto);
  const elementosGraficos = detectarElementosGraficos(texto);
  const temAssinatura = detectarAssinatura(texto);
  const linguaEstrangeira = detectarLinguaEstrangeira(texto);
  const temaPalavras = palavrasChaveTema(tema);

  // Inicializa resultado padrão
  const resultado: RedacaoResultado = {
    texto,
    tema,
    total: 0,
    competencias: { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 },
    anulado: false,
    feedback: {
      c1: '',
      c2: '',
      c3: '',
      c4: '',
      c5: '',
    },
    palavras,
    linhas,
    elementosGraficos,
    temAssinatura,
    fugaTema: false,
  };

  // =========================================================================
  // REGRAS ELIMINATÓRIAS (avaliadas primeiro — ordem de prioridade)
  // =========================================================================

  // 1. Texto branco
  if (!texto || texto.trim().length === 0) {
    resultado.anulado = true;
    resultado.motivoAnulacao = 'branco';
    resultado.total = 0;
    resultado.competencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    resultado.feedback = {
      c1: 'Anulada: texto em branco.',
      c2: 'Anulada: texto em branco.',
      c3: 'Anulada: texto em branco.',
      c4: 'Anulada: texto em branco.',
      c5: 'Anulada: texto em branco.',
    };
    return resultado;
  }

  // 2. Muito curto (menos de ~50 palavras / menos de 7 linhas aproximadas)
  if (palavras < 50 || linhas < 7) {
    resultado.anulado = true;
    resultado.motivoAnulacao = 'muito_curto';
    resultado.total = 0;
    resultado.competencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    resultado.feedback = {
      c1: `Anulada: texto muito curto (${palavras} palavras, ${linhas} linhas). Mínimo recomendado: ~7 linhas / 50 palavras.`,
      c2: 'Anulada: texto muito curto para avaliar a compreensão do tema.',
      c3: 'Anulada: texto muito curto para avaliar organização.',
      c4: 'Anulada: texto muito curto para avaliar conectivos.',
      c5: 'Anulada: texto muito curto para propor intervenção.',
    };
    return resultado;
  }

  // 3. Língua estrangeira (exceto quando exigido — no ENEM não é exigido)
  if (linguaEstrangeira) {
    resultado.anulado = true;
    resultado.motivoAnulacao = 'lingua_estrangeira';
    resultado.total = 0;
    resultado.competencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    resultado.feedback = {
      c1: 'Anulada: uso de língua estrangeira não permitido na redação ENEM.',
      c2: 'Anulada: uso de língua estrangeira.',
      c3: 'Anulada: uso de língua estrangeira.',
      c4: 'Anulada: uso de língua estrangeira.',
      c5: 'Anulada: uso de língua estrangeira.',
    };
    return resultado;
  }

  // 4. Elementos gráficos (desenhos, símbolos, cifras excessivos)
  if (elementosGraficos) {
    resultado.anulado = true;
    resultado.motivoAnulacao = 'elementos_graficos';
    resultado.total = 0;
    resultado.competencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    resultado.feedback = {
      c1: 'Anulada: presença de elementos gráficos / símbolos não alfabéticos.',
      c2: 'Anulada: presença de elementos gráficos.',
      c3: 'Anulada: presença de elementos gráficos.',
      c4: 'Anulada: presença de elementos gráficos.',
      c5: 'Anulada: presença de elementos gráficos.',
    };
    return resultado;
  }

  // 5. Identificação (assinatura, nome, dados pessoais)
  if (temAssinatura) {
    resultado.anulado = true;
    resultado.motivoAnulacao = 'identificacao';
    resultado.total = 0;
    resultado.competencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    resultado.feedback = {
      c1: 'Anulada: identificação do candidato (assinatura/nome) não permitida.',
      c2: 'Anulada: identificação do candidato.',
      c3: 'Anulada: identificação do candidato.',
      c4: 'Anulada: identificação do candidato.',
      c5: 'Anulada: identificação do candidato.',
    };
    return resultado;
  }

  // =========================================================================
  // AVALIAÇÃO DAS 5 COMPETÊNCIAS (somente se não anulada por regra acima)
  // =========================================================================

  // C2 primeiro (para detectar fuga total ao tema)
  const c2 = avaliarC2(tema, texto);
  const fugaTema = c2.fugaTema;

  // Regra eliminatória: fuga total ao tema zera a redação inteira
  if (fugaTema) {
    resultado.anulado = true;
    resultado.motivoAnulacao = 'fuga_tema';
    resultado.fugaTema = true;
    resultado.total = 0;
    resultado.competencias = { c1: 0, c2: 0, c3: 0, c4: 0, c5: 0 };
    resultado.feedback = {
      c1: 'Redação anulada por fuga total ao tema (C2 = 0).',
      c2: c2.feedback,
      c3: 'Redação anulada por fuga total ao tema.',
      c4: 'Redação anulada por fuga total ao tema.',
      c5: 'Redação anulada por fuga total ao tema.',
    };
    return resultado;
  }

  // C1
  const c1 = avaliarC1(texto);
  // C3
  const c3 = avaliarC3(texto, temaPalavras);
  // C4
  const c4 = avaliarC4(texto);
  // C5
  const c5 = avaliarC5(texto);

  const total = c1.nota + c2.nota + c3.nota + c4.nota + c5.nota;

  resultado.fugaTema = false;
  resultado.competencias = { c1: c1.nota, c2: c2.nota, c3: c3.nota, c4: c4.nota, c5: c5.nota };
  resultado.total = total;
  resultado.feedback = {
    c1: c1.feedback,
    c2: c2.feedback,
    c3: c3.feedback,
    c4: c4.feedback,
    c5: c5.feedback,
  };

  return resultado;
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
