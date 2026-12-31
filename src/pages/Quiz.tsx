"use client";

import { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { makeStudySessionId, questionKey, type QuestionRef, type StudySessionInput } from '../lib/study-progress'
import { ENEM_ESSAY_PROMPTS } from '../lib/enem-essay-prompts'
import { ENEM_AREA_NAMES, ENEM_FORMATS, type EnemFormat, type EnemLanguage } from '../lib/enem-format'
import { clearExamDraft, readExamDraft, writeExamDraft } from '../lib/exam-draft'
import { parseSatNumber } from '../lib/sat-numeric'
import { scoreMockExam, isSatPretest, satRoute } from '../lib/exam-scoring'
import { getEnemMock, getSatMockModule, SAT_MODULE_ORDER } from '../lib/mock-exams'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { CheckCircle, Clock, X, ArrowRight, RotateCcw, ChevronDown, Star, Edit3, Send, ChevronLeft, ChevronRight, Flag, Timer } from 'lucide-react'
import { cn } from '../lib/utils'
import {
  Question,
  getQuestionsBySubject,
  getQuestionsByTopic,
  loadQuestionBank,
  SubjectId,
} from '../lib/questions'
import { corrigirRedacao, type RedacaoResultado } from '../lib/redacao-correcao'
import { buildLearningProfiles, selectAdaptiveQuestion } from '../lib/adaptive-learning'

const EXAM_SCORE_LABELS: Record<string, string> = { ...ENEM_AREA_NAMES, RW: 'Reading & Writing', MA: 'Math' }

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
  enemLanguage?: EnemLanguage
}

interface QuizQuestion extends Question {
  bank: SubjectId
  orderIndex: number
  userAnswer: number | null
  flagged: boolean
  passage?: string | null
  pretest?: boolean
  responseText?: string
  responseSeconds?: number
}

function toCandidate(question: QuizQuestion) {
  return { ...question, questionId: question.id }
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
  const questionHeading = useRef<HTMLHeadingElement>(null)
  const enemDeadline = useRef<number | null>(null)
  const legacySatDraft = useRef(false)
  const enemLanguage = useRef<EnemLanguage | undefined>(undefined)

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
  const [essayFromFinish, setEssayFromFinish] = useState(false)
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
  const [adaptivePool, setAdaptivePool] = useState<ReturnType<typeof toCandidate>[]>([])
  const [askedIds, setAskedIds] = useState<Set<string>>(new Set())

  const resultQuestions = useMemo(() => [...previousQuestions, ...questions], [previousQuestions, questions])

  const profile = useRef(buildLearningProfiles([]))
  const activeTime = useRef({ elapsed: 0, started: 0 })
  const activeQuestionId = questions[currentQuestionIndex]?.id
  useEffect(() => {
    if (!activeQuestionId || isSimulado || quizCompleted) return
    const clock = { elapsed: 0, started: 0 }
    const sync = () => {
      const now = performance.now()
      if (clock.started) clock.elapsed += now - clock.started
      clock.started = document.hidden ? 0 : now
    }
    activeTime.current = clock
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [activeQuestionId, isSimulado, quizCompleted])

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

  const getSatModule = (module: number, edition: number, previous: QuizQuestion[] = []): QuizQuestion[] => {
    const route = legacySatDraft.current ? 'legacy' : module % 2 ? satRoute(previous) : 'base'
    return getSatMockModule(edition, module, route)
      .map((question, orderIndex) => ({
        ...question, bank: 'sat', orderIndex, userAnswer: null, flagged: false,
        pretest: !legacySatDraft.current && isSatPretest(orderIndex),
      }))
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
            responseText: typeof saved?.responseText === 'string' ? saved.responseText.slice(0, 24) : undefined,
          }
        })
        legacySatDraft.current = examMode === 'sat' && draft.satAdaptive !== true
        enemLanguage.current = draft.enemLanguage === 'ingles' || draft.enemLanguage === 'espanhol' ? draft.enemLanguage : undefined
        const previous: QuizQuestion[] = []
        let firstModule: QuizQuestion[] = []
        if (examMode === 'sat') {
          for (let index = 0; index < draft.module; index++) {
            firstModule = restore(getSatModule(index, simuladoIdx, firstModule))
            previous.push(...firstModule)
          }
        }
        const current = examMode === 'sat'
          ? getSatModule(draft.module, simuladoIdx, firstModule)
          : [...new Map(getEnemMock(simuladoIdx, enemFormat, enemLanguage.current).map(question => [question.id, question])).values()]
            .slice(0, count)
            .map((question, orderIndex): QuizQuestion => ({
              ...question, bank: 'enem', orderIndex, userAnswer: null, flagged: false,
            }))
        if (current.length) {
          examSessionId.current = draft.sessionId
          setQuestions(restore(current))
          if (examMode === 'sat') setPreviousQuestions(previous)
          setCurrentQuestionIndex(Math.min(draft.index, current.length - 1))
          setCurrentModule(draft.module)
          setCompletedModules(new Set(draft.completedModules))
          setShowBreak(draft.onBreak)
          setBreakTimeLeft(draft.breakTime)
          if (examMode === 'enem') {
            enemDeadline.current = Number.isSafeInteger(draft.deadline) && draft.deadline
              ? draft.deadline : Date.now() + draft.remaining * 1000
            setTimeLeft(Math.max(0, Math.ceil((enemDeadline.current - Date.now()) / 1000)))
            setEssayText(typeof draft.essayText === 'string' ? draft.essayText.slice(0, 20000) : '')
          } else {
            setTimeLeft(draft.remaining)
          }
          setSessionTime(draft.elapsed)
          setQuizCompleted(draft.finished)
          return
        }
      }
    }
    legacySatDraft.current = false
    enemLanguage.current = quizState.enemLanguage === 'espanhol' ? 'espanhol' : 'ingles'
    if (examMode) examSessionId.current = makeStudySessionId()

    let pool: Question[] = []

    if (isSimulado) {
      if (subject === 'enem') {
        pool = getEnemMock(simuladoIdx, enemFormat, enemLanguage.current)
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

    pool = [...new Map(pool.map(question => [question.id, question])).values()]
    if (!isAdaptive) pool = pool.slice(0, count)

    const ordered: QuizQuestion[] = pool.map((q, i) => ({
      ...q,
      bank: subject as SubjectId,
      orderIndex: i,
      userAnswer: null,
      flagged: false,
    }))

    if (isAdaptive) {
      const events = user?.studyOverview?.learningEvents
        ?? user?.studySessions?.filter(session => session.type === 'ESTUDO' || session.type === 'REVISÃO')
          .slice(0, 200).flatMap(({ answers, date, id }) =>
            answers.map((answer, order) => ({ answer, date, sessionId: id, order })))
        ?? []
      profile.current = buildLearningProfiles(events)
      const candidates = ordered.map(toCandidate)
      setAdaptivePool(candidates)
      const first = selectAdaptiveQuestion(candidates, new Set(), [], profile.current)
      setQuestions(first ? [first] : [])
      setAskedIds(new Set(first ? [questionKey(first)] : []))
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

    if (examMode === 'enem') {
      const seconds = ENEM_FORMATS[enemFormat].minutes * 60
      enemDeadline.current = Date.now() + seconds * 1000
      setTimeLeft(seconds)
    } else {
      setTimeLeft(0)
    }
  }, [quizState, navigate, bankStatus, owner, examMode, enemFormat, location.key])

  useLayoutEffect(() => {
    const sessionId = examSessionId.current
    if (!owner || !examMode || !questions.length || !sessionId) return
    if (quizCompleted && saveStatus === 'saved' && (!canWriteEssay || !essayText.trim() || redacaoResultado)) {
      clearExamDraft(owner, examMode, sessionId, enemFormat)
      return
    }
    writeExamDraft(owner, examMode, {
      edition: simuladoIndex, entry: location.key, sessionId,
      index: currentQuestionIndex, module: currentModule, completedModules: [...completedModules],
      onBreak: showBreak, breakTime: breakTimeLeft, remaining: timeLeft, elapsed: sessionTime,
      finished: quizCompleted,
      ...(examMode === 'sat' && { satAdaptive: !legacySatDraft.current }),
      ...(examMode === 'enem' && { deadline: enemDeadline.current ?? undefined, enemLanguage: enemLanguage.current }),
      ...(canWriteEssay && essayText && { essayText }),
      answers: Object.fromEntries(resultQuestions.filter(q => q.userAnswer !== null || q.flagged || q.responseText)
        .map(q => [q.id, { answer: q.userAnswer, flagged: q.flagged, responseText: q.responseText }])),
    }, enemFormat)
  }, [owner, examMode, enemFormat, questions.length, quizCompleted, saveStatus, simuladoIndex, location.key,
    currentQuestionIndex, currentModule, completedModules, showBreak, breakTimeLeft, timeLeft,
    sessionTime, resultQuestions, canWriteEssay, essayText, redacaoResultado])

  // Timer do módulo/questão
  useEffect(() => {
    if (examMode === 'enem' || timeLeft <= 0 || quizCompleted || showEssay) return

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
  }, [timeLeft, quizCompleted, showEssay, examMode])

  useEffect(() => {
    if (examMode !== 'enem' || !questions.length || quizCompleted) return
    const syncClock = () => {
      if (enemDeadline.current !== null) {
        setTimeLeft(Math.max(0, Math.ceil((enemDeadline.current - Date.now()) / 1000)))
      }
    }
    syncClock()
    const interval = window.setInterval(syncClock, 250)
    document.addEventListener('visibilitychange', syncClock)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', syncClock)
    }
  }, [examMode, questions.length, quizCompleted])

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
    if (examMode === 'enem' && questions.length > 0 && timeLeft === 0 && !quizCompleted) {
      setQuizCompleted(true)
    }
  }, [timeLeft, isSimulado, subject, examMode, quizCompleted, showBreak, questions.length])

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

  const handleSelectAnswer = (answerIndex: number | null, responseText?: string) => {
    // Marca a alternativa como selecionada, SEM confirmar e SEM feedback de acerto/erro.
    // O usuário pode mudar de ideia a qualquer momento; a validação ocorre apenas ao final do simulado.
    const { elapsed, started } = activeTime.current
    const seconds = Math.round((elapsed + (started ? performance.now() - started : 0)) / 1000)
    const measured = !isSimulado && answerIndex !== null && seconds >= 2 && seconds <= 900 ? seconds : undefined
    setQuestions(prev => {
      const newQuestions = [...prev]
      newQuestions[currentQuestionIndex] = {
        ...newQuestions[currentQuestionIndex],
        userAnswer: answerIndex,
        responseText,
        responseSeconds: newQuestions[currentQuestionIndex].responseSeconds ?? measured,
      }
      return newQuestions
    })

    setSelectedAnswerLocal(answerIndex)
    setIsAnswered(answerIndex !== null)
  }

  const handleNext = () => {
    if (isAdaptive) {
      if (currentQuestionIndex + 1 < questions.length) {
        handleGoToQuestion(currentQuestionIndex + 1)
        return
      }
      if (questions.length >= (quizState?.count ?? 0)) {
        setQuizCompleted(true)
        return
      }
      const answers = questions.flatMap(question => question.userAnswer === null ? [] : [{
        question: toCandidate(question), correct: question.userAnswer === question.answer,
      }])
      const nextQ = selectAdaptiveQuestion(adaptivePool, askedIds, answers, profile.current)
      if (!nextQ) {
        setQuizCompleted(true)
        return
      }
      setQuestions(prev => [
        ...prev,
        { ...nextQ, orderIndex: prev.length, userAnswer: null, flagged: false },
      ])
      setAskedIds(prev => new Set(prev).add(questionKey(nextQ)))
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
      if (canWriteEssay && !redacaoResultado) {
        setEssayFromFinish(true)
        setShowEssay(true)
      } else {
        setQuizCompleted(true)
      }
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
    setQuestions(getSatModule(currentModule + 1, simuladoIndex, questions))
    setCurrentQuestionIndex(0)
    setSelectedAnswerLocal(null)
    setIsAnswered(false)
    setIsCorrect(false)

    const nextModuleCode = SAT_MODULE_ORDER[currentModule + 1]
    setTimeLeft(SAT_MODULE_TIMES[nextModuleCode] || 60)
  }

  const handlePrevious = () => handleGoToQuestion(currentQuestionIndex - 1)

  const handleGoToQuestion = (index: number) => {
    setCurrentQuestionIndex(index)
    const answer = questions[index]?.userAnswer ?? null
    setSelectedAnswerLocal(answer)
    setIsAnswered(answer !== null)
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
      const first = { ...questions[0], userAnswer: null, flagged: false, responseSeconds: undefined }
      setQuestions([first])
      setAskedIds(new Set([questionKey(toCandidate(first))]))
    } else {
      setQuestions(prev => prev.map(q => ({ ...q, userAnswer: null, flagged: false, responseSeconds: undefined })))
    }
    setTimeLeft(0)
  }

  const sessionResult = useMemo(() => {
    if (!quizCompleted) return null
    const type = isSimulado ? (subject === 'enem' ? 'enem' : 'sat') : 'study'
    const result = type === 'study' ? { scaleScore: null, sectionScores: {} } : scoreMockExam(type, resultQuestions)
    return { type, ...result }
  }, [quizCompleted, resultQuestions, isSimulado, subject])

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
        ...(q.numericAnswer !== undefined && { responseText: q.responseText }),
        ...(q.responseSeconds !== undefined && { responseSeconds: q.responseSeconds }),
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

  const essayPrompt = ENEM_ESSAY_PROMPTS[simuladoIndex] ?? ENEM_ESSAY_PROMPTS[0]
  useEffect(() => {
    questionHeading.current?.focus()
  }, [currentQuestionIndex, currentModule])

  const handleSubmitEssay = async () => {
    if (essaySaving || !essayText.trim()) return
    setEssaySaving(true)
    setEssayError('')
    try {
      pendingEssay.current ??= {
        id: examSessionId.current ?? makeStudySessionId(),
        result: corrigirRedacao(essayText, essayPrompt.tema, [...essayPrompt.textosBase]),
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

  useEffect(() => {
    if (!canWriteEssay || !quizCompleted || timeLeft !== 0 || !essayText.trim() || redacaoResultado || pendingEssay.current) return
    setShowEssay(true)
    void handleSubmitEssay()
  }, [canWriteEssay, quizCompleted, timeLeft, essayText, redacaoResultado])

  useEffect(() => {
    if (quizCompleted && timeLeft === 0 && !essayText.trim()) setShowEssay(false)
  }, [quizCompleted, timeLeft, essayText])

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
  const answeredCount = questions.filter(question => question.userAnswer !== null).length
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

          {sessionResult && sessionResult.type !== 'study' && (
            <section aria-label="Estimativa de pontuação" className="mb-6 space-y-3 rounded-radius-lg border border-border bg-bg-soft p-4 text-left sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-text">
                  {sessionResult.type === 'enem' ? 'TRI estimada por área' : 'Pontuação SAT estimada'}
                </h2>
                {sessionResult.scaleScore !== null && (
                  <p className="font-display text-2xl font-bold text-accent-blue">{sessionResult.scaleScore} <span className="text-sm font-medium text-text-muted">de 1600</span></p>
                )}
              </div>
              <dl className="grid gap-2 sm:grid-cols-2">
                {Object.entries(sessionResult.sectionScores).map(([section, score]) => (
                  <div key={section} className="flex justify-between gap-2 rounded-radius-md border border-border bg-bg-card px-3 py-2">
                    <dt className="text-sm text-text-muted">{EXAM_SCORE_LABELS[section] ?? section}</dt>
                    <dd className="font-semibold tabular-nums">{score}</dd>
                  </div>
                ))}
              </dl>
              {Object.keys(sessionResult.sectionScores).length === 0 && <p className="text-sm text-text-muted">Sem dados suficientes para estimar uma área ou seção.</p>}
              <p className="text-sm text-text-muted">
                {sessionResult.type === 'enem' ? 'Estimativa 3PL por área com parâmetros aproximados pela NEON. A redação é avaliada separadamente.'
                  : legacySatDraft.current ? 'Este simulado foi iniciado no formato anterior. A estimativa usa parâmetros aproximados pela NEON.'
                    : 'Estimativa por seção de 200 a 800. Dois itens de treino por módulo ficam fora da pontuação.'}
              </p>
            </section>
          )}
          {saveStatus === 'saving' && <p role="status" className="mb-4 text-text-muted">Salvando sessão…</p>}
          {saveStatus === 'error' && <p role="alert" className="mb-4 text-red-500">{saveError}</p>}
          {redacaoResultado && (
            <p className="mb-4 text-sm text-text-muted">Nota estimada da redação: <strong className="text-text">{redacaoResultado.total}/1000</strong>. O feedback por competência está em Desempenho.</p>
          )}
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
                  <p className="text-ui-base text-text mb-3"><QuestionContent text={q.text} /></p>
                  <div className="space-y-2 mb-3 text-ui-sm">
                    <div className="flex items-start gap-2">
                      <span className="text-text-muted">Sua resposta:</span>{' '}
                      {userAnswerIndex === null ? (
                        <span className="text-text-muted italic">Não respondida</span>
                      ) : (
                        <span className={isCorrect ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                          {q.responseText ?? q.options[userAnswerIndex]}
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
      <div className="mx-auto max-w-5xl">
        <Card padding="none" className="space-y-4 p-4 sm:p-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="outline">Proposta de treino · ENEM</Badge>
              <span className="rounded-radius-md bg-[var(--accent-blue-light)] px-3 py-2 font-mono text-sm text-accent-blue">
                {timeLeft ? `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}` : 'Tempo encerrado'}
              </span>
            </div>
            <h1 className="font-display text-display-sm">Tema da <span className="text-gradient">redação</span></h1>
            <p className="max-w-2xl text-lg font-semibold text-text">{essayPrompt.tema}</p>
            <p className="max-w-2xl text-sm leading-relaxed text-text-muted">
              Escreva um texto dissertativo-argumentativo que defenda um ponto de vista e proponha uma intervenção que respeite os direitos humanos.
            </p>
          </div>
          <div className="border border-border rounded-radius-lg p-4 mb-6 bg-bg-soft/30">
            <p className="text-ui-sm text-text-muted mb-3">Textos motivadores autorais</p>
            <div className="space-y-3 text-text-muted text-ui-sm">
              {essayPrompt.textosBase.map((text, index) => (
                <p key={index}><strong>{index + 1}.</strong> {text}</p>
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
            disabled={essaySaving || timeLeft === 0}
            maxLength={20000}
            className="w-full min-h-[400px] p-4 bg-bg-soft border border-border rounded-radius-lg text-ui-base text-text resize-none focus:outline-none focus:ring-2 focus:ring-accent-blue"
            placeholder="Escreva sua redação aqui…"
          />
          {essayError && <p role="alert" className="mt-3 text-red-500">{essayError}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-ui-xs text-text-muted">Na folha oficial, escreva de 8 a 30 linhas. A correção aqui é uma estimativa.</span>
            <div className="flex flex-wrap gap-2">
              {timeLeft > 0 && <Button variant="secondary" onClick={() => setShowEssay(false)} disabled={essaySaving}>Voltar às questões</Button>}
              {essayFromFinish && timeLeft > 0 && !essayText.trim() && (
                <Button variant="secondary" disabled={essaySaving} onClick={() => { setShowEssay(false); setQuizCompleted(true) }}>Finalizar sem redação</Button>
              )}
              <Button variant="primary" onClick={handleSubmitEssay} disabled={!essayText.trim()} loading={essaySaving} className="!text-white">
                <Send className="w-4 h-4 mr-2" /> {timeLeft === 0 ? 'Tentar entregar redação' : 'Entregar prova'}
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
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            {examMode === 'enem' ? `ENEM · ${ENEM_FORMATS[enemFormat].label}` :
              examMode === 'sat' ? 'SAT Digital' : quizState?.questionRefs ? 'Revisão' : 'Sessão de estudo'}
          </Badge>
          {isSimulado && <span className="text-xs text-text-muted">Simulado {simuladoIndex + 1}</span>}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-5xl">
              Questão <span className="text-gradient">{currentQuestionIndex + 1} de {isAdaptive ? Math.min(quizState?.count ?? 0, adaptivePool.length) : questions.length}</span>
            </h1>
            <p className="break-words text-sm text-text-muted">{currentQ.topic} · {difficultyLabel[currentQ.difficulty]}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isSimulado && timeLeft > 0 && (
              <span className="inline-flex items-center gap-2 rounded-radius-md border border-accent-blue/25 bg-[var(--accent-blue-light)] px-3 py-2 text-accent-blue">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Tempo restante </span>
                <span className="font-mono text-sm tabular-nums">{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>
              </span>
            )}
            {examMode === 'sat' && sessionTime > 0 && (
              <span className="inline-flex items-center gap-2 rounded-radius-md border border-border bg-bg-soft px-3 py-2">
                <Timer className="h-4 w-4 text-text-muted" aria-hidden="true" />
                <span className="sr-only">Tempo total </span>
                <span className="font-mono text-sm tabular-nums">{Math.floor(sessionTime / 60)}:{String(sessionTime % 60).padStart(2, '0')}</span>
              </span>
            )}
          </div>
        </div>
        {!isAdaptive && <Progress value={answeredCount} max={questions.length} animate={false} size="sm" aria-label="Questões respondidas" />}
      </header>

      <Card variant="default" padding="none" className="quiz-card overflow-hidden border-accent-blue/25">
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border bg-gradient-to-r from-accent-blue/10 to-bg-card px-3 py-2 sm:px-5">
          <Button type="button" variant={currentQ.flagged ? 'outline' : 'ghost'} size="sm"
            aria-pressed={currentQ.flagged} onClick={handleToggleFlag} className="min-h-11"
            leftIcon={<Star className={cn('h-4 w-4', currentQ.flagged && 'fill-accent-blue')} aria-hidden="true" />}>
            {currentQ.flagged ? 'Marcada' : 'Marcar para revisar'}
          </Button>
        </div>
        <div className="space-y-4 p-4 sm:p-6">
          {currentQ.passage && (
            <div className="space-y-1 rounded-radius-md border border-border bg-bg-soft p-4 text-sm leading-relaxed">
              <p className="font-semibold text-text">Texto de apoio</p>
              <p className="whitespace-pre-line break-words">{currentQ.passage}</p>
            </div>
          )}
          <h2 ref={questionHeading} tabIndex={-1} className="scroll-mt-20 whitespace-pre-line break-words font-display text-lg font-semibold leading-relaxed text-text outline-none sm:text-xl">
            <QuestionContent text={currentQ.text} />
          </h2>
          {currentQ.numericAnswer !== undefined ? (
            <div className="grid max-w-xs gap-2">
              <label htmlFor="sat-numeric-answer" className="text-sm font-semibold">Resposta numérica</label>
              <input id="sat-numeric-answer" type="text" autoComplete="off" maxLength={24} aria-describedby="sat-answer-format"
                className="min-h-12 rounded-radius-md border border-border-strong px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue"
                value={currentQ.responseText ?? ''}
                onChange={event => {
                  const input = event.target.value
                  const value = parseSatNumber(input)
                  handleSelectAnswer(value === null ? null : Math.abs(value - currentQ.numericAnswer!) < 1e-9 ? 1 : 0, input)
                }} />
              <p id="sat-answer-format" className="text-xs text-text-muted">Use inteiro, decimal com ponto ou fração, como 3/4.</p>
            </div>
          ) : (
            <div role="group" aria-label="Alternativas" className="space-y-2">
              {currentQ.options.map((alternative, index) => {
                const selected = index === selectedAnswerLocal
                return (
                  <button key={index} type="button" aria-pressed={selected} onClick={() => handleSelectAnswer(index)}
                    className={cn('w-full flex min-h-12 items-start gap-3 rounded-radius-md border px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue sm:text-base',
                      selected ? 'border-accent-blue bg-[var(--accent-blue-light)] text-accent-blue' : 'border-border bg-bg-card hover:border-accent-blue/40 hover:bg-bg-soft')}>
                    <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-radius-md text-xs font-semibold',
                      selected ? 'bg-accent-blue !text-white' : 'bg-bg-soft text-text-muted')}>
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="min-w-0 self-center whitespace-pre-line break-words"><QuestionContent text={alternative} /></span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-bg-soft px-3 py-3 sm:px-5">
          <Button type="button" variant="secondary" size="sm" onClick={handlePrevious} className="min-h-11"
            disabled={currentQuestionIndex === 0} leftIcon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}>Anterior</Button>
          {canWriteEssay && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowEssay(true)} className="order-last min-h-11 w-full sm:order-none sm:w-auto"
              leftIcon={<Edit3 className="h-4 w-4" aria-hidden="true" />}>Ir para Redação</Button>
          )}
          <Button type="button" size="sm" disabled={!isAnswered} onClick={handleNext} className="ml-auto min-h-11 !text-white"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>{nextLabel}</Button>
        </div>
      </Card>

      <details className="group rounded-radius-lg border border-border bg-bg-card">
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
          <span className="flex-1 font-semibold">Navegar pelas questões</span>
          <span className="text-xs text-text-muted">{answeredCount}/{questions.length} respondidas</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-accent-blue group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-3 border-t border-border p-4">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
            {questions.map((question, index) => {
              const current = index === currentQuestionIndex
              const answered = question.userAnswer !== null
              const label = `Questão ${index + 1}${answered ? ', respondida' : ''}${question.flagged ? ', marcada para revisar' : ''}`
              return (
                <button key={question.id} type="button" aria-current={current ? 'step' : undefined} aria-label={label}
                  onClick={() => handleGoToQuestion(index)}
                  className={cn('relative grid min-h-11 place-items-center rounded-radius-md border text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue',
                    current ? 'border-accent-blue bg-accent-blue !text-white' :
                      answered ? 'border-accent-blue/25 bg-[var(--accent-blue-light)] text-accent-blue' : 'border-border bg-bg-soft text-text-muted')}>
                  {index + 1}
                  {question.flagged && <Flag className="absolute right-1 top-1 h-3 w-3 fill-amber-400 text-amber-700" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-text-muted">Azul indica resposta registrada. A bandeira indica uma questão marcada para revisar.</p>
        </div>
      </details>
    </div>
  )
}

function QuestionContent({ text }: { text: string }) {
  const segments = text.split(/!\[([^\]]*)\]\((https:\/\/enem\.dev\/[^\s)]+)\)/g)
  if (segments.length === 1) return <>{text}</>
  return <>{segments.map((segment, index) => {
    if (index % 3 === 0) return segment
    if (index % 3 === 2) return null
    return <QuestionImage key={index + ':' + segments[index + 1]} url={segments[index + 1]} alt={segment} />
  })}</>
}

function QuestionImage({ url, alt }: { url: string; alt: string }) {
  const [unavailable, setUnavailable] = useState(false)
  if (unavailable) return <span className="my-2 block text-sm text-text-muted">Imagem da questão indisponível.</span>
  return <img src={url} alt={alt || 'Imagem de apoio da questão'} referrerPolicy="no-referrer"
    className="my-3 block max-h-96 max-w-full rounded-radius-md object-contain"
    onError={() => setUnavailable(true)} />
}
