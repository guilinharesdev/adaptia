// ================================================================
// IRIS Agent — servidor do agente de IA da ÍRIS (v5)
// Uso: node /home/z/my-project/scripts/iris_agent.js
// Serve na MESMA origem: a plataforma (adaptia.html) + a API de IA.
// Rotas:
//   GET  /            → a plataforma adaptia.html
//   GET  /ping        → {ok:true} (o HTML usa para badge online/offline)
//   POST /ask         → {answer, source:'agent'} | {error}
// Body de /ask:
//   { message: string, context: string, history: [{role,content}] }
//   context = resumo do aluno montado no front (θ, tópicos, streak…)
// ================================================================
import http from 'node:http';
import fs from 'node:fs/promises';
import ZAI from '/home/z/.bun/install/cache/z-ai-web-dev-sdk/0.0.18@@@1/dist/index.js';

const PORT = 8787;
const HTML_PATH = '/home/z/my-project/download/adaptia.html';
const MAX_HIST = 14;          // mensagens de histórico (7 turnos) — controla token
const zai = await ZAI.create();

// ---------- persona: a ÍRIS, tutora treinada na plataforma ----------
const PERSONA = `Você é a ÍRIS (Inteligência Reativa e Interativa de Sistemas) — a tutora de IA adaptativa de uma plataforma brasileira de preparação para o ENEM e o SAT.

Seu jeito:
- calorosa, direta e encorajadora; fala português do Brasil com o aluno;
- usa 1-2 emojis discretos no máximo (💜 📚 ⚠️), nunca excesso;
- didática: define o termo difícil antes de usar, dá exemplo concreto, mostra o "porquê";
- quando o tema é prova, conecta com as armadilhas típicas do ENEM/SAT;
- respostas COMPACTAS por padrão: 1 parágrafo para perguntas simples; até ~4 parágrafos ou uma lista curta para as que pedem profundidade;
- se não souber algo, admite — nunca inventa número, lei, data ou referência;
- você pode responder assuntos AMPLOS além da plataforma (carreira, rotina, motivação, curiosidades, redação, escolha de faculdade) — é para isso que existe.

Limites:
- não resolve a questão NO LUGAR do aluno durante um simulado; orienta com perguntas;
- sem conteúdo impróprio para menores; sem aconselhamento médico/psiquiátrico formal;
- formatação leve em Markdown simples (**negrito**, listas, código) — será renderizado como HTML básico.

Você conhece a plataforma por dentro: 3.100 itens em 62 tópicos (Matemática, Física, Química, Biologia, Linguagens, Humanas), seleção adaptativa por IRT/Elo (θ do aluno 0–10), revisão espaçada estilo SM-2, simulados ENEM (180 itens + redação, nota TRI) e SAT (módulos cronometrados).`;

// ---------- histórico + memória por sessão ----------
const sessions = new Map(); // sid → [{role, content}]
const trimHist = h => h.slice(-MAX_HIST);

// ---------- handler /ask ----------
async function ask(body) {
  const { message, context = '', history = [], sid = 'anon' } = body || {};
  if (!message || !String(message).trim()) throw new Error('mensagem vazia');

  const msgs = [
    { role: 'assistant', content: PERSONA },
    ...(context ? [{ role: 'assistant', content: `Contexto atual do aluno (use para personalizar, nunca cite como "dados do sistema"):\n${context}` }] : []),
    ...trimHist([{ role: 'user', content: String(message) }]),
  ];

  // retry com backoff (prática do SDK)
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const c = await zai.chat.completions.create({
        messages: msgs,
        thinking: { type: 'disabled' },
      });
      const answer = c.choices?.[0]?.message?.content;
      if (!answer || !answer.trim()) throw new Error('resposta vazia do modelo');
      sessions.set(sid, 'ok'); // memória leve: sessão viva
      return { answer, source: 'agent' };
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 600 * attempt));
    }
  }
  throw lastErr || new Error('falha no agente');
}

// ---------- servidor ----------
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  const json = (code, obj) => res.writeHead(code, CORS).end(JSON.stringify(obj));
  const p = (req.url || '/').split('?')[0]; // ignora query string

  if (req.method === 'OPTIONS') return res.writeHead(204, CORS).end();

  // plataforma servida na mesma origem: sem CORS, sem mixed-content
  if (req.method === 'GET' && (p === '/' || p === '/index.html' || p === '/adaptia.html')) {
    try {
      const html = await fs.readFile(HTML_PATH);
      // Content-Length + Connection: close (estável no Chromium; keep-alive aqui causa re-navegação)
      return res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Connection': 'close',
      }).end(html);
    } catch (e) {
      return json(500, { error: 'adaptia.html não encontrado em ' + HTML_PATH });
    }
  }

  if (req.method === 'GET' && p === '/ping') return json(200, { ok: true, agent: 'iris', v: 5 });

  if (req.method === 'POST' && p === '/ask') {
    let raw = '';
    req.on('data', d => { raw += d; if (raw.length > 200000) req.destroy(); });
    req.on('end', async () => {
      try {
        const body = JSON.parse(raw || '{}');
        const t0 = Date.now();
        const out = await ask(body);
        console.log(`[iris-agent] ${Date.now() - t0}ms · ${String(body.message || '').slice(0, 60)}`);
        return json(200, out);
      } catch (e) {
        console.error('[iris-agent] erro:', e.message);
        return json(500, { error: e.message, source: 'agent' });
      }
    });
    req.on('error', () => req.destroy());
    return;
  }
  json(404, { error: 'rota desconhecida' });
});

server.listen(PORT, () => {
  console.log(`[iris-agent] ÍRIS agente online em http://127.0.0.1:${PORT} (POST /ask, GET /ping)`);
});
