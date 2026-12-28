const fs = require('fs');

const html = fs.readFileSync('./adaptia_antigo/adaptia.html', 'utf8');

function decodeString(s) {
  return s.replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\\\/g, '\\');
}

function extractOptions(oRaw) {
  const options = [];
  const optRegex = /"([^"]*(?:\\.[^"]*)*)"/g;
  let optMatch;
  while ((optMatch = optRegex.exec(oRaw)) !== null) {
    options.push(decodeString(optMatch[1]));
  }
  return options;
}

// Extrair TODAS as questões do arquivo HTML na ordem exata em que aparecem
const questionRegex = /\{d:(\d),t:"([^"]*(?:\\.[^"]*)*)",o:\[([^\]]*)\],a:(\d),id:"([^"]+)",exp:"([^"]*(?:\\.[^"]*)*)"\}/g;

const allQuestions = [];
let qMatch;
while ((qMatch = questionRegex.exec(html)) !== null) {
  const id = qMatch[5];
  const difficulty = parseInt(qMatch[1]);
  const text = decodeString(qMatch[2]);
  const options = extractOptions(qMatch[3]);
  const answer = parseInt(qMatch[4]);
  const explanation = decodeString(qMatch[6]);

  // Determinar assunto pelo ID
  let subjectId = '';
  if (id.startsWith('S')) subjectId = 'sat';
  else if (id.startsWith('E')) subjectId = 'enem';
  else {
    const subjMatch = id.match(/^([A-Z]{2})/);
    if (subjMatch) {
      const subjCode = subjMatch[1];
      const subjMap = {
        'MA': 'mat', 'FI': 'fis', 'QU': 'qui', 'BI': 'bio', 'LI': 'lin', 'HU': 'hum',
      };
      subjectId = subjMap[subjCode] || '';
    }
  }

  // Extrair tópico do ID (ex: E1-LC-001 -> LC1, S1-RW1-001 -> RW1)
  let topicKey = '';
  const parts = id.split('-');
  if (parts.length >= 2) topicKey = parts[1];

  allQuestions.push({
    id,
    subject: subjectId,
    topic: topicKey,
    topicName: '',
    difficulty,
    text,
    options,
    answer,
    explanation,
    type: 'tradicional',
  });
}

console.log('Total questões extraídas:', allQuestions.length);
console.log('SAT:', allQuestions.filter(q => q.subject === 'sat').length);
console.log('ENEM:', allQuestions.filter(q => q.subject === 'enem').length);
const traditionalCount = allQuestions.filter(q => q.subject === 'mat' || q.subject === 'fis' || q.subject === 'qui' || q.subject === 'bio' || q.subject === 'lin' || q.subject === 'hum').length;
console.log('Tradicionais:', traditionalCount);

// Verificar ordem ENEM
const enemQuestions = allQuestions.filter(q => q.subject === 'enem');
console.log('\nPrimeiras 5 ENEM:', enemQuestions.slice(0, 5).map(q => q.id));
console.log('Últimas 5 ENEM:', enemQuestions.slice(-5).map(q => q.id));
