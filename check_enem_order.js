const fs = require('fs');
const data = fs.readFileSync('./src/lib/questions-adaptia.ts', 'utf8');

// Extrair questões ENEM
const enemRegex = /\{id:"(E[^"]+)","subject":"enem","topic":"([^"]+)","difficulty":(\d+),"text":"([^"]*)","options":\[([^\]]*)\],"answer":(\d+),"explanation":"([^\"]*)"/g;
const enemQuestions = [];
let m;
while ((m = enemRegex.exec(data)) !== null) {
  enemQuestions.push({ id: m[1], topic: m[2], diff: m[3], text: m[4].substring(0, 60) });
}

console.log('Total questões ENEM:', enemQuestions.length);
console.log('Primeiras 10 IDs:', enemQuestions.slice(0, 10).map(q => q.id));
console.log('Últimas 5 IDs:', enemQuestions.slice(-5).map(q => q.id));

// Verificar áreas
const areas = [...new Set(enemQuestions.map(q => q.topic))];
console.log('Áreas encontradas:', areas);

// Verificar a ordem das áreas
const areaOrder = [];
enemQuestions.forEach(q => {
  if (!areaOrder.includes(q.topic)) areaOrder.push(q.topic);
});
console.log('Ordem das áreas:', areaOrder);

// Verificar se Linguagens vem primeiro, depois Humanas, depois Natureza, depois Matemática
const areaSequence = areaOrder.map(a => {
  if (a.includes('Linguagens')) return 'LC';
  if (a.includes('Humanas')) return 'CH';
  if (a.includes('Natureza')) return 'CN';
  if (a.includes('Matemática')) return 'MT';
  return '??';
});
console.log('Sequência de áreas:', areaSequence.join(' → '));

// Verificar contagem por área
const areaCount = {};
enemQuestions.forEach(q => {
  const area = q.topic;
  areaCount[area] = (areaCount[area] || 0) + 1;
});
console.log('Contagem por área:', areaCount);
