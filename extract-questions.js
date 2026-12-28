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
      const subjMap = { 'MA': 'mat', 'FI': 'fis', 'QU': 'qui', 'BI': 'bio', 'LI': 'lin', 'HU': 'hum' };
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

console.log('Total questions extracted:', allQuestions.length);
console.log('SAT:', allQuestions.filter(q => q.subject === 'sat').length);
console.log('ENEM:', allQuestions.filter(q => q.subject === 'enem').length);

// Verificar ordem ENEM
const enemQuestions = allQuestions.filter(q => q.subject === 'enem');
console.log('\nFirst 5 ENEM IDs:', enemQuestions.slice(0, 5).map(q => q.id));
console.log('Last 5 ENEM IDs:', enemQuestions.slice(-5).map(q => q.id));

// Gerar TypeScript para as questões ENEM
let tsContent = `/**
 * Questões extraídas do adaptia_antigo/adaptia.html
 * Banco completo: Matemática, Física, Química, Biologia, Linguagens, Humanas, SAT, ENEM
 * Gerado automaticamente em ${new Date().toISOString()}
 */

export type SubjectId = 'mat' | 'fis' | 'qui' | 'bio' | 'lin' | 'hum' | 'sat' | 'enem';
export type Difficulty = 1 | 2 | 3;

export interface Question {
  id: string;
  subject: SubjectId;
  topic: string;
  difficulty: Difficulty;
  text: string;
  options: string[];
  answer: number;
  explanation: string;
  passage?: string | null;
  domain?: string;
  type?: 'mc' | 'spr';
  spr?: number;
}

export interface TopicQuestions {
  name: string;
  questions: Question[];
}

export interface SubjectData {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  topics: Record<string, TopicQuestions>;
}

export const SUBJECTS_DATA: SubjectData[] = [`;

const subjectNames = {
  'mat': 'Matemática',
  'fis': 'Física',
  'qui': 'Química',
  'bio': 'Biologia',
  'lin': 'Linguagens e Códigos',
  'hum': 'Ciências Humanas',
  'sat': 'SAT Digital',
  'enem': 'ENEM',
};

const subjectIcons = {
  'mat': '🔢',
  'fis': '⚙️',
  'qui': '🧪',
  'bio': '🔬',
  'lin': '📖',
  'hum': '🌍',
  'sat': '📝',
  'enem': '📋',
};

const subjectColors = {
  'mat': '#7c6cff',
  'fis': '#0ea5e9',
  'qui': '#ec4899',
  'bio': '#22c55e',
  'lin': '#f59e0b',
  'hum': '#ef4444',
  'sat': '#8B5CF6',
  'enem': '#0052CC',
};

// Agrupar questões por assunto e tópico
const subjectData = {};

allQuestions.forEach(q => {
  if (!subjectData[q.subject]) {
    subjectData[q.subject] = {
      id: q.subject,
      name: subjectNames[q.subject] || q.subject,
      icon: subjectIcons[q.subject] || '📖',
      color: subjectColors[q.subject] || '#0052CC',
      description: '',
      topics: {},
    };
  }
  if (!subjectData[q.subject].topics[q.topic]) {
    subjectData[q.subject].topics[q.topic] = { name: q.topicName || q.topic, questions: [] };
  }
  subjectData[q.subject].topics[q.topic].questions.push({
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
    text: q.text,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
  });
});

for (const [subjId, data] of Object.entries(subjectData)) {
  tsContent += `\n  {\n    id: '${data.id}',\n    name: '${data.name}',\n    icon: '${data.icon}',\n    color: '${data.color}',\n    description: '${data.description}',\n    topics: {`;
  const topicEntries = [];
  for (const [topicKey, topicData] of Object.entries(data.topics)) {
    const questionsJson = JSON.stringify(topicData.questions, null, 4);
    topicEntries.push(`      '${topicKey}': { name: '${topicData.name}', questions: ${questionsJson} }`);
  }
  tsContent += topicEntries.join(',\n');
  tsContent += `\n    }\n  },`;
}

tsContent += `\n];\n\n`;

tsContent += `export function getQuestionsBySubject(subjectId: SubjectId): Question[] {\n`;
tsContent += `  const subject = SUBJECTS_DATA.find(s => s.id === subjectId);\n`;
tsContent += `  if (!subject) return [];\n`;
tsContent += `  const all: Question[] = [];\n`;
tsContent += `  Object.values(subject.topics).forEach(topic => {\n`;
tsContent += `    all.push(...topic.questions);\n`;
tsContent += `  });\n`;
tsContent += `  return all;\n`;
tsContent += `}\n\n`;

tsContent += `export function getQuestionsByTopic(subjectId: SubjectId, topicKey: string): Question[] {\n`;
tsContent += `  const subject = SUBJECTS_DATA.find(s => s.id === subjectId);\n`;
tsContent += `  if (!subject) return [];\n`;
tsContent += `  return subject.topics[topicKey]?.questions || [];\n`;
tsContent += `}\n\n`;

tsContent += `export function getAllQuestions(): Question[] {\n`;
tsContent += `  const all: Question[] = [];\n`;
tsContent += `  SUBJECTS_DATA.forEach(subject => {\n`;
tsContent += `    Object.values(subject.topics).forEach(topic => {\n`;
tsContent += `      all.push(...topic.questions);\n`;
tsContent += `    });\n`;
tsContent += `  });\n`;
tsContent += `  return all;\n`;
tsContent += `}\n`;

fs.writeFileSync('./src/lib/questions-adaptia.ts', tsContent);
console.log('\nArquivo gerado: src/lib/questions-adaptia.ts');
