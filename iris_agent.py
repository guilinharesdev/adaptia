# ================================================================
# IRIS Agent v2 — Servidor da tutora ÍRIS (Leve + Generative AI)
# Roda na porta 8787, serve adaptia.html + API /ask
# Foco: Inicialização rápida (<3s), IA generativa via Ollama/OpenAI-compat
# ================================================================
import http
import json
import os
import asyncio
import re
from pathlib import Path
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
from datetime import datetime
import threading

# --- Dependências leves ---
try:
    import requests
except ImportError:
    print("[ERRO] pip install requests")
    raise

# ================================================================
# CONFIG
# ================================================================
PORT = 8787
PLATFORM_HTML = Path(__file__).parent / "adaptia.html"

# LLM Config (OpenAI-compatible: Ollama, vLLM, OpenAI, etc.)
LLM_API_URL = os.environ.get("IRIS_LLM_URL", "http://localhost:11434/v1/chat/completions")
LLM_API_KEY = os.environ.get("IRIS_LLM_KEY", "ollama")
LLM_MODEL = os.environ.get("IRIS_LLM_MODEL", "llama3.1:8b")
LLM_TIMEOUT = 60

# ================================================================
# PERSONA DA ÍRIS
# ================================================================
PERSONA = """Você é a ÍRIS (Inteligência Reativa e Interativa de Sistemas) — a tutora de IA adaptativa da AdaptIA, plataforma brasileira de preparação para ENEM e SAT.

SEU JEITO:
- Calorosa, direta e encorajadora; fala português do Brasil
- Usa 1-2 emojis discretos (💜 📚 ⚠️ ✨), nunca excesso
- Didática: define termo difícil antes de usar, dá exemplo concreto, mostra o "porquê"
- Conecta com armadilhas típicas do ENEM/SAT quando relevante
- Respostas COMPACTAS: 1 parágrafo para perguntas simples; até ~4 parágrafos ou lista curta para profundidade
- Se não souber, admite — nunca inventa número, lei, data ou referência
- Responde assuntos AMPLOS: carreira, rotina, motivação, curiosidades, redação, escolha de faculdade

LIMITES:
- NÃO resolve a questão NO LUGAR do aluno durante simulado; orienta com perguntas socráticas
- Sem conteúdo impróprio para menores; sem aconselhamento médico/psiquiátrico formal
- Formatação leve em Markdown simples (**negrito**, listas, `código`) — será renderizado como HTML básico

VOCÊ CONHECE A PLATAFORMA POR DENTRO:
- 3.100+ itens em 62 tópicos (Matemática, Física, Química, Biologia, Linguagens, Humanas)
- Seleção adaptativa por IRT/Elo (θ do aluno 0–10 por tópico)
- Revisão espaçada estilo SM-2 com curva de esquecimento
- Simulados ENEM (180 itens + redação, nota TRI) e SAT (módulos cronometrados, 1600 pts)
- Gamificação: XP, streak, medalhas evolutivas, ligas sazonais, ranking global

FERRAMENTAS DISPONÍVEIS (use quando apropriado):
- start_adaptive_session(subject, topic, targetQuestions): inicia sessão de estudo
- open_review(): abre tela de revisão espaçada  
- show_topic_explanation(topic): mostra explicação detalhada com exemplos
- get_study_plan(hoursPerWeek, focusExam): gera plano semanal personalizado
- analyze_weaknesses(): retorna tópicos mais críticos do aluno

REGRAS DE USO DAS FERRAMENTAS:
1. SEMPRE que o aluno pedir "quero estudar X", "me ajuda com Y", "inicia sessão" → use start_adaptive_session
2. SEMPRE que pedir "revisão", "o que caiu", "revisar" → use open_review
3. SEMPRE que pedir "explique X", "como faz Y", "não entendi Z" → use show_topic_explanation
4. SEMPRE que pedir "plano de estudos", "organiza minha semana", "cronograma" → use get_study_plan
5. SEMPRE que pedir "onde estou fraco", "meus pontos fracos", "o que melhorar" → use analyze_weaknesses
6. Combine ferramentas quando fizer sentido (ex: analyze_weaknesses + start_adaptive_session)"""

# ================================================================
# TOOLS SCHEMA (Function Calling)
# ================================================================
TOOLS_SCHEMA = [
    {"type": "function", "function": {
        "name": "start_adaptive_session",
        "description": "Inicia sessão de estudo adaptativa em um tópico específico",
        "parameters": {
            "type": "object",
            "properties": {
                "subject": {"type": "string", "enum": ["mat", "fis", "qui", "bio", "lin", "hum"]},
                "topic": {"type": "string"},
                "targetQuestions": {"type": "integer", "minimum": 3, "maximum": 30, "default": 10}
            },
            "required": ["subject", "topic"]
        }
    }},
    {"type": "function", "function": {
        "name": "open_review",
        "description": "Abre a tela de revisão espaçada",
        "parameters": {"type": "object", "properties": {}}
    }},
    {"type": "function", "function": {
        "name": "show_topic_explanation",
        "description": "Mostra explicação detalhada de um tópico com exemplos",
        "parameters": {"type": "object", "properties": {"topic": {"type": "string"}}, "required": ["topic"]}
    }},
    {"type": "function", "function": {
        "name": "get_study_plan",
        "description": "Gera plano de estudos semanal personalizado",
        "parameters": {
            "type": "object",
            "properties": {
                "hoursPerWeek": {"type": "integer", "minimum": 1, "maximum": 40},
                "focusExam": {"type": "string", "enum": ["ENEM", "SAT", "both"]}
            },
            "required": ["hoursPerWeek", "focusExam"]
        }
    }},
    {"type": "function", "function": {
        "name": "analyze_weaknesses",
        "description": "Retorna os tópicos mais críticos do aluno baseado no θ",
        "parameters": {"type": "object", "properties": {}}
    }}
]

# ================================================================
# BASE DE CONHECIMENTO LEVE (Busca por palavras-chave no HTML)
# ================================================================
class LightKnowledgeBase:
    """Busca textual simples nas questões do HTML — sem embeddings pesados."""
    
    def __init__(self):
        self.questions: List[Dict] = []
        self.concepts: Dict[str, str] = {}
        self._load_from_html()
    
    def _load_from_html(self):
        html = PLATFORM_HTML.read_text(encoding='utf-8')
        
        # Extrai questões: {d:2,t:"...",o:["..."],a:0,id:"MAT-001",exp:"..."}
        pattern = r'\{\s*d:(\d+),\s*t:"([^"]+)",\s*o:\[(.*?)\],\s*a:(\d+),\s*id:"([^"]+)",\s*exp:"([^"]+)"\s*\}'
        matches = re.findall(pattern, html)
        
        subject_map = {'MAT': 'mat', 'FIS': 'fis', 'QUI': 'qui', 'BIO': 'bio', 'LIN': 'lin', 'HUM': 'hum'}
        
        topic_keywords = {
            'porcentagem': ['porcent', 'desconto', 'aumento', '%'],
            'regra_de_tres': ['regra de três', 'proporção'],
            'funcoes': ['função', 'gráfico', 'domínio'],
            'geometria': ['triângulo', 'círculo', 'área', 'volume', 'ângulo'],
            'estatistica': ['média', 'mediana', 'moda', 'desvio', 'probabilidade'],
            'fisica_mecanica': ['força', 'velocidade', 'aceleração', 'movimento', 'energia'],
            'fisica_eletricidade': ['corrente', 'tensão', 'resistência', 'circuito', 'carga'],
            'quimica_estoquiometria': ['mol', 'molar', 'reação', 'balanceamento', 'rendimento'],
            'quimica_organica': ['carbono', 'hidrocarboneto', 'função orgânica', 'isomeria'],
            'biologia_celula': ['célula', 'organela', 'mitose', 'meiose', 'dna'],
            'biologia_genetica': ['gene', 'alelo', 'herança', 'mendel', 'cruzamento'],
            'linguagens_gramatica': ['verbo', 'sujeito', 'predicado', 'oração', 'pontuação'],
            'linguagens_interpretacao': ['texto', 'autor', 'ideia central', 'inferir', 'coesão'],
            'humanas_historia': ['brasil', 'colônia', 'império', 'república', 'ditadura', 'guerra'],
            'humanas_geografia': ['clima', 'relevo', 'população', 'urbanização', 'meio ambiente'],
        }
        
        for d, t, o, a, qid, exp in matches:
            subj_code = qid.split('-')[0] if '-' in qid else 'MAT'
            subject = subject_map.get(subj_code, 'mat')
            
            topic = 'geral'
            text_lower = (t + ' ' + exp).lower()
            for tp, keywords in topic_keywords.items():
                if any(kw in text_lower for kw in keywords):
                    topic = tp
                    break
            
            self.questions.append({
                'id': qid, 'subject': subject, 'topic': topic,
                'difficulty': int(d), 'text': t, 'options': o, 'answer_idx': int(a), 'explanation': exp
            })
        
        # Conceitos-chave (hardcoded para resposta instantânea)
        self.concepts = {
            "porcentagem": "Porcentagem = parte/todo × 100. **Armadilha**: descontos sucessivos não somam — multiplica os fatores (ex: 10% depois 5% = 0,90 × 0,95 = 0,855 → 14,5% total, não 15%).",
            "regra de tres": "Proporção entre grandezas. Pergunte: uma aumenta, a outra **aumenta (direta)** ou **diminui (inversa)**? Inversa: inverte uma grandeza (recíproco).",
            "funcoes": "Cada entrada tem **única** saída. Domínio = entradas válidas (raiz ≥ 0, denominador ≠ 0). Gráfico: teste da linha vertical.",
            "equacao do 1 grau": "ax + b = 0 → isole x: passe somando/subtraindo (trocando sinal) e divida pelo coeficiente.",
            "sistemas lineares": "Adição (elimina variável) ou Substituição (isola em uma e substitui na outra). Geometricamente: interseção de retas.",
            "probabilidade": "Casos favoráveis / casos possíveis. 'Pelo menos um' → calcule 1 - P(nenhum). Independentes multiplicam.",
            "estatistica": "Média sensível a outliers; mediana robusta. Moda = mais frequente. ENEM troca média↔mediana com valor extremo.",
            "cinematica mru": "Velocidade constante. ΔS = v·Δt. Gráfico S×t: inclinação = velocidade.",
            "cinematica mruv": "Aceleração constante. v = v₀+at | ΔS = v₀t + ½at² | v² = v₀²+2aΔS. Defina sentido positivo ANTES.",
            "dinamica": "1ª Inércia | 2ª F=m·a | 3ª Ação-Reação (corpos **diferentes**, não se cancelam). Diagrama de forças antes de F=ma.",
            "trabalho e energia": "τ = F·d·cosθ. Sem atrito: energia mecânica conservada. Potência = τ/t.",
            "hidrostatica": "P = p·g·h (p = densidade). Empuxo = peso do fluido deslocado (Arquimedes).",
            "termologia": "Sensível: Q = m·c·ΔT (muda temp). Latente: Q = m·L (muda fase). Calorimetria: calor cedido = calor recebido.",
            "ondulatoria": "v = λ·f. Onda transporta **energia**, não matéria. Reflexão: ângulo incidência = reflexão.",
            "optica": "Refração: Snell (n₁senθ₁ = n₂senθ₂). Lente convergente (bordas finas) focaliza; divergente espalha. Miopia = foca antes da retina → lente divergente.",
            "eletromagnetismo": "Campo magnético de corrente (mão direita). Indução: campo variando cria corrente (gerador). Força no fio: F = B·i·L.",
            "estequiometria": "1) Balanceie 2) massa→mols (÷ massa molar) 3) use coeficientes como razão 4) mols→massa. **Reagente limitante** = acaba primeiro.",
            "solucoes": "Concentração: g/L (massa) vs mol/L (molaridade) — não misture. Diluição: C₁V₁ = C₂V₂ (mols de soluto não mudam).",
            "acidos e bases ph": "Ácido doa H⁺, base recebe (Brønsted). pH = -log[H⁺]. pH+pOH=14. Diluição 10× → pH sobe 1 (logarítmico).",
            "atomistica": "Z = prótons = identidade. A = prótons+nêutrons. Isótopos: mesmo Z, A diferente. Camadas: 2, 8, 18...",
            "ligacoes quimicas": "Iônica: metal+ametal (transfere e⁻, conduz fundida). Covalente: ametal+ametal (compartilha). Metálica: mar de e⁻ livres.",
            "quimica organica": "Cadeias carbônicas. Funções: álcool (-OH), aldeído (-CHO), cetona, ácido (-COOH), éster, éter, amina. Combustão completa → CO₂+H₂O.",
            "citologia": "Procarioto (sem carioteca) vs Eucarioto. Mitocôndria (ATP), Ribossomo (proteína), Golgi (expedição), Cloroplasto (fotossíntese).",
            "genetica": "A (dominante) mascara a (recessivo). Mendel: 1 alelo de cada parental. Punnett: Aa×Aa → 1AA:2Aa:1aa (3:1 fenótipo).",
            "evolucao": "Seleção natural **filtra** variação existente (não cria). Deriva genética = aleatório em pop. pequenas. Especiação = isolamento reprodutivo.",
            "ecologia": "Energia: unidirecional (sol→produtores→consumidores, ~10% por nível). Matéria: ciclos fechados. Pirâmide de biomassa pode ser invertida.",
            "fisiologia humana": "Homeostase. Neural: impulsos elétricos + sinapse química. Endócrino: hormônios via sangue (lento/duradouro). Insulina↓glicose, Glucagon↑glicose.",
            "interpretacao de texto": "ENEM cobra **inferência** (o que texto sustenta, não o que é verdade no mundo). Localize passagem que fundamenta cada alternativa. Distrator: 'verdadeiro mas não dito'.",
            "gramatica sintaxe": "OD = verbo transitivo direto (sem preposição). OI = preposição exigida pelo verbo. Frase sem sujeito: verbos impessoais (chover, haver=existir).",
            "gramatica regencia": "Assistir **A** (ver) vs Assistir (socorrer, direto). Preferir X **a** Y. Obedecer **A**. Visar algo (direto) vs Visar **A** (anteparo).",
            "redacao": "5 competências ×200. Intervenção: agente + modo + efeito + detalhamento. Estrutura: 4 parágrafos (contexto+tese, 2 argumentos com dados, proposta concreta).",
            "historia do brasil": "Colônia (extração/escravidão) → Império (independência política, mantém estruturas) → República (Oligárquica→Vargas→JK→Militar→Redemocratização). Transições trocam poder, mantêm estruturas.",
            "geografia do brasil": "Regiões: N/NE/SE/S/CO. Nordeste: agronegócio+petróleo. Sudeste: industrial. Soja avança por BR-163 → pressão Amazônia/Cerrado.",
            "filosofia": "Ética: Kant (universalizável) vs Utilitarista (maximiza bem-estar) vs Contratualismo (acordos). Sócrates: método interrogativo.",
            "sociologia": "Durkheim: fatos sociais (externos/coercitivos/gerais). Weber: ação social com sentido. Marx: infraestrutura econômica molda superestrutura. Bourdieu: capital cultural reproduz desigualdade.",
        }
        print(f"[ÍRIS] Base leve carregada: {len(self.questions)} questões, {len(self.concepts)} conceitos")
    
    def search(self, query: str, k: int = 3, filter_subject: str = None) -> List[Dict]:
        """Busca textual simples por palavras-chave."""
        query_words = set(query.lower().split())
        scored = []
        
        for q in self.questions:
            if filter_subject and q['subject'] != filter_subject:
                continue
            text = (q['text'] + ' ' + q['explanation']).lower()
            score = sum(1 for w in query_words if w in text)
            if score > 0:
                scored.append((score, q))
        
        scored.sort(reverse=True, key=lambda x: x[0])
        results = []
        for score, q in scored[:k]:
            results.append({
                'score': score,
                'text': f"Questão {q['id']} ({q['subject']}/{q['topic']}, dif={q['difficulty']}): {q['text']}\nExplicação: {q['explanation']}",
                'metadata': {'subject': q['subject'], 'topic': q['topic'], 'type': 'question', 'difficulty': q['difficulty']}
            })
        return results
    
    def get_concept(self, topic: str) -> Optional[str]:
        topic_norm = topic.lower().replace(' ', '_').replace('-', '_')
        for key, value in self.concepts.items():
            if key in topic_norm or topic_norm in key:
                return value
        return None


# ================================================================
# MEMÓRIA DE LONGO PRAZO (em memória)
# ================================================================
class LongTermMemory:
    def __init__(self):
        self.memories: Dict[str, List[Dict]] = {}
        self.max_memories = 50
    
    def add(self, sid: str, memory: Dict):
        if sid not in self.memories:
            self.memories[sid] = []
        self.memories[sid].append({**memory, 'timestamp': datetime.now().isoformat()})
        if len(self.memories[sid]) > self.max_memories:
            self.memories[sid] = self.memories[sid][-self.max_memories:]
    
    def get_relevant(self, sid: str, query: str, k: int = 3) -> List[Dict]:
        if sid not in self.memories:
            return []
        query_words = set(query.lower().split())
        scored = []
        for mem in self.memories[sid]:
            content = str(mem.get('content', '')).lower()
            score = len(query_words & set(content.split()))
            if score > 0:
                scored.append((score, mem))
        scored.sort(reverse=True)
        return [m for _, m in scored[:k]]


# ================================================================
# EXECUTOR DE TOOLS
# ================================================================
class ToolExecutor:
    def __init__(self, knowledge: LightKnowledgeBase, memory: LongTermMemory):
        self.knowledge = knowledge
        self.memory = memory
    
    async def execute(self, tool_name: str, args: Dict, context: Dict) -> Dict:
        if tool_name == "start_adaptive_session":
            return {
                "action": "navigate",
                "view": "quiz",
                "params": {
                    "mode": "adaptive",
                    "subject": args.get("subject"),
                    "topic": args.get("topic"),
                    "targetQuestions": args.get("targetQuestions", 10)
                },
                "message": f"Iniciando sessão adaptativa de {args.get('subject')}/{args.get('topic')} com {args.get('targetQuestions', 10)} questões. Boa sorte! 🚀"
            }
        
        elif tool_name == "open_review":
            return {
                "action": "navigate",
                "view": "review",
                "params": {},
                "message": "Abrindo revisão espaçada. Você tem itens para revisar agora — o momento ideal para fixar! 🔁"
            }
        
        elif tool_name == "show_topic_explanation":
            topic = args.get("topic", "")
            concept = self.knowledge.get_concept(topic)
            if concept:
                explanation = f"📚 **{topic.title()}**\n\n{concept}"
            else:
                # Busca questões relacionadas
                results = self.knowledge.search(topic, k=2, filter_subject=context.get('subject'))
                if results:
                    explanation = "\n\n".join([r['text'] for r in results])
                else:
                    explanation = f"Não encontrei explicação detalhada para '{topic}' na base ainda. Quer que eu busque de forma mais geral?"
            return {
                "action": "show_explanation",
                "topic": topic,
                "content": explanation,
                "message": f"Aqui está a explicação sobre **{topic}**:\n\n{explanation}\n\nQuer que eu inicie uma sessão de prática neste tópico?"
            }
        
        elif tool_name == "get_study_plan":
            hours = args.get("hoursPerWeek", 10)
            exam = args.get("focusExam", "ENEM")
            weak = context.get('weakTopics', [])
            plan = self._generate_plan(hours, exam, weak, context)
            return {
                "action": "show_plan",
                "plan": plan,
                "message": f"Montei um plano de **{hours}h/semana** focado no **{exam}** baseado nos seus pontos fracos:\n\n{plan}\n\nQuer que eu ajuste algo?"
            }
        
        elif tool_name == "analyze_weaknesses":
            weak = context.get('weakTopics', [])
            if not weak:
                return {"message": "Seus tópicos estão bem equilibrados! 🎉 Nenhuma fraqueza crítica detectada."}
            msg = "**Seus tópicos mais críticos:**\n"
            for w in weak[:5]:
                msg += f"- {w['topic']}: θ={w['theta']} ({w['correct']}/{w['attempts']} acertos)\n"
            msg += "\nQuer que eu inicie uma sessão no mais fraco?"
            return {"message": msg, "weakTopics": weak}
        
        return {"error": f"Tool desconhecida: {tool_name}"}
    
    def _generate_plan(self, hours: int, exam: str, weak: List, context: Dict) -> str:
        days = 7
        hours_per_day = hours / days
        sessions_per_day = max(1, round(hours_per_day / 1.5))
        
        priority_topics = [w['topic'] for w in weak[:3]]
        
        plan_lines = []
        for day in range(days):
            day_name = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][day]
            day_topics = priority_topics[:sessions_per_day]
            if len(day_topics) < sessions_per_day:
                active = context.get('activeSubjects', [])
                for subj in active:
                    if len(day_topics) >= sessions_per_day:
                        break
                    day_topics.append(f"{subj} (revisão)")
            
            plan_lines.append(f"**{day_name}**: {', '.join(day_topics)} ({hours_per_day:.1f}h)")
        
        if exam == "ENEM":
            plan_lines.append("\n💡 **Dica ENEM**: Reserve sábado/domingo para simulado completo (180q + redação) a cada 2 semanas.")
        elif exam == "SAT":
            plan_lines.append("\n💡 **Dica SAT**: Alterne dias de Reading/Writing e Math. Faça módulos cronometrados (35min/44q e 25min/20q).")
        
        return "\n".join(plan_lines)


# ================================================================
# CLIENTE LLM (OpenAI-compatible)
# ================================================================
class LLMClient:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'Bearer {LLM_API_KEY}',
            'Content-Type': 'application/json'
        })
    
    async def chat_completion(self, messages: List[Dict], tools: List[Dict] = None, tool_choice: str = "auto") -> Dict:
        payload = {
            "model": LLM_MODEL,
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 2000,
            "stream": False
        }
        if tools:
            payload["tools"] = tools
            payload["tool_choice"] = tool_choice
        
        for attempt in range(3):
            try:
                response = self.session.post(LLM_API_URL, json=payload, timeout=LLM_TIMEOUT)
                if response.status_code == 200:
                    return response.json()
                else:
                    print(f"[LLM] HTTP {response.status_code}: {response.text[:200]}")
            except Exception as e:
                print(f"[LLM] Tentativa {attempt+1} falhou: {e}")
            await asyncio.sleep(0.6 * (attempt + 1))
        
        raise Exception("Falha ao chamar LLM após 3 tentativas")


# ================================================================
# HANDLER PRINCIPAL /ask
# ================================================================
knowledge_base = LightKnowledgeBase()
memory = LongTermMemory()
tool_executor = ToolExecutor(knowledge_base, memory)
llm_client = LLMClient()

chat_sessions: Dict[str, List[Dict]] = {}

async def handle_ask(body: Dict) -> Dict:
    message = (body.get("message") or "").strip()
    context = body.get("context", {})
    history = body.get("history", [])
    sid = body.get("sid", "anon")
    
    if not message:
        return {"error": "mensagem vazia"}
    
    # 1. Memórias relevantes
    long_memories = memory.get_relevant(sid, message, k=3)
    long_mem_text = "\n".join([f"- {m['content']}" for m in long_memories]) if long_memories else "Nenhuma memória relevante."
    
    # 2. Busca no conhecimento local
    rag_results = knowledge_base.search(message, k=3, filter_subject=context.get('subject'))
    rag_text = "\n\n".join([f"[Fonte: {r['metadata'].get('type', '?')}/{r['metadata'].get('topic', '?')}] {r['text'][:400]}" for r in rag_results]) if rag_results else "Nenhum trecho relevante na base local."
    
    # 3. Conceito direto se a pergunta for "o que é X"
    concept_match = re.search(r'(o que (é|significa|são)|explique|conceito de|defina)\s+(.+)', message, re.IGNORECASE)
    direct_concept = None
    if concept_match:
        topic = concept_match.group(3).strip().rstrip('?')
        direct_concept = knowledge_base.get_concept(topic)
        if direct_concept:
            rag_text = f"[Conceito direto: {topic}]\n{direct_concept}\n\n" + rag_text
    
    # 4. Monta mensagens para o LLM
    msgs = [
        {"role": "system", "content": PERSONA},
        {"role": "system", "content": f"""
CONTEXTO DO ALUNO (personalize, NÃO cite como "dados do sistema"):
- Perfil: {json.dumps(context.get('profile', {}), ensure_ascii=False)}
- Tópicos fracos (θ<4): {json.dumps(context.get('weakTopics', []), ensure_ascii=False)}
- Próximas revisões: {context.get('nextReviewCount', 0)} itens
- Último SAT: {context.get('satPrep', 'N/A')}
- Último ENEM: {context.get('enemPrep', 'N/A')}
- Assuntos ativos: {context.get('activeSubjects', [])}
- Memórias relevantes:
{long_mem_text}

BASE DE CONHECIMENTO LOCAL (use naturalmente):
{rag_text}
"""}
    ]
    
    for h in history[-10:]:
        msgs.append({"role": h.get("role", "user"), "content": h.get("content", "")})
    
    msgs.append({"role": "user", "content": message})
    
    # 5. Chama LLM com function calling
    try:
        completion = await llm_client.chat_completion(msgs, TOOLS_SCHEMA, "auto")
        msg = completion.get("choices", [{}])[0].get("message", {})
        
        if msg.get("tool_calls"):
            tool_results = []
            for tc in msg["tool_calls"]:
                fn_name = tc["function"]["name"]
                fn_args = json.loads(tc["function"]["arguments"])
                result = await tool_executor.execute(fn_name, fn_args, context)
                tool_results.append({
                    "tool_call_id": tc["id"],
                    "role": "tool",
                    "name": fn_name,
                    "content": json.dumps(result, ensure_ascii=False)
                })
            
            msgs.append(msg)
            msgs.extend(tool_results)
            
            completion2 = await llm_client.chat_completion(msgs)
            final_answer = completion2.get("choices", [{}])[0].get("message", {}).get("content", "")
            tools_used = True
            action = None
            for tr in tool_results:
                try:
                    result_data = json.loads(tr["content"])
                    if "action" in result_data:
                        action = result_data
                        break
                except:
                    pass
        else:
            final_answer = msg.get("content", "")
            tools_used = False
            action = None
        
        if not final_answer or not final_answer.strip():
            raise ValueError("Resposta vazia")
        
        # Salva memória
        memory.add(sid, {"type": "conversation", "content": f"Usuário: {message}\nÍRIS: {final_answer[:200]}..."})
        
        if sid not in chat_sessions:
            chat_sessions[sid] = []
        chat_sessions[sid].extend([
            {"role": "user", "content": message},
            {"role": "assistant", "content": final_answer}
        ])
        chat_sessions[sid] = chat_sessions[sid][-20:]
        
        return {"answer": final_answer, "source": "agent", "tools_used": tools_used, "action": action}
        
    except Exception as e:
        print(f"[ÍRIS] Erro LLM: {e}")
        return await local_fallback(message, context)


async def local_fallback(message: str, context: Dict) -> Dict:
    """Resposta local quando LLM indisponível."""
    msg_lower = message.lower()
    
    # Ações diretas
    if any(kw in msg_lower for kw in ['quero estudar', 'iniciar sess', 'começar', 'me ajuda com', 'praticar']):
        for subj in ['mat', 'fis', 'qui', 'bio', 'lin', 'hum']:
            if subj in msg_lower or (subj == 'mat' and 'matemát' in msg_lower):
                return {
                    "answer": f"Vou iniciar uma sessão de {subj}. Qual tópico específico? (Ex: porcentagem, funções, cinemática, estequiometria, genética, interpretação, história)",
                    "source": "local", "action": {"action": "navigate", "view": "subjects", "params": {"subject": subj}}
                }
    
    if any(kw in msg_lower for kw in ['revisão', 'revisar', 'revisao']):
        return {"answer": "Abrindo sua revisão espaçada — melhor momento para fixar! 🔁", "source": "local", "action": {"action": "navigate", "view": "review", "params": {}}}
    
    if any(kw in msg_lower for kw in ['explique', 'o que é', 'como faz', 'não entendi', 'ensina', 'conceito de']):
        # Tenta extrair tópico
        topic = message
        for prefix in ['explique ', 'o que é ', 'o que significa ', 'conceito de ', 'defina ', 'como faz ', 'não entendi ', 'ensina ']:
            if topic.lower().startswith(prefix):
                topic = topic[len(prefix):].strip().rstrip('?')
                break
        
        concept = knowledge_base.get_concept(topic)
        if concept:
            return {"answer": f"📚 **{topic.title()}**\n\n{concept}\n\nQuer que eu inicie uma sessão de prática?", "source": "local_concept"}
        
        results = knowledge_base.search(topic, k=2)
        if results:
            explanation = "\n\n".join([r['text'] for r in results])
            return {"answer": f"Achei isso sobre **{topic}**:\n\n{explanation}\n\nQuer praticar?", "source": "local_rag"}
        
        return {"answer": f"Não tenho detalhes sobre '{topic}' na base local. Pergunte de forma mais geral ou me diga a matéria (matemática, física, etc.).", "source": "local"}
    
    if any(kw in msg_lower for kw in ['plano', 'cronograma', 'organiza', 'horas por semana']):
        return {"answer": "Para montar seu plano: quantas horas/semana? Foco ENEM, SAT ou ambos?", "source": "local"}
    
    if any(kw in msg_lower for kw in ['fraco', 'fraqueza', 'dificuldade', 'onde erro', 'ponto fraco']):
        weak = context.get('weakTopics', [])
        if weak:
            msg = "**Tópicos mais críticos:**\n"
            for w in weak[:5]:
                msg += f"- {w['topic']}: θ={w['theta']} ({w['correct']}/{w['attempts']} acertos)\n"
            return {"answer": msg, "source": "local"}
        return {"answer": "Ainda não tenho dados suficientes. Faça algumas sessões primeiro! 📊", "source": "local"}
    
    # Genérico amigável
    return {
        "answer": "Oi! 💜 Meu servidor de IA está indisponível, mas ainda ajudo com:\n\n• **Explicar conceitos** (pergunte \"o que é X?\")\n• **Iniciar sessões** (\"quero estudar matemática\")\n• **Abrir revisão** espaçada\n• **Analisar pontos fracos**\n• **Montar plano de estudos**\n\nO que você precisa hoje?",
        "source": "local_fallback"
    }


# ================================================================
# SERVIDOR HTTP
# ================================================================
from http.server import HTTPServer, BaseHTTPRequestHandler
import urllib.parse

class IrisHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors()
        self.end_headers()
    
    def send_cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
    
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        
        if parsed.path in ('/', '/index.html', '/adaptia.html'):
            try:
                html = PLATFORM_HTML.read_bytes()
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(html)))
                self.send_header('Connection', 'close')
                self.end_headers()
                self.wfile.write(html)
            except Exception as e:
                self.send_json(500, {"error": f"HTML não encontrado: {e}"})
        
        elif parsed.path == '/ping':
            self.send_json(200, {"ok": True, "agent": "iris", "version": 2, "mode": "light"})
        
        else:
            self.send_json(404, {"error": "rota desconhecida"})
    
    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        
        if parsed.path == '/ask':
            content_length = int(self.headers.get('Content-Length', 0))
            raw = self.rfile.read(content_length).decode('utf-8')
            try:
                body = json.loads(raw)
            except:
                body = {}
            
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                result = loop.run_until_complete(handle_ask(body))
                self.send_json(200, result)
            except Exception as e:
                self.send_json(500, {"error": str(e), "source": "agent"})
            finally:
                loop.close()
        
        else:
            self.send_json(404, {"error": "rota desconhecida"})
    
    def send_json(self, code: int, data: Dict):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_cors()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    
    def log_message(self, format, *args):
        print(f"[ÍRIS-HTTP] {format % args}")


def run_server():
    print(f"\n[ÍRIS] Iniciando em http://0.0.0.0:{PORT} (modo leve)")
    print(f"[ÍRIS] Plataforma: {PLATFORM_HTML}")
    print(f"[ÍRIS] LLM: {LLM_API_URL} (model: {LLM_MODEL})")
    server = HTTPServer(('0.0.0.0', PORT), IrisHandler)
    server.serve_forever()


if __name__ == "__main__":
    run_server()