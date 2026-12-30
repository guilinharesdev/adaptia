"use client";

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react'
import { gsap } from 'gsap'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { makeStudySessionId, type QuestionRef, type StudySessionInput } from '../lib/study-progress'
import { ENEM_FORMATS, type EnemFormat } from '../lib/enem-format'
import { clearExamDraft, readExamDraft, writeExamDraft } from '../lib/exam-draft'
import { getEnemMock, getSatMockModule, SAT_MODULE_ORDER } from '../lib/mock-exams'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { CheckCircle, Clock, X, ArrowRight, RotateCcw, HelpCircle, Star, Edit3, Send, ChevronLeft, ChevronRight, Flag, Timer } from 'lucide-react'
import { cn } from '../lib/utils'
import {
  Question,
  getQuestionsBySubject,
  getQuestionsByTopic,
  loadQuestionBank,
  SubjectId,
  ENEM_MOCKS,
  getTriParameters,
} from '../lib/questions'
import { corrigirRedacao, type RedacaoResultado } from '../lib/redacao-correcao'
import {
  ItemParameters,
  TriResponse,
  itemInformation,
  estimateTheta,
  thetaToEnemScale,
  thetaToSatScale,
} from '../lib/tri'

gsap.registerPlugin()

interface QuizState {
  mode: string
  subject: string
  topics: string[]
  count: number
  difficulty: string
  questionRefs?: QuestionRef[]
  simuladoIndex?: number  // Índice do simulado (0-9 para SAT/ENEM)
  resumeExam?: boolean
  enemFormat?: EnemFormat
}

interface QuizQuestion extends Question {
  bank: SubjectId
  orderIndex: number
  userAnswer: number | null
  flagged: boolean
  passage?: string | null
}

export function Quiz() {
  const navigate = useNavigate()
  const location = useLocation()
  const { saveStudySession, saveEssay, user, isDemo } = useAuth()

  const quizState = location.state as QuizState | null

  // Derivados do quizState
  const isSimulado = quizState?.mode === 'enem' || quizState?.mode === 'sat'
  const subject = quizState?.subject
  const examMode = quizState?.mode === 'enem' || quizState?.mode === 'sat' ? quizState.mode : null
  const enemFormat = quizState?.enemFormat ?? 'full'
  const canWriteEssay = examMode === 'enem' && ENEM_FORMATS[enemFormat].essay
  const owner = !isDemo ? user?.id : undefined
  const examSessionId = useRef<string | null>(null)

  // Estados
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [bankStatus, setBankStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [bankAttempt, setBankAttempt] = useState(0)
  const [previousQuestions, setPreviousQuestions] = useState<QuizQuestion[]>([])
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveError, setSaveError] = useState('')
  const pendingResult = useRef<StudySessionInput | null>(null)
  const saving = useRef(false)
  const initialized = useRef(false)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [isAnswered, setIsAnswered] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const [quizCompleted, setQuizCompleted] = useState(false)
  const [showEssay, setShowEssay] = useState(false)
  const [essayText, setEssayText] = useState('')
  const [redacaoResultado, setRedacaoResultado] = useState<RedacaoResultado | null>(null)
  const [essaySaving, setEssaySaving] = useState(false)
  const [essayError, setEssayError] = useState('')
  const pendingEssay = useRef<{ id: string; result: RedacaoResultado } | null>(null)
  const [simuladoIndex, setSimuladoIndex] = useState(0) // Qual simulado (0-9)
  const timerRef = useRef<number | null>(null)

  // Controle de módulos SAT (liberação progressiva)
  const [currentModule, setCurrentModule] = useState(0) // Índice do módulo atual (0-3 para SAT)
  const [completedModules, setCompletedModules] = useState<Set<number>>(new Set())
  const [showBreak, setShowBreak] = useState(false) // Tela de intervalo entre módulos
  const [breakTimeLeft, setBreakTimeLeft] = useState(0) // Tempo restante do intervalo (10 min = 600s)
  const [sessionTime, setSessionTime] = useState(0) // Tempo total da sessão em segundos
  const breakTimerRef = useRef<number | null>(null)
  const sessionTimerRef = useRef<number | null>(null)

  // --- TRI / IRT ---------------------------------------------------------
  const isAdaptive = quizState?.mode === 'adaptive'
  const [adaptivePool, setAdaptivePool] = useState<QuizQuestion[]>([])
  const [askedIds, setAskedIds] = useState<Set<string>>(new Set())

  const resultQuestions = useMemo(() => [...previousQuestions, ...questions], [previousQuestions, questions])

  const getAreaKey = useCallback((q: Question): string => {
    const parts = q.id.split('-')
    if (parts.length >= 2) {
      const second = parts[1]
      if (['LC', 'CH', 'CN', 'MT', 'RW', 'MA'].includes(second)) return second
    }
    return q.topic
  }, [])

  const computeTheta = (items: QuizQuestion[]): number => {
    const responses: TriResponse[] = items.filter(q => q.userAnswer !== null).map(q => ({
      item: q.tri ?? getTriParameters(q),
      correct: q.userAnswer === q.answer,
    }))
    return estimateTheta(responses)
  }

  const pickNextAdaptiveQuestion = useCallback(
    (theta: number): QuizQuestion | null => {
      const remaining = adaptivePool.filter(q => !askedIds.has(q.id))
      if (remaining.length === 0) return null
      let best: QuizQuestion | null = null
      let bestScore = -Infinity
      for (const q of remaining) {
        const item = q.tri ?? getTriParameters(q)
        const score = itemInformation(theta, item)
        if (score > bestScore) {
          bestScore = score
          best = q
        }
      }
      return best
    },
    [adaptivePool, askedIds]
  )

  // Tempos oficiais do SAT Digital (em segundos)
  const SAT_MODULE_TIMES: Record<string, number> = {
    'RW1': 32 * 60, // 32 minutos - Leitura e Escrita Módulo 1
    'RW2': 32 * 60, // 32 minutos - Leitura e Escrita Módulo 2
    'MA1': 35 * 60, // 35 minutos - Matemática Módulo 1
    'MA2': 35 * 60, // 35 minutos - Matemática Módulo 2
  }
  const BREAK_TIME = 10 * 60 // 10 minutos de intervalo entre RW2 e MA1
  const BREAK_AFTER_MODULE = 1 // Intervalo após o módulo 1 (RW2 - índice 1)

  // Tempo por questão (opcional - se o usuário quiser responder dentro de um tempo limite por questão)
  const QUESTION_TIME_LIMIT = 0 // 0 = sem limite por questão, usa o tempo do módulo

  const getSatModule = (module: number, edition: number): QuizQuestion[] => {
    return getSatMockModule(edition, module)
      .map((question, orderIndex) => ({ ...question, bank: 'sat', orderIndex, userAnswer: null, flagged: false }))
  }

  useEffect(() => {
    if (!quizState) return
    let active = true
    const officialBanks = [...new Set([
      quizState.subject,
      ...(quizState.questionRefs ?? []).map(question => question.bank),
    ])].filter((bank): bank is 'enem' | 'sat' => bank === 'enem' || bank === 'sat')
    void Promise.all(officialBanks.map(loadQuestionBank)).then(
      () => { if (active) setBankStatus('ready') },
      () => { if (active) setBankStatus('error') },
    )
    return () => { active = false }
  }, [quizState, bankAttempt])

  // Carrega questões reais do banco
  useEffect(() => {
    if (!quizState) {
      navigate('/estudar')
      return
    }

    if (initialized.current || bankStatus !== 'ready') return
    initialized.current = true
    const { mode, subject, topics, count, difficulty, questionRefs, simuladoIndex: simIdx } = quizState
    const isSimulado = mode === 'enem' || mode === 'sat'
    const simuladoIdx = simIdx !== undefined ? simIdx : 0

    setSimuladoIndex(simuladoIdx)

    if (owner && examMode) {
      const draft = readExamDraft(owner, examMode, enemFormat)
      if (draft && draft.edition === simuladoIdx && (quizState.resumeExam || draft.entry === location.key)) {
        const restore = (items: QuizQuestion[]) => items.map(question => {
          const saved = draft.answers[question.id]
          const answer = saved?.answer
          return {
            ...question,
            userAnswer: typeof answer === 'number' && Number.isInteger(answer) && answer >= 0 &&
              answer < question.options.length ? answer : null,
            flagged: saved?.flagged === true,
          }
        })
        const current = examMode === 'sat'
          ? getSatModule(draft.module, simuladoIdx)
          : [...new Map(getEnemMock(simuladoIdx, enemFormat).map(question => [question.id, question])).values()]
            .slice(0, count)
            .map((question, orderIndex): QuizQuestion => ({
              ...question, bank: 'enem', orderIndex, userAnswer: null, flagged: false,
            }))
        if (current.length) {
          examSessionId.current = draft.sessionId
          setQuestions(restore(current))
          if (examMode === 'sat') {
            setPreviousQuestions(restore(SAT_MODULE_ORDER.slice(0, draft.module)
              .flatMap((_, index) => getSatModule(index, simuladoIdx))))
          }
          setCurrentQuestionIndex(Math.min(draft.index, current.length - 1))
          setCurrentModule(draft.module)
          setCompletedModules(new Set(draft.completedModules))
          setShowBreak(draft.onBreak)
          setBreakTimeLeft(draft.breakTime)
          setTimeLeft(draft.remaining)
          setSessionTime(draft.elapsed)
          setQuizCompleted(draft.finished)
          return
        }
      }
    }
    if (examMode) examSessionId.current = makeStudySessionId()

    let pool: Question[] = []

    if (isSimulado) {
      if (subject === 'enem') {
        pool = getEnemMock(simuladoIdx, enemFormat)
      } else if (subject === 'sat') {
        setQuestions(getSatModule(0, simuladoIdx))
        setTimeLeft(SAT_MODULE_TIMES.RW1)
        return
      }
    } else if (questionRefs?.length) {
      const banks = new Map<SubjectId, Map<string, Question>>()
      const reviewQuestions = questionRefs.flatMap(({ bank, questionId }) => {
        if (!banks.has(bank)) banks.set(bank, new Map(getQuestionsBySubject(bank).map(question => [question.id, question])))
        const question = banks.get(bank)?.get(questionId)
        return question ? [{ ...question, bank, userAnswer: null, flagged: false }] : []
      })
      setQuestions(reviewQuestions.map((question, orderIndex) => ({ ...question, orderIndex })))
      return
    } else if (topics.length > 0) {
      topics.forEach(topicKey => {
        const topicQuestions = getQuestionsByTopic(subject as any, topicKey)
        if (topicQuestions.length > 0) {
          pool.push(...topicQuestions)
        } else {
          const allSubjectQuestions = getQuestionsBySubject(subject as any)
          const matched = allSubjectQuestions.filter(q =>
            q.topic.toLowerCase() === topicKey.toLowerCase()
          )
          pool.push(...matched)
        }
      })
    } else {
      pool = getQuestionsBySubject(subject as any)
    }

    // Filtra por dificuldade (apenas para modo estudar)
    if (!isSimulado && difficulty !== 'mixed') {
      const diffMap: Record<string, number> = { easy: 1, medium: 2, hard: 3 }
      pool = pool.filter(q => q.difficulty === diffMap[difficulty])
    }

    // Para simulados, NÃO embaralhar
    // Para modo estudar, embaralhar
    if (!isSimulado) {
      pool = pool.sort(() => Math.random() - 0.5)
    }

    pool = [...new Map(pool.map(question => [question.id, question])).values()].slice(0, count)

    const ordered: QuizQuestion[] = pool.map((q, i) => ({
      ...q,
      bank: subject as SubjectId,
      orderIndex: i,
      userAnswer: null,
      flagged: false,
    }))

    if (isAdaptive) {
      // Modo adaptativo: enriquece com TRI e escolhe a primeira questão com
      // máxima informação em θ = 0 (nível médio).
      const enriched = ordered.map(q => ({
        ...q,
        tri: q.tri ?? getTriParameters(q),
      }))
      setAdaptivePool(enriched)
      setAskedIds(new Set())

      let first: QuizQuestion | null = null
      let bestScore = -Infinity
      for (const q of enriched) {
        const item = q.tri ?? getTriParameters(q)
        const score = itemInformation(0, item)
        if (score > bestScore) {
          bestScore = score
          first = q
        }
      }
      setQuestions(first ? [first] : ordered)
      if (first) setAskedIds(new Set([first.id]))
    } else {
      setAdaptivePool([])
      setAskedIds(new Set())
      setQuestions(ordered)
    }

    setCurrentQuestionIndex(0)
    setIsAnswered(false)
    setIsCorrect(false)

    setQuizCompleted(false)
    setShowEssay(false)
    setEssayText('')

    setTimeLeft(isSimulado && subject === 'enem' ? ENEM_FORMATS[enemFormat].minutes * 60 : 0)
  }, [quizState, navigate, bankStatus, owner, examMode, enemFormat, location.key])

  useLayoutEffect(() => {
    const sessionId = examSessionId.current
    if (!owner || !examMode || !questions.length || !sessionId) return
    if (quizCompleted && saveStatus === 'saved') {
      clearExamDraft(owner, examMode, sessionId, enemFormat)
      return
    }
    writeExamDraft(owner, examMode, {
      edition: simuladoIndex, entry: location.key, sessionId,
      index: currentQuestionIndex, module: currentModule, completedModules: [...completedModules],
      onBreak: showBreak, breakTime: breakTimeLeft, remaining: timeLeft, elapsed: sessionTime,
      finished: quizCompleted,
      answers: Object.fromEntries(resultQuestions.filter(q => q.userAnswer !== null || q.flagged)
        .map(q => [q.id, { answer: q.userAnswer, flagged: q.flagged }])),
    }, enemFormat)
  }, [owner, examMode, enemFormat, questions.length, quizCompleted, saveStatus, simuladoIndex, location.key,
    currentQuestionIndex, currentModule, completedModules, showBreak, breakTimeLeft, timeLeft,
    sessionTime, resultQuestions])

  // Timer do módulo/questão
  useEffect(() => {
    if (!timeLeft || timeLeft <= 0 || quizCompleted || showEssay) return

    timerRef.current = window.setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [timeLeft, quizCompleted, showEssay])

  const advanceSatModule = () => {
    if (currentModule === SAT_MODULE_ORDER.length - 1) {
      setQuizCompleted(true)
      return
    }

    setCompletedModules(prev => new Set(prev).add(currentModule))
    if (currentModule === BREAK_AFTER_MODULE) {
      setShowBreak(true)
      setBreakTimeLeft(BREAK_TIME)
      setTimeLeft(0)
      return
    }

    startNextModule()
  }

  useEffect(() => {
    if (isSimulado && subject === 'sat' && questions.length > 0 && timeLeft === 0 && !quizCompleted && !showBreak) {
      advanceSatModule()
    }
    if (isSimulado && subject === 'enem' && questions.length > 0 && timeLeft === 0) {
      setQuizCompleted(true)
    }
  }, [timeLeft, isSimulado, subject, quizCompleted, showBreak, questions.length])

  // Timer de sessão (tempo total gasto)
  useEffect(() => {
    if (!questions.length || quizCompleted || showBreak) return
    sessionTimerRef.current = window.setInterval(() => {
      setSessionTime(t => t + 1)
    }, 1000)
    return () => {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current)
    }
  }, [questions.length, quizCompleted, showBreak])

  // Timer de intervalo entre módulos (10 min)
  useEffect(() => {
    if (!showBreak || breakTimeLeft <= 0) return
    breakTimerRef.current = window.setInterval(() => {
      setBreakTimeLeft(t => Math.max(0, t - 1))
    }, 1000)
    return () => {
      if (breakTimerRef.current) clearInterval(breakTimerRef.current)
    }
  }, [showBreak, breakTimeLeft])

  // Sincroniza isAnswered/isCorrect com a questão atual
  useEffect(() => {
    if (questions.length === 0) return
    const q = questions[currentQuestionIndex]
    if (!q) return
    setSelectedAnswerLocal(q.userAnswer)
    setIsAnswered(q.userAnswer !== null)
    setIsCorrect(false)

  }, [currentQuestionIndex, questions])

  const [selectedAnswerLocal, setSelectedAnswerLocal] = useState<number | null>(null)

  const handleSelectAnswer = (answerIndex: number) => {
    // Marca a alternativa como selecionada, SEM confirmar e SEM feedback de acerto/erro.
    // O usuário pode mudar de ideia a qualquer momento; a validação ocorre apenas ao final do simulado.
    setQuestions(prev => {
      const newQuestions = [...prev]
      newQuestions[currentQuestionIndex] = {
        ...newQuestions[currentQuestionIndex],
        userAnswer: answerIndex,
      }
      return newQuestions
    })

    setSelectedAnswerLocal(answerIndex)
    setIsAnswered(true) // agora significa "fez uma seleção" (não "confirmou")
  }

  const handleNext = () => {
    // Modo adaptativo: escolhe a próxima questão com base no θ da sessão
    // (máxima informação no θ atual), conforme o modelo MST do SAT / estudo adaptativo.
    if (isAdaptive) {
      if (questions.length >= (quizState?.count ?? 0)) {
        setQuizCompleted(true)
        return
      }
      const theta = computeTheta(questions)
      const nextQ = pickNextAdaptiveQuestion(theta)
      if (!nextQ) {
        setQuizCompleted(true)
        return
      }
      setQuestions(prev => [
        ...prev,
        { ...nextQ, orderIndex: prev.length, userAnswer: null, flagged: false },
      ])
      setAskedIds(prev => new Set(prev).add(nextQ.id))
      setCurrentQuestionIndex(prev => prev + 1)
      setSelectedAnswerLocal(null)
      setIsAnswered(false)
      setIsCorrect(false)
      return
    }

    if (currentQuestionIndex === questions.length - 1) {
      // Última questão do módulo atual
      if (isSimulado && subject === 'sat') {
        advanceSatModule()
        return
      }
      setQuizCompleted(true)
      return
    }
    setCurrentQuestionIndex(prev => prev + 1)
    setSelectedAnswerLocal(null)
    setIsAnswered(false)
    setIsCorrect(false)

    // Para SAT: não resetar o timer - manter contagem regressiva do módulo
    // Para ENEM/estudo: não alterar timer (já está definido)
  }

  const startNextModule = () => {
    setShowBreak(false)
    setPreviousQuestions(prev => [...prev, ...questions])
    setCurrentModule(currentModule + 1)
    setQuestions(getSatModule(currentModule + 1, simuladoIndex))
    setCurrentQuestionIndex(0)
    setSelectedAnswerLocal(null)
    setIsAnswered(false)
    setIsCorrect(false)

    const nextModuleCode = SAT_MODULE_ORDER[currentModule + 1]
    setTimeLeft(SAT_MODULE_TIMES[nextModuleCode] || 60)
  }

  const handlePrevious = () => {
    setCurrentQuestionIndex(prev => prev - 1)
    setSelectedAnswerLocal(null)
    setIsAnswered(false)
    setIsCorrect(false)

    // Para SAT: não resetar o timer
  }

  const handleGoToQuestion = (index: number) => {
    setCurrentQuestionIndex(index)
    setSelectedAnswerLocal(null)
    setIsAnswered(false)
    setIsCorrect(false)

    // Para SAT: não resetar o timer
  }

  const handleToggleFlag = () => {
    setQuestions(prev => {
      const newQuestions = [...prev]
      newQuestions[currentQuestionIndex].flagged = !newQuestions[currentQuestionIndex].flagged
      return newQuestions
    })
  }

  const handleRestart = () => {
    setCurrentQuestionIndex(0)
    setCurrentModule(0)
    setCompletedModules(new Set())
    setShowBreak(false)
    setBreakTimeLeft(0)
    setSessionTime(0)
    setSelectedAnswerLocal(null)
    setIsAnswered(false)
    setIsCorrect(false)

    setQuizCompleted(false)
    setShowEssay(false)
    setEssayText('')
    pendingResult.current = null
    setSaveStatus('idle')
    setSaveError('')
    setPreviousQuestions([])
    if (isAdaptive) {
      const first = { ...questions[0], userAnswer: null, flagged: false }
      setQuestions([first])
      setAskedIds(new Set([first.id]))
    } else {
      setQuestions(prev => prev.map(q => ({ ...q, userAnswer: null, flagged: false })))
    }
    setTimeLeft(0)
  }

  const sessionResult = useMemo(() => {
    if (!quizCompleted) return null
    const type = isSimulado ? (subject === 'enem' ? 'enem' : 'sat') : 'study'
    const theta = computeTheta(resultQuestions)
    const sectionScores: Record<string, number> = {}
    for (const area of new Set(resultQuestions.filter(q => q.userAnswer !== null).map(getAreaKey))) {
      const areaTheta = computeTheta(resultQuestions.filter(q => getAreaKey(q) === area))
      if (type === 'enem' && ['LC', 'CH', 'CN', 'MT'].includes(area)) sectionScores[area] = Math.round(thetaToEnemScale(areaTheta))
      if (type === 'sat' && (area === 'RW' || area === 'MA')) sectionScores[area] = Math.round(thetaToSatScale(areaTheta, area))
    }
    const scaleScore = type === 'enem'
      ? Math.round(thetaToEnemScale(theta))
      : type === 'sat' && Object.keys(sectionScores).length
        ? Object.values(sectionScores).reduce((sum, score) => sum + score, 0)
        : null
    return { type, theta, scaleScore, sectionScores }
  }, [quizCompleted, resultQuestions, isSimulado, subject, getAreaKey])

  const persistResult = async () => {
    if (!sessionResult || saving.current || saveStatus === 'saved') return
    pendingResult.current ??= {
      id: examSessionId.current ?? makeStudySessionId(),
      type: sessionResult.type === 'enem' ? 'ENEM' : sessionResult.type === 'sat' ? 'SAT' : quizState?.questionRefs ? 'REVISÃO' : 'ESTUDO',
      ...(examMode === 'enem' && { enemFormat }),
      seconds: Math.min(sessionTime, 86_400),
      answers: resultQuestions.flatMap(q => q.userAnswer === null ? [] : [{
        questionId: q.id,
        bank: q.bank,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        options: q.options.length,
        selected: q.userAnswer,
        correct: q.userAnswer === q.answer,
      }]),
      scaleScore: sessionResult.scaleScore,
      sectionScores: sessionResult.sectionScores,
    }
    if (!pendingResult.current.answers.length) {
      setSaveStatus('saved')
      return
    }

    saving.current = true
    setSaveStatus('saving')
    try {
      await saveStudySession(pendingResult.current)
      setSaveStatus('saved')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Não foi possível salvar a sessão.')
      setSaveStatus('error')
    } finally {
      saving.current = false
    }
  }

  useEffect(() => {
    if (sessionResult && saveStatus === 'idle') void persistResult()
  }, [sessionResult, saveStatus])

  const handleFinish = () => {
    if (saveStatus === 'saved') navigate('/desempenho')
    else if (saveStatus === 'error') void persistResult()
  }

  const essayPrompt = (ENEM_MOCKS[simuladoIndex] ?? ENEM_MOCKS[0]).redacao
  const handleSubmitEssay = async () => {
    if (essaySaving || !essayText.trim()) return
    setEssaySaving(true)
    setEssayError('')
    try {
      pendingEssay.current ??= {
        id: makeStudySessionId(),
        result: corrigirRedacao(essayText, essayPrompt.tema, essayPrompt.textosBase.map(item => item.texto)),
      }
      const saved = await saveEssay(pendingEssay.current.id, pendingEssay.current.result)
      setRedacaoResultado(saved.result)
      setShowEssay(false)
      setQuizCompleted(true)
    } catch (error) {
      setEssayError(error instanceof Error ? error.message : 'Não foi possível salvar a redação.')
    } finally {
      setEssaySaving(false)
    }
  }

  if (!questions.length) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 py-20">
        <Card variant="elevated" className="text-center p-12">
          <h2 className="font-display text-display-md text-text mb-2">
            {bankStatus === 'loading' ? 'Carregando questões…' :
              bankStatus === 'error' ? 'Não foi possível carregar as questões.' : 'Nenhuma questão disponível'}
          </h2>
          {bankStatus === 'error' && (
            <Button className="mr-2" onClick={() => {
              setBankStatus('loading')
              setBankAttempt(attempt => attempt + 1)
            }}>Tentar novamente</Button>
          )}
          <Button variant="secondary" onClick={() => navigate(quizState?.questionRefs ? '/revisao' : '/estudar')}>Voltar</Button>
        </Card>
      </div>
    )
  }

  const currentQ = questions[currentQuestionIndex] ?? questions[0]
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100
  const isLastQuestion = currentQuestionIndex === questions.length - 1
    && (!isAdaptive || questions.length >= (quizState?.count ?? 0) || askedIds.size >= adaptivePool.length)
  const nextLabel = !isLastQuestion ? 'Próxima'
    : subject === 'sat' && currentModule < SAT_MODULE_ORDER.length - 1 ? 'Concluir módulo' : 'Concluir sessão'
  const difficultyLabel: Record<number, string> = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' }

  if (quizCompleted && !showEssay) {
    const answeredCount = resultQuestions.filter(q => q.userAnswer !== null).length
    const flaggedCount = resultQuestions.filter(q => q.flagged).length
    const acertos = resultQuestions.filter(
      q => q.userAnswer !== null && q.userAnswer === q.answer
    ).length
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Estatísticas do simulado */}
        <Card variant="elevated" className="text-center p-12">
          <div className="w-20 h-20 mx-auto mb-6 bg-accent-blue/10 rounded-full flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-accent-blue" />
          </div>
          <h1 className="font-display text-display-lg text-text mb-4">Sessão Concluída!</h1>
          <p className="text-ui-lg text-text-muted mb-8">
            Você acertou <strong>{acertos} de {resultQuestions.length}</strong> questões
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="p-4 bg-bg-soft rounded-radius-lg">
              <div className="font-display text-display-sm text-text">{acertos}/{resultQuestions.length}</div>
              <div className="text-ui-xs text-text-muted">Acertos</div>
            </div>
            <div className="p-4 bg-bg-soft rounded-radius-lg">
              <div className="font-display text-display-sm text-text">{answeredCount}</div>
              <div className="text-ui-xs text-text-muted">Respondidas</div>
            </div>
            <div className="p-4 bg-bg-soft rounded-radius-lg">
              <div className="font-display text-display-sm text-text">{flaggedCount}</div>
              <div className="text-ui-xs text-text-muted">Marcadas p/ revisão</div>
            </div>
            <div className="p-4 bg-bg-soft rounded-radius-lg">
              <div className="font-display text-display-sm text-text">{Math.round((acertos / resultQuestions.length) * 100)}%</div>
              <div className="text-ui-xs text-text-muted">Aproveitamento</div>
            </div>
          </div>
          <Progress value={(acertos / resultQuestions.length) * 100} max={100} size="lg" variant="primary" className="mb-8" />

          {/* Nota na escala oficial derivada do θ (TRI) */}
          {sessionResult && (sessionResult.type === 'enem' || sessionResult.type === 'sat') && (
            <div className="mb-8 p-6 bg-bg-soft rounded-radius-lg border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-ui-xs text-text-muted font-medium">
                  {sessionResult.type === 'enem' ? (enemFormat === 'full' ? 'TRI estimada' : 'TRI estimada do recorte') : 'Pontuação SAT estimada'}
                </span>
                <span className="font-display text-display-lg text-text">
                  {sessionResult.scaleScore}
                </span>
                {sessionResult.type === 'sat' && (
                  <span className="text-ui-xs text-text-muted"> {Object.entries(sessionResult.sectionScores)
                    .map(([s, v]) => `${s}: ${v}`)
                    .join('  •  ')}</span>
                )}
              </div>
              <p className="text-ui-sm text-text-muted">
                Proficiência estimada θ = {sessionResult.theta.toFixed(2)}{' '}
                {sessionResult.type === 'enem'
                  ? '(escala 0–1000)'
                  : '(escala 200–800 por seção; total 400–1600)'}
              </p>
            </div>
          )}
          {saveStatus === 'saving' && <p role="status" className="mb-4 text-text-muted">Salvando sessão…</p>}
          {saveStatus === 'error' && <p role="alert" className="mb-4 text-red-500">{saveError}</p>}
          {canWriteEssay && !redacaoResultado && (
            <div className="mb-8">
              <Badge variant="default" className="mb-3">Redação ENEM</Badge>
              <p className="text-text-muted mb-4">Que tal escrever sua redação agora? Você pode pular e ver o desempenho diretamente.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="primary" onClick={() => setShowEssay(true)} className="w-full sm:w-auto">
                  <Edit3 className="w-4 h-4 mr-2" /> Escrever Redação
                </Button>
                <Button variant="secondary" onClick={handleFinish} disabled={saveStatus === 'saving' || saveStatus === 'idle'} className="w-full sm:w-auto">
                  <ArrowRight className="w-4 h-4 mr-2" /> {saveStatus === 'error' ? 'Tentar salvar novamente' : 'Pular Redação'}
                </Button>
              </div>
            </div>
          )}
          {(!canWriteEssay || redacaoResultado) && (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {!isSimulado && (
                <Button variant="secondary" onClick={handleRestart} disabled={saveStatus !== 'saved'} className="w-full sm:w-auto">
                  <RotateCcw className="w-4 h-4 mr-2" /> Refazer
                </Button>
              )}
              <Button variant="primary" onClick={handleFinish} disabled={saveStatus === 'saving' || saveStatus === 'idle'} className="w-full sm:w-auto">
                <ArrowRight className="w-4 h-4 mr-2" /> {saveStatus === 'error' ? 'Tentar salvar novamente' : 'Ver Desempenho'}
              </Button>
            </div>
          )}
        </Card>

        {/* Revisão com gabarito completo (liberada apenas AO FINAL do simulado) */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-display-lg text-text mb-1">Gabarito e Revisão</h2>
              <p className="text-ui-sm text-text-muted">
                Todas as questões com a alternativa correta e a explicação.
              </p>
            </div>
            <span className="bg-green-100 text-green-700 text-ui-xs font-medium px-2 py-0.5 rounded-full">
              Gabarito liberado
            </span>
          </div>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            {resultQuestions.map((q, i) => {
              const userAnswerIndex = q.userAnswer
              const isCorrect = userAnswerIndex === q.answer
              return (
                <div
                  key={i}
                  className={cn(
                    'border border-border rounded-radius-lg p-4 bg-bg-soft/50',
                    isCorrect ? 'border-green-200/50' : 'border-red-200/50',
                  )}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-medium text-text-muted">Questão {i + 1}</span>
                    <span
                      className={cn(
                        'text-ui-xs font-medium px-2 py-0.5 rounded',
                        isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700',
                      )}
                    >
                      {isCorrect ? 'Correta' : 'Incorreta'}
                    </span>
                  </div>
                  <p className="text-ui-base text-text mb-3">{q.text}</p>
                  <div className="space-y-2 mb-3 text-ui-sm">
                    <div className="flex items-start gap-2">
                      <span className="text-text-muted">Sua resposta:</span>{' '}
                      {userAnswerIndex === null ? (
                        <span className="text-text-muted italic">Não respondida</span>
                      ) : (
                        <span className={isCorrect ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                          {q.options[userAnswerIndex]}
                        </span>
                      )}
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-text-muted">Gabarito:</span>{' '}
                      <span className="text-green-600 font-medium">{q.options[q.answer]}</span>
                    </div>
                  </div>
                  <div className="p-3 bg-bg-soft rounded-radius-lg border border-border/50">
                    <span className="text-ui-xs text-text-muted block mb-1">Explicação:</span>
                    <p className="text-ui-sm text-text">{q.explanation}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    )
  }

  if (showEssay) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Card variant="elevated" className="p-8 min-h-[600px]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <Badge variant="default" className="mb-2">Redação ENEM</Badge>
              <h1 className="font-display text-display-lg text-text mb-2">Tema da Redação</h1>
              <p className="text-ui-lg text-text-muted max-w-2xl">
                {essayPrompt.tema}
              </p>
            </div>
            <div className="text-right">
              <span className="font-display text-display-sm text-accent-blue">Dissertativo-argumentativo</span>
            </div>
          </div>
          <div className="border border-border rounded-radius-lg p-4 mb-6 bg-bg-soft/30">
            <p className="text-ui-sm text-text-muted mb-3">Textos base para leitura:</p>
            <div className="space-y-3 text-text-muted text-ui-sm">
              {essayPrompt.textosBase.map((item, index) => (
                <p key={index}><strong>{index + 1}.</strong> {item.texto}</p>
              ))}
            </div>
          </div>
          <textarea
            aria-label="Texto da redação"
            value={essayText}
            onChange={(e) => {
              pendingEssay.current = null
              setEssayText(e.target.value)
              setEssayError('')
            }}
            disabled={essaySaving}
            maxLength={20000}
            className="w-full min-h-[400px] p-4 bg-bg-soft border border-border rounded-radius-lg text-ui-base text-text resize-none focus:outline-none focus:ring-2 focus:ring-accent-blue"
            placeholder="Escreva sua redação aqui (mínimo 7 linhas, máximo 30 linhas)..."
          />
          {essayError && <p role="alert" className="mt-3 text-red-500">{essayError}</p>}
          <div className="mt-4 flex justify-between items-center">
            <span className="text-ui-xs text-text-muted">{essayText.trim().split(/\s+/).filter(Boolean).length} palavras</span>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowEssay(false)} disabled={essaySaving}>Voltar às questões</Button>
              <Button variant="primary" onClick={handleSubmitEssay} disabled={!essayText.trim()} loading={essaySaving}>
                <Send className="w-4 h-4 mr-2" /> Enviar Redação
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  // Tela de intervalo entre módulos (10 min)
  if (showBreak && isSimulado && subject === 'sat') {
    const currentModuleCode = SAT_MODULE_ORDER[currentModule]
    const nextModuleCode = SAT_MODULE_ORDER[currentModule + 1]
    const minutes = Math.floor(breakTimeLeft / 60)
    const seconds = breakTimeLeft % 60
    const moduleNames: Record<string, string> = {
      'RW1': 'Leitura e Escrita - Módulo 1',
      'RW2': 'Leitura e Escrita - Módulo 2',
      'MA1': 'Matemática - Módulo 1',
      'MA2': 'Matemática - Módulo 2',
    }
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 py-20">
        <Card variant="elevated" className="text-center p-12">
          <div className="w-16 h-16 mx-auto mb-6 bg-accent-blue/10 rounded-full flex items-center justify-center">
            <Clock className="w-8 h-8 text-accent-blue" />
          </div>
          <h1 className="font-display text-display-lg text-text mb-2">Intervalo do Simulado</h1>
          <p className="text-ui-lg text-text-muted mb-6">
            Você completou o <strong>{moduleNames[currentModuleCode]}</strong>. Faça uma pausa de 10 minutos antes de continuar.
          </p>
          <div className="flex items-center justify-center gap-4 mb-8">
            <div className="w-20 h-20 rounded-full border-4 border-accent-blue/20 flex items-center justify-center">
              <span className="font-mono text-display-lg text-text">
                {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
              </span>
            </div>
          </div>
          <p className="text-text-muted mb-8">
            Próximo módulo: <strong>{moduleNames[nextModuleCode]}</strong>
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {breakTimeLeft > 0 ? (
              <Button variant="secondary" disabled className="w-full sm:w-auto">
                <Clock className="w-4 h-4 mr-2" /> Aguardando intervalo...
              </Button>
            ) : (
              <Button variant="primary" onClick={startNextModule} className="w-full sm:w-auto">
                <ArrowRight className="w-4 h-4 mr-2" /> Iniciar {moduleNames[nextModuleCode]}
              </Button>
            )}
            <Button variant="ghost" onClick={() => { setShowBreak(false); setQuizCompleted(true) }} className="w-full sm:w-auto">
              Encerrar Simulado
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <Badge variant="primary" className="mb-2">
            {isSimulado ? 'Simulado' : 'Estudo'} {quizState?.mode?.toUpperCase() ?? ''}
            {isSimulado && simuladoIndex !== undefined && (
              <span className="ml-2 text-ui-xs text-text-muted">Simulado {simuladoIndex + 1}{examMode === 'enem' && ` · ${ENEM_FORMATS[enemFormat].label}`}</span>
            )}
          </Badge>
          <h1 className="font-display text-display-lg text-text mb-1">
            Questão {currentQuestionIndex + 1} de {questions.length}
          </h1>
          <p className="text-ui-sm text-text-muted">
            {currentQ.topic} • {difficultyLabel[currentQ.difficulty]}
          </p>
        </div>
        {isSimulado && timeLeft > 0 && (
          <div className="flex items-center gap-2 px-3 py-1 bg-bg-soft border border-border rounded-radius-lg">
            <Clock className="w-4 h-4 text-text-muted" />
            <span className="font-mono text-ui-sm text-text">{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>
          </div>
        )}
        {isSimulado && subject === 'sat' && sessionTime > 0 && (
          <div className="flex items-center gap-2 px-3 py-1 bg-bg-soft border border-border rounded-radius-lg ml-2">
            <Timer className="w-4 h-4 text-text-muted" />
            <span className="font-mono text-ui-sm text-text">
              {Math.floor(sessionTime / 60)}:{String(sessionTime % 60).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>

      {/* Progress */}
      <Progress value={progress} max={100} size="md" variant="primary" className="mb-6" />

      {/* Question Card */}
      <Card variant="elevated" className="quiz-card p-8 relative overflow-hidden min-h-[450px]">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start gap-6">
          {/* Question text */}
          <div className="flex-1">
            <h2 className="font-display text-display-md text-text mb-6 leading-relaxed">
              {currentQ.text}
            </h2>

            {currentQ.passage && (
              <div className="mb-6 p-4 bg-bg-soft border border-border rounded-radius-lg">
                <p className="text-ui-sm text-text-muted mb-2">Texto de apoio:</p>
                <div className="text-ui-sm text-text" dangerouslySetInnerHTML={{ __html: currentQ.passage }} />
              </div>
            )}

            <div className="space-y-3">
              {currentQ.options.map((alt, i) => {
                const isUserAnswer = i === selectedAnswerLocal
                const isCorrectAlternative = i === currentQ.answer

                let optionClasses =
                  'bg-bg-soft border border-border hover:border-accent-blue/30 hover:bg-bg-card'
                let optionIcon: React.ReactNode = (
                  <span className="text-ui-xs font-medium text-text-muted">
                    {String.fromCharCode(65 + i)}
                  </span>
                )

                if (quizCompleted) {
                  // Gabarito liberado apenas ao final do simulado
                  if (isCorrectAlternative) {
                    optionClasses = 'bg-green-50 border border-green-200 text-green-900'
                    optionIcon = <CheckCircle className="w-3 h-3 text-white" />
                  } else if (isUserAnswer) {
                    optionClasses = 'bg-red-50 border border-red-200 text-red-900'
                    optionIcon = <X className="w-3 h-3 text-white" />
                  } else {
                    optionClasses = 'bg-bg-soft border border-border text-text-muted'
                    optionIcon = <HelpCircle className="w-3 h-3 text-text-muted" />
                  }
                } else if (isUserAnswer) {
                  // Durante a prova: destaca apenas a alternativa selecionada,
                  // sem revelar se está certa ou errada (sem verde/vermelho).
                  optionClasses =
                    'bg-blue-50 border border-blue-200 text-blue-900 ring-1 ring-blue-300'
                  optionIcon = (
                    <span className="text-ui-xs font-medium text-blue-700 bg-blue-100 rounded-full">
                      {String.fromCharCode(65 + i)}
                    </span>
                  )
                }

                return (
                  <button
                    key={i}
                    onClick={() => handleSelectAnswer(i)}
                    className={cn(
                      'w-full flex items-start gap-3 p-4 text-left rounded-radius-lg transition-all duration-fast',
                      optionClasses,
                    )}
                  >
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors">
                      {optionIcon}
                    </div>
                    <span className="font-medium">{alt}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Sidebar controls */}
          <div className="lg:w-64 flex flex-col gap-4">
            <div className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg border border-border">
              <div>
                <div className="font-medium text-text">Questão atual</div>
                <div className="font-display text-display-sm text-accent-blue">
                  {currentQuestionIndex + 1} / {questions.length}
                </div>
              </div>
              <button
                onClick={handleToggleFlag}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  questions[currentQuestionIndex].flagged
                    ? 'text-accent-blue bg-accent-blue/10'
                    : 'text-text-muted hover:bg-bg-card'
                )}
              >
                {questions[currentQuestionIndex].flagged ? (
                  <Star className="w-5 h-5 fill-accent-blue" />
                ) : (
                  <Star className="w-5 h-5" />
                )}
              </button>
            </div>

            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                className="flex-1"
              >
                <ChevronLeft className="w-4 h-4 mr-2" /> Anterior
              </Button>
              <Button
                variant="ghost"
                onClick={handleNext}
                disabled={!isAnswered}
                className="flex-1"
              >
                {nextLabel} <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            {canWriteEssay && (
              <Button
                variant="outline"
                onClick={() => setShowEssay(true)}
                className="w-full mt-3"
              >
                <Edit3 className="w-4 h-4 mr-2" /> Ir para Redação
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Question navigation grid */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-display-sm text-text">Navegar pelas questões</h3>
          <span className="text-ui-xs text-text-muted">
            {questions.filter(q => q.userAnswer !== null).length}/{questions.length} respondidas
          </span>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
          {questions.map((q, i) => {
            const isFlagged = q.flagged
            const isAnswered = q.userAnswer !== null
            const isCurrent = i === currentQuestionIndex
            const wasCorrect = q.answer === q.userAnswer

            // Durante o simulado (gabarito bloqueado): questões respondidas aparecem
            // em azul, sem revelar se estão corretas ou incorretas. Ao final, com o
            // gabarito liberado, mostra verde (correto) / vermelho (incorreto).
            return (
              <button
                key={i}
                onClick={() => handleGoToQuestion(i)}
                className={cn(
                  'aspect-square rounded-radius-lg flex items-center justify-center text-ui-xs font-medium transition-all',
                  isCurrent
                    ? 'bg-accent-blue text-white ring-2 ring-accent-blue ring-offset-1'
                    : quizCompleted && isAnswered
                      ? wasCorrect
                        ? 'bg-green-50 border border-green-200 text-green-700'
                        : 'bg-red-50 border border-red-200 text-red-700'
                      : isAnswered
                        ? 'bg-blue-50 border border-blue-200 text-blue-700'
                        : isFlagged
                          ? 'bg-amber-50 border border-amber-200 text-amber-700'
                          : 'bg-bg-soft border border-border text-text-muted hover:bg-bg-card',
                )}
                title={`Questão ${i + 1}${isFlagged ? ' (marcada)' : ''}${isAnswered ? ' (respondida)' : ''}${
                  quizCompleted && isAnswered ? ` • ${wasCorrect ? 'correta' : 'incorreta'}` : ''
                }`}
              >
                {i + 1}
                {isFlagged && (
                  <Flag className="w-3 h-3 absolute top-1 right-1 fill-amber-500" />
                )}
              </button>
            )
          })}
        </div>
        <p className="text-ui-xs text-text-muted mt-2">
          {quizCompleted
            ? 'Verde = correto • Vermelho = incorreto • Azul = respondida • Amarelo = marcada para revisão'
            : 'Azul = respondida • Amarelo = marcada para revisão • Gabarito liberado ao final do simulado'}
        </p>
      </div>

      {/* Bottom navigation */}
      <div className="mt-6 flex justify-between items-center">
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            className="px-6 py-3"
          >
            <ChevronLeft className="w-4 h-4 mr-2" /> Anterior
          </Button>
          <Button
            variant="ghost"
            onClick={handleNext}
            disabled={!isAnswered}
            className="px-6 py-3"
          >
            {nextLabel} <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        <div className="text-right">
          {isSimulado && (
            <Badge variant="default">
              {questions.filter(q => q.userAnswer !== null).length}/{questions.length} respondidas
            </Badge>
          )}
        </div>
      </div>
    </div>
  )
}
