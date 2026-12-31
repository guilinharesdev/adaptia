import { buildLearningProfiles, learningTopicKey, proficiency, type LearningProfile } from './adaptive-learning'
import type { LastSimulado, User } from '../hooks/useAuth'
import { SUBJECTS, MOCK_USER } from './utils'
import type { RedacaoResultado } from './redacao-correcao'
import { questionKey, type StudyAnswer, type StudyOverview, type StudySession, type StudySessionSummary } from './study-progress'
import { deriveItemParameters, estimateTheta, type TriResponse } from './tri'

// Subject icons map
export const SUBJECT_ICONS: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Calculator: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  Atom: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M7 12a5 5 0 1010 0 5 5 0 00-10 0z" />
      <ellipse cx="12" cy="12" rx="5" ry="2" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  FlaskConical: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 17V8m0 0l3-3m-3 3l3 3M6 17h12v-2.5a2.5 2.5 0 00-5 0v2.5h5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 19v-4" />
    </svg>
  ),
  Dna: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a6 6 0 00-6 6v12a6 6 0 0012 0V8a6 6 0 00-6-6z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 8c0-2.21 1.79-4 4-4s4 1.79 4 4" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16c0 2.21 1.79 4 4 4s4-1.79 4-4" />
    </svg>
  ),
  BookOpen: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4M12 6v6l4-4m-4 4V2m0 0l4 4m-4-4H8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 20V4a2 2 0 00-2-2H7a2 2 0 00-2 2v16" />
    </svg>
  ),
  Globe: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a10 10 0 010 20M12 2a10 10 0 000 20" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2 12a10 10 0 0120 0M2 12a10 10 0 0020 0" />
    </svg>
  ),
  Target: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  Trophy: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
    </svg>
  ),
  Users: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7M8 12l3-3 3 3m-3-3v12" />
    </svg>
  ),
  Brain: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a10 10 0 0110 10c0 2.76-1.12 5.26-3 7.11-1.88 1.85-4.18 2.78-7 2.78-2.82 0-5.12-.93-7-2.78C3.12 17.26 2 14.76 2 12a10 10 0 0110-10z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 10.5c0-1.1.9-2 2-2s2 .9 2 2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 13.5c0 1.1-.9 2-2 2s-2-.9-2-2" />
    </svg>
  ),
  RotateCcw: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v5h5" />
    </svg>
  ),
  BarChart3: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v18h16.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 18.75H3.75a2.25 2.25 0 010-4.5h7.5a2.25 2.25 0 000-4.5H3.75a2.25 2.25 0 010-4.5h15.75" />
    </svg>
  ),
  Zap: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  Award: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="8" r="7" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.21 13.89l7.58-7.58M21 21l-9-9" />
    </svg>
  ),
  Flame: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c0 1.66-4 3-4 3s4-1.34 4-3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 14c0 1.66-4 3-4 3s4-1.34 4-3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21c0 1.66-4 3-4 3s4-1.34 4-3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 5c0 1.66-4 3-4 3s4-1.34 4-3" />
    </svg>
  ),
  Clock: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
    </svg>
  ),
  CheckCircle: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  Star: ({ className }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  Crown: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l2 4 4-4m-6 0v16m0 0l-4-4 4-4m4 4l-4 4 4 4" />
    </svg>
  ),
  Diamond: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l8 10-8 10-8-10 8-10z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12l8-10 8 10-8 10-8-10z" />
    </svg>
  ),
  Medal: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v8M8 12h8" />
    </svg>
  ),
  Sparkles: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  Calendar: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),
  FileText: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75h-9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 15.75h-9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9" />
    </svg>
  ),
  Timer: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
    </svg>
  ),
  TrendingUp: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
    </svg>
  ),
  Download: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  ),
  Eye: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  Settings: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  Palette: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="13.5" cy="6.5" r="2.5" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="18.5" cy="11.5" r="2.5" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="8.5" cy="17.5" r="2.5" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M3 12h18" />
    </svg>
  ),
  Image: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" stroke="currentColor" strokeWidth={1.5} />
      <circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 15l-5-5L5 21" />
    </svg>
  ),
  Link2: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6l-3 3m0 0l-3-3m3 3V15m0 0l3 3m-3-3l3-3" />
    </svg>
  ),
  Moon: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  ),
  Sun: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  ),
  Monitor: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8M12 17v4" />
    </svg>
  ),
  Smartphone: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01" />
    </svg>
  ),
  Key: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
    </svg>
  ),
  Activity: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  Heart: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
    </svg>
  ),
  ArrowUp: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
    </svg>
  ),
  ArrowDown: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  ),
  Minus: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
    </svg>
  ),
  Shield: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L12 3l3 9.75m-3 9.75v-3.75m0 3.75l3-3.75M9 12.75l3-3.75" />
    </svg>
  ),
  Mail: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 4L12 13 2 4" />
    </svg>
  ),
  Lock: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
    </svg>
  ),
  EyeOff: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.94 17.94A10.07 10.07 0 0112 20c-4.638 0-8.573-3.007-9.963-7.178.07-.207.07-.431 0-.639" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.9 4.24A9.12 9.12 0 0112 4c4.638 0 8.573 3.007 9.963 7.178-.07.207-.07.431 0 .639" />
      <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  Camera: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9l2-2m14 0l2 2m-8-8v10a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  ),
  Edit: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12c0 1.2-1.2 3-3 3h-1.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12c0-1.2 1.2-3 3-3h7.5" />
    </svg>
  ),
  Save: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  ),
  X: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  AlertCircle: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 3h.01" />
    </svg>
  ),
  PlayCircle: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={1.5} />
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 8l6 4-6 4z" />
    </svg>
  ),
  RefreshCw: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  Filter: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17a1 1 0 01-1 1H6a1 1 0 01-1-1v-2.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
    </svg>
  ),
  ChevronDown: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  ),
  ChevronLeft: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
  ),
  ChevronRight: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  ),
  Flag: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  ),
  Bell: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 12.75c0 2.485-2.099 4.5-4.688 4.5-1.935 0-3.597-1.126-4.312-2.733A1.95 1.95 0 0112 9.75c-.715 1.607-2.377 2.733-4.313 2.733C5.1 17.25 3 15.235 3 12.75c0-2.485 2.099-4.5 4.688-4.5a3.714 3.714 0 014.312 2.733A3.7 3.7 0 0112 22.5c.715-1.607 2.377-2.733 4.313-2.733 1.935 0 3.597 1.126 4.312 2.733z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v3" />
    </svg>
  ),
  Trash2: ({ className }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
    </svg>
  ),
}

export function getSubjectIcon(subjectId: string): React.ComponentType<{ className?: string; style?: React.CSSProperties }> | null {
  const subject = SUBJECTS.find(s => s.id === subjectId)
  if (!subject || !subject.icon) return null
  return SUBJECT_ICONS[subject.icon] || null
}

export function getSubjectColor(subjectId: string): string {
  const subject = SUBJECTS.find(s => s.id === subjectId)
  return subject?.color || '#0052CC'
}

export function getSubjectName(subjectId: string): string {
  const subject = SUBJECTS.find(s => s.id === subjectId)
  return subject?.name ?? (subjectId === 'enem' || subjectId === 'sat' ? subjectId.toUpperCase() : '')
}

// Enhanced user data service
export interface UserStats {
  totalQuestions: number
  totalCorrect: number
  totalTime: number
  avgAccuracy: number
  currentStreak: number
  bestStreak: number
  level: number
  xp: number
  rank: number
  medalsCount: number
  weakTopicsCount: number
  strongTopicsCount: number
}

export interface TopicPerformance {
  subject: string
  topic: string
  theta: number
  correct: number
  attempts: number
  accuracy: number
  velocity: number
  state: 'weak' | 'average' | 'strong'
  lastPracticed: string
  nextReview: string
  learning?: LearningProfile
}

export interface ReviewItem {
  id: number | string
  question?: StudyAnswer
  subject: string
  topic: string
  dueDate: string
  overdue: boolean
  theta: number
  accuracy: number
  attempts: number
  nextInterval: string
  kind?: 'retention'
  priority: 'critical' | 'high' | 'medium' | 'low'
}

export interface SimuladoResult {
  id: number | string
  type: 'ENEM' | 'SAT'
  date: string
  score: number
  areas: Record<string, number>
  redação?: RedacaoResultado
  status: string
}

export interface RankingEntry {
  rank: number
  name: string
  avatar: string
  level: number
  xp: number
  streak: number
  accuracy: number
  questions: number
  tier: string
  trend: 'up' | 'down' | 'same'
  change: number
  isMe: boolean
}

export interface Medal {
  id: string
  name: string
  icon: string
  description: string
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'
  earned: boolean
  date?: string
  progress?: number
  target?: number
}

// Generate user-specific data based on actual user data
export function generateUserStats(user: User | null): UserStats {
  if (!user) return getDefaultStats()
  
  const baseQuestions = Math.floor(user.xp / 2)
  const baseCorrect = Math.floor(baseQuestions * 0.75)
  
  return {
    totalQuestions: baseQuestions,
    totalCorrect: baseCorrect,
    totalTime: Math.floor(baseQuestions * 1.5),
    avgAccuracy: Math.round((baseCorrect / baseQuestions) * 100),
    currentStreak: user.streak,
    bestStreak: Math.max(user.streak, 34),
    level: user.level,
    xp: user.xp,
    rank: user.rank,
    medalsCount: user.medals?.length || 0,
    weakTopicsCount: user.weakTopics?.filter((t) => t.theta < 4).length || 3,
    strongTopicsCount: user.weakTopics?.filter((t) => t.theta >= 6).length || 8,
  }
}

export function generateTopicPerformance(user: User | null): TopicPerformance[] {
  if (!user) return getDefaultTopicPerformance()
  
  const baseTopics = [
    { subject: 'mat', topic: 'Porcentagem', baseTheta: 6.8 },
    { subject: 'mat', topic: 'Funções', baseTheta: 7.2 },
    { subject: 'mat', topic: 'Geometria Espacial', baseTheta: 3.2 },
    { subject: 'fis', topic: 'Cinemática', baseTheta: 5.5 },
    { subject: 'fis', topic: 'Eletromagnetismo', baseTheta: 3.8 },
    { subject: 'qui', topic: 'Estequiometria', baseTheta: 6.1 },
    { subject: 'qui', topic: 'Química Orgânica', baseTheta: 4.1 },
    { subject: 'bio', topic: 'Genética', baseTheta: 5.8 },
    { subject: 'bio', topic: 'Ecologia', baseTheta: 6.5 },
    { subject: 'lin', topic: 'Interpretação', baseTheta: 7.0 },
    { subject: 'lin', topic: 'Redação', baseTheta: 6.2 },
    { subject: 'hum', topic: 'História do Brasil', baseTheta: 5.2 },
    { subject: 'hum', topic: 'Geografia do Brasil', baseTheta: 4.8 },
  ]
  
  // Adjust based on user's weak topics
  const weakTopicNames = new Set(user.weakTopics?.map(w => w.topic) || [])
  
  return baseTopics.map(t => {
    const isWeak = weakTopicNames.has(t.topic)
    const weakData = user.weakTopics?.find(w => w.topic === t.topic)
    
    let theta = t.baseTheta
    let accuracy = 80
    let attempts = 30
    let correct = 24
    
    if (isWeak && weakData) {
      theta = weakData.theta
      accuracy = weakData.accuracy
      attempts = weakData.attempts
      correct = Math.floor(attempts * accuracy / 100)
    } else if (theta >= 6) {
      accuracy = 85 + Math.floor(Math.random() * 10)
      attempts = 35 + Math.floor(Math.random() * 20)
      correct = Math.floor(attempts * accuracy / 100)
    } else if (theta >= 4) {
      accuracy = 60 + Math.floor(Math.random() * 20)
      attempts = 25 + Math.floor(Math.random() * 15)
      correct = Math.floor(attempts * accuracy / 100)
    }
    
    let state: 'weak' | 'average' | 'strong' = 'average'
    if (theta >= 6) state = 'strong'
    else if (theta < 4) state = 'weak'
    
    return {
      subject: t.subject,
      topic: t.topic,
      theta,
      correct,
      attempts,
      accuracy,
      velocity: theta >= 6 ? 1.2 + Math.random() * 0.3 : theta >= 4 ? 0.8 + Math.random() * 0.3 : 0.5 + Math.random() * 0.2,
      state,
      lastPracticed: getRandomRecentDate(),
      nextReview: getNextReviewDate(theta),
    }
  })
}

export function generateReviewItems(user: User | null): ReviewItem[] {
  if (!user) return getDefaultReviewItems()
  
  const weakTopics = user.weakTopics || []
  const today = new Date()
  
  const reviews: ReviewItem[] = []
  
  // Add overdue items from weak topics
  weakTopics.forEach((wt: typeof weakTopics[0], i: number) => {
    const daysOverdue = Math.floor(Math.random() * 3)
    const dueDate = new Date(today)
    dueDate.setDate(dueDate.getDate() - daysOverdue)
    
    reviews.push({
      id: i + 1,
      subject: wt.subject,
      topic: wt.topic,
      dueDate: daysOverdue === 0 ? 'Hoje' : daysOverdue === 1 ? 'Ontem' : `${daysOverdue} dias atrás`,
      overdue: daysOverdue > 0,
      theta: wt.theta,
      accuracy: wt.accuracy,
      attempts: wt.attempts,
      nextInterval: '1 dia',
      priority: daysOverdue > 0 ? 'critical' : 'high',
    })
  })
  
  // Add today's reviews
  const todayCount = 3 - weakTopics.length
  for (let i = 0; i < todayCount; i++) {
    const idx = reviews.length
    const subjects = ['mat', 'fis', 'qui', 'bio', 'lin', 'hum']
    const subject = subjects[Math.floor(Math.random() * subjects.length)]
    const topics = getTopicsForSubject(subject)
    const topic = topics[Math.floor(Math.random() * topics.length)]
    
    reviews.push({
      id: idx + 1,
      subject,
      topic,
      dueDate: 'Hoje',
      overdue: false,
      theta: 4 + Math.random() * 3,
      accuracy: 50 + Math.floor(Math.random() * 30),
      attempts: 10 + Math.floor(Math.random() * 20),
      nextInterval: '3 dias',
      priority: 'high',
    })
  }
  
  // Add upcoming reviews
  for (let i = 0; i < 5; i++) {
    const idx = reviews.length
    const days = i + 1
    const subjects = ['mat', 'fis', 'qui', 'bio', 'lin', 'hum']
    const subject = subjects[Math.floor(Math.random() * subjects.length)]
    const topics = getTopicsForSubject(subject)
    const topic = topics[Math.floor(Math.random() * topics.length)]
    const theta = 5 + Math.random() * 3
    
    reviews.push({
      id: idx + 1,
      subject,
      topic,
      dueDate: days === 1 ? 'Amanhã' : `Em ${days} dias`,
      overdue: false,
      theta,
      accuracy: 60 + Math.floor(Math.random() * 30),
      attempts: 15 + Math.floor(Math.random() * 20),
      nextInterval: days <= 3 ? '3 dias' : '7 dias',
      priority: theta < 4 ? 'high' : theta < 5 ? 'medium' : 'low',
    })
  }
  
  return reviews
}

export function generateSimuladoHistory(user: User | null): SimuladoResult[] {
  if (!user) return getDefaultSimuladoHistory()
  
  // Generate based on user level
  const baseScore = Math.min(500 + user.level * 15, 800)
  
  return [
    {
      id: 1,
      type: 'ENEM',
      date: '2024-01-15',
      score: baseScore + Math.floor(Math.random() * 50) - 25,
      areas: {
        linguagens: 100 + Math.floor(user.level / 2) + Math.floor(Math.random() * 20),
        humanas: 95 + Math.floor(user.level / 2) + Math.floor(Math.random() * 20),
        natureza: 90 + Math.floor(user.level / 2) + Math.floor(Math.random() * 20),
        matematica: 95 + Math.floor(user.level / 2) + Math.floor(Math.random() * 20),
      },
      status: 'Concluído',
    },
    {
      id: 2,
      type: 'ENEM',
      date: '2023-11-20',
      score: baseScore - 50 + Math.floor(Math.random() * 30),
      areas: {
        linguagens: 90 + Math.floor(user.level / 2) + Math.floor(Math.random() * 15),
        humanas: 88 + Math.floor(user.level / 2) + Math.floor(Math.random() * 15),
        natureza: 85 + Math.floor(user.level / 2) + Math.floor(Math.random() * 15),
        matematica: 88 + Math.floor(user.level / 2) + Math.floor(Math.random() * 15),
      },
      status: 'Concluído',
    },
    {
      id: 3,
      type: 'SAT',
      date: '2024-01-20',
      score: 1300 + user.level * 5 + Math.floor(Math.random() * 100),
      areas: {
        rw: 650 + user.level * 2 + Math.floor(Math.random() * 50),
        math: 650 + user.level * 2 + Math.floor(Math.random() * 50),
      },
      status: 'Concluído',
    },
  ]
}

export function generateRanking(user: User | null): RankingEntry[] {
  if (!user) return getDefaultRanking()
  
  const myRank = user.rank || 147
  
  const ranking: RankingEntry[] = [
    { rank: 1, name: 'João Silva', avatar: 'JS', level: 47, xp: 125840, streak: 89, accuracy: 87, questions: 3420, tier: 'diamond', trend: 'up', change: 0, isMe: false },
    { rank: 2, name: 'Maria Santos', avatar: 'MS', level: 45, xp: 118920, streak: 76, accuracy: 89, questions: 3180, tier: 'diamond', trend: 'up', change: 1, isMe: false },
    { rank: 3, name: 'Pedro Oliveira', avatar: 'PO', level: 44, xp: 112340, streak: 82, accuracy: 85, questions: 2950, tier: 'platinum', trend: 'down', change: -1, isMe: false },
    { rank: 4, name: 'Ana Costa', avatar: 'AC', level: 42, xp: 98760, streak: 67, accuracy: 91, questions: 2890, tier: 'platinum', trend: 'up', change: 2, isMe: false },
    { rank: 5, name: 'Lucas Ferreira', avatar: 'LF', level: 41, xp: 95430, streak: 54, accuracy: 88, questions: 2720, tier: 'platinum', trend: 'same', change: 0, isMe: false },
  ]
  
  // Add user at their rank
  if (myRank > 5) {
    ranking.push({
      rank: myRank,
      name: user.name || 'Você',
      avatar: user.avatar || 'VC',
      level: user.level,
      xp: user.xp,
      streak: user.streak,
      accuracy: Math.round(user.xp / (user.level * 1000) * 100) || 78,
      questions: Math.floor(user.xp / 2),
      tier: getTierForXP(user.xp),
      trend: 'up',
      change: 5,
      isMe: true,
    })
  }
  
  return ranking.sort((a, b) => a.rank - b.rank)
}

export function generateMedals(user: User | null): Medal[] {
  if (!user) return getDefaultMedals()
  if (user.id !== 'demo') return user.competition?.medals ?? []
  
  const earnedIds = new Set(user.medals?.map((m) => m.id) || [])
  const totalQuestions = Math.floor(user.xp / 2)
  
  return [
    { id: 'first-session', name: 'Primeiro Passo', icon: '🎯', description: 'Completou a primeira sessão de estudos', tier: 'bronze', earned: earnedIds.has('first-session') || user.xp > 0, date: '2024-01-10' },
    { id: 'week-streak', name: 'Semana Firme', icon: '🔥', description: 'Manteve streak de 7 dias', tier: 'silver', earned: earnedIds.has('week-streak') || user.streak >= 7, date: '2024-01-17' },
    { id: 'hundred-questions', name: 'Centésima', icon: '💯', description: 'Respondeu 100 questões', tier: 'bronze', earned: earnedIds.has('hundred-questions') || totalQuestions >= 100, date: '2024-01-20' },
    { id: 'perfect-session', name: 'Perfeccionista', icon: '⭐', description: 'Acertou todas as questões de uma sessão', tier: 'gold', earned: earnedIds.has('perfect-session'), date: '2024-02-01' },
    { id: 'first-mock', name: 'Simulador', icon: '📝', description: 'Completou o primeiro simulado ENEM', tier: 'silver', earned: earnedIds.has('first-mock'), date: '2024-02-15' },
    { id: 'month-streak', name: 'Mestre da Consistência', icon: '🏆', description: 'Manteve streak de 30 dias', tier: 'gold', earned: earnedIds.has('month-streak') || user.streak >= 30, progress: Math.min(user.streak, 30), target: 30 },
    { id: 'thousand-questions', name: 'Milésima', icon: '📚', description: 'Respondeu 1000 questões', tier: 'gold', earned: earnedIds.has('thousand-questions') || totalQuestions >= 1000, progress: totalQuestions, target: 1000 },
    { id: 'top-100', name: 'Elite Global', icon: '👑', description: 'Chegou ao top 100 do ranking', tier: 'platinum', earned: earnedIds.has('top-100') || user.rank <= 100, progress: Math.max(100 - user.rank, 0), target: 100 },
    { id: 'diamond-tier', name: 'Diamante', icon: '💎', description: 'Alcançou o tier Diamante no ranking', tier: 'diamond', earned: earnedIds.has('diamond-tier') || user.xp >= 100000, progress: user.xp, target: 100000 },
    { id: 'perfect-mock', name: 'Gênio do ENEM', icon: '🧠', description: 'Tirou 900+ no simulado ENEM', tier: 'platinum', earned: earnedIds.has('perfect-mock'), progress: 642, target: 900 },
  ]
}

// Helper functions
function getTopicsForSubject(subjectId: string): string[] {
  const topics: Record<string, string[]> = {
    mat: ['Porcentagem', 'Regra de Três', 'Funções', 'Geometria Plana', 'Geometria Espacial', 'Probabilidade', 'Estatística', 'Análise Combinatória', 'Equações', 'Logaritmos'],
    fis: ['Cinemática', 'Dinâmica', 'Trabalho e Energia', 'Eletrostática', 'Eletrodinâmica', 'Ondas', 'Óptica', 'Termodinâmica', 'Hidrostática', 'Física Moderna'],
    qui: ['Estequiometria', 'Soluções', 'Ácidos e Bases', 'Eletroquímica', 'Química Orgânica', 'Ligações Químicas', 'Termoquímica', 'Cinética Química', 'Equilíbrio', 'Química Ambiental'],
    bio: ['Citologia', 'Genética', 'Evolução', 'Ecologia', 'Fisiologia Humana', 'Botânica', 'Zoologia', 'Biologia Molecular', 'Biotech', 'Parasitologia'],
    lin: ['Interpretação', 'Gramática', 'Redação', 'Literatura', 'Língua Inglesa', 'Língua Espanhola', 'Semântica', 'Sintaxe', 'Morfologia', 'Fonologia'],
    hum: ['História do Brasil', 'História Geral', 'Geografia do Brasil', 'Geografia Geral', 'Filosofia', 'Sociologia', 'Geopolítica', 'Economia', 'Direitos Humanos', 'Meio Ambiente'],
  }
  return topics[subjectId] || []
}

function getRandomRecentDate(): string {
  const days = Math.floor(Math.random() * 30)
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString().split('T')[0]
}

function getNextReviewDate(theta: number): string {
  let days: number
  if (theta < 3) days = 1
  else if (theta < 4) days = 2
  else if (theta < 5) days = 3
  else if (theta < 6) days = 7
  else if (theta < 7) days = 14
  else days = 30
  
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().split('T')[0]
}

function getTierForXP(xp: number): string {
  if (xp >= 100000) return 'diamond'
  if (xp >= 50000) return 'platinum'
  if (xp >= 20000) return 'gold'
  if (xp >= 5000) return 'silver'
  return 'bronze'
}

// Default fallbacks
function getDefaultStats(): UserStats {
  return {
    totalQuestions: 0,
    totalCorrect: 0,
    totalTime: 0,
    avgAccuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    level: 1,
    xp: 0,
    rank: 9999,
    medalsCount: 0,
    weakTopicsCount: 0,
    strongTopicsCount: 0,
  }
}

function getDefaultTopicPerformance(): TopicPerformance[] {
  return []
}

function getDefaultReviewItems(): ReviewItem[] {
  return []
}

function getDefaultSimuladoHistory(): SimuladoResult[] {
  return []
}

function getDefaultRanking(): RankingEntry[] {
  return []
}

function getDefaultMedals(): Medal[] {
  return []
}

function formatStudyDate(date: string) {
  const localDate = date.length === 10 ? `${date}T12:00:00` : date
  return new Date(localDate).toLocaleDateString('pt-BR')
}

function summarizeSession(session: StudySession): StudySessionSummary {
  const first = session.answers[0]
  const singleTopic = session.answers.every(answer => answer.subject === first.subject && answer.topic === first.topic)
  const { answers, ...details } = session
  return {
    ...details,
    subject: session.type === 'ENEM' || session.type === 'SAT' ? session.type.toLowerCase() : first.subject,
    topic: session.type === 'ENEM' || session.type === 'SAT'
      ? `Simulado ${session.type}`
      : singleTopic ? first.topic : session.type === 'REVISÃO' ? 'Revisão de questões' : 'Sessão de estudo',
    questions: answers.length,
    correct: answers.filter(answer => answer.correct).length,
  }
}

export function formatStudyActivity(session: StudySessionSummary) {
  return { ...session, date: formatStudyDate(session.date), timestamp: session.date,
    time: Math.round(session.seconds / 6) / 10 }
}

function localStudyOverview(sessions: StudySession[]): StudyOverview {
  const latestAnswers = new Map<string, { answer: StudyAnswer; date: string }>()
  const items: StudyOverview['items'] = []
  for (const { answers, date } of sessions) {
    for (const answer of [...answers].reverse()) {
      items.push({ ...answer, date, attempts: 1, correct: Number(answer.correct) })
      const id = questionKey(answer)
      if (!latestAnswers.has(id)) latestAnswers.set(id, { answer, date })
    }
  }
  const latestExam = sessions.find(session => session.type === 'ENEM' || session.type === 'SAT')
  return { items, mistakes: [...latestAnswers.values()].filter(({ answer }) => !answer.correct),
    recent: sessions.map(summarizeSession), latestExam: latestExam ? summarizeSession(latestExam) : null,
    learningEvents: sessions.filter(session => session.type === 'ESTUDO' || session.type === 'REVISÃO')
      .slice(0, 200).flatMap(({ answers, id, date }) => answers.map((answer, order) => ({ answer, date, order, sessionId: id }))),
    count: sessions.length, seconds: sessions.reduce((total, session) => total + session.seconds, 0) }
}

const learningCache = new WeakMap<StudyOverview, { minute: number; profiles: Map<string, LearningProfile> }>()

function recordedUserData(user: User, overview: StudyOverview) {
  const activity = overview.recent.map(formatStudyActivity)
  const topics = new Map<string, {
    subject: string; topic: string; date: string; responses: TriResponse[]; attempts: number; correct: number
  }>()
  const topicKey = (answer: Pick<StudyAnswer, 'subject' | 'topic'>) => learningTopicKey(answer.subject, answer.topic)
  const now = Date.now()
  const minute = Math.floor(now / 60_000)
  const cached = learningCache.get(overview)
  const profiles = cached?.minute === minute ? cached.profiles : buildLearningProfiles(overview.learningEvents ?? [], now)
  if (cached?.minute !== minute) learningCache.set(overview, { minute, profiles })
  for (const answer of overview.items) {
    const key = topicKey(answer)
    const { subject, topic: name, date, attempts, correct } = answer
    const topic = topics.get(key) ?? { subject, topic: name, date, responses: [], attempts: 0, correct: 0 }
    if (date > topic.date) topic.date = date
    topic.attempts += attempts
    topic.correct += correct
    const item = deriveItemParameters(answer.questionId, answer.difficulty, answer.options)
    if (correct) topic.responses.push({ item, correct: true, count: correct })
    if (attempts > correct) topic.responses.push({ item, correct: false, count: attempts - correct })
    topics.set(key, topic)
  }

  const performanceByTopic = new Map<string, TopicPerformance>()
  for (const [key, { subject, topic, date, responses, attempts, correct }] of topics) {
    const learning = profiles.get(key)
    const theta = learning ? proficiency(learning.theta) : Math.round((estimateTheta(responses) + 6) * 100 / 12) / 10
    performanceByTopic.set(key, {
      subject,
      topic,
      theta,
      correct,
      attempts,
      accuracy: Math.round(correct / attempts * 100),
      velocity: learning?.pace ?? 0,
      learning,
      state: theta < 4 ? 'weak' : theta >= 6 ? 'strong' : 'average',
      lastPracticed: formatStudyDate(date),
      nextReview: learning ? formatStudyDate(new Date(learning.nextReviewAt).toISOString()) : '',
    })
  }

  const today = new Date().toLocaleDateString('pt-BR')
  const reviews: ReviewItem[] = []
  for (const { answer, date } of overview.mistakes) {
    const topic = performanceByTopic.get(topicKey(answer))
    if (!topic) continue
    const dueDate = formatStudyDate(date)
    const overdue = dueDate !== today
    reviews.push({
      id: questionKey(answer),
      question: answer,
      subject: answer.subject,
      topic: answer.topic,
      dueDate: overdue ? dueDate : 'Hoje',
      overdue,
      theta: topic.theta,
      accuracy: topic.accuracy,
      attempts: topic.attempts,
      nextInterval: '',
      priority: overdue ? 'critical' : 'high',
    })
  }

  const queued = new Set(reviews.map(review => review.id))
  for (const topic of performanceByTopic.values()) {
    const due = [...(topic.learning?.recall.values() ?? [])]
      .filter(item => item.correct && !queued.has(questionKey(item.question)))
      .sort((a, b) => a.dueAt - b.dueAt).slice(0, 2)
    for (const item of due) {
      const date = formatStudyDate(new Date(item.dueAt).toISOString())
      const ready = item.dueAt <= now
      reviews.push({
        id: questionKey(item.question), question: item.question, subject: topic.subject, topic: topic.topic,
        dueDate: ready && date === today ? 'Hoje' : date, overdue: ready && date !== today, theta: topic.theta,
        accuracy: topic.accuracy, attempts: topic.attempts, nextInterval: '', priority: 'medium', kind: 'retention',
      })
    }
  }

  const completedTests = overview.recent.filter(session => session.type === 'ENEM' || session.type === 'SAT')
  const legacyTest = user.lastSimulado?.type !== 'ESTUDO' ? user.lastSimulado : undefined
  const latestTest = overview.latestExam
  const latestScore: LastSimulado | undefined = latestTest
    ? {
        type: latestTest.type === 'SAT' ? 'SAT' : 'ENEM',
        date: latestTest.date,
        scaleScore: latestTest.scaleScore,
        sectionScores: latestTest.sectionScores,
        score: latestTest.correct,
        correct: latestTest.correct,
        questions: latestTest.questions,
      }
    : legacyTest
  const simulados = completedTests.map(formatStudyExam)

  const performance = [...performanceByTopic.values()]
  const totalQuestions = performance.reduce((sum, topic) => sum + topic.attempts, 0)
  const totalCorrect = performance.reduce((sum, topic) => sum + topic.correct, 0)
  const stats: UserStats = {
    ...getDefaultStats(),
    totalQuestions,
    totalCorrect,
    totalTime: Math.round(overview.seconds / 6) / 10,
    avgAccuracy: totalQuestions ? Math.round(totalCorrect / totalQuestions * 100) : 0,
    level: user.level,
    xp: user.xp,
    rank: user.rank,
    currentStreak: user.streak,
    bestStreak: user.competition?.bestStreak ?? user.streak,
    medalsCount: user.competition?.medals.filter(medal => medal.earned).length ?? user.medals.length,
    weakTopicsCount: performance.filter(topic => topic.state === 'weak').length,
    strongTopicsCount: performance.filter(topic => topic.state === 'strong').length,
  }
  return { stats, topics: performance, reviews, simulados, activity, lastSimulado: latestScore,
    sessionCount: overview.count, totalSeconds: overview.seconds }
}

export function formatStudyExam(session: StudySessionSummary): SimuladoResult {
  return {
    id: session.id,
    type: session.type === 'SAT' ? 'SAT' : 'ENEM',
    date: formatStudyDate(session.date),
    score: session.scaleScore ?? 0,
    areas: {
      linguagens: session.sectionScores.LC,
      humanas: session.sectionScores.CH,
      natureza: session.sectionScores.CN,
      matematica: session.sectionScores.MT,
      rw: session.sectionScores.RW,
      math: session.sectionScores.MA,
    },
    status: 'Concluído',
  }
}

export function getUserData(user: User | null) {
  const otherData = { medals: generateMedals(user) }
  if (user && (user.id !== 'demo' || user.studySessions?.length)) {
    return { ...otherData, ...recordedUserData(user, user.studyOverview ?? localStudyOverview(user.studySessions ?? [])) }
  }
  return {
    ...otherData,
    stats: generateUserStats(user),
    topics: generateTopicPerformance(user),
    reviews: generateReviewItems(user),
    simulados: generateSimuladoHistory(user),
    activity: (user?.recentActivity ?? []).map((item, index) => ({
      ...item, id: String(index), type: 'ESTUDO', timestamp: item.date, seconds: Math.round(item.time * 60),
    })),
    lastSimulado: user?.lastSimulado,
    sessionCount: user?.recentActivity.length ?? 0,
    totalSeconds: (user?.recentActivity ?? []).reduce((total, session) => total + Math.round(session.time * 60), 0),
  }
}
