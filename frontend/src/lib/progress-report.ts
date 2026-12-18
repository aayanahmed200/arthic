/**
 * Turn local-only practice history into the numbers shown on the progress page.
 */
import type { HistoryData, MockType } from "./local-history";

const SUBJECT_LABELS: Record<string, string> = {
  BIO: "Biology", CHEM: "Chemistry", PHY: "Physics", MATH: "Mathematics",
  CS: "Computer science", ENGLISH: "English", VERBAL: "Verbal reasoning",
  LOGIC: "Logical reasoning", GENERAL: "General studies", ANALYTICAL: "Analytical reasoning",
  PAKISTAN: "Pakistan studies", ECONOMICS: "Economics", INTERNATIONAL: "International relations",
  URDU: "Urdu", ISLAMIC: "Islamic studies", CIVICS: "Civics & ethics",
  GENERAL_ABILITIES: "General abilities", GENERAL_KNOWLEDGE: "General knowledge",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface SubjectReport {
  subjectCode: string;
  subjectLabel: string;
  answered: number;
  correct: number;
  accuracy: number;
  avgTimeMs: number | null;
}

export interface TopicReport {
  key: string;
  subjectCode: string;
  subjectLabel: string;
  topic: string;
  answered: number;
  correct: number;
  accuracy: number;
  avgTimeMs: number | null;
}

export interface MockReport {
  id: string;
  examCode: string;
  type: MockType;
  typeLabel: string;
  correct: number;
  total: number;
  answered: number;
  accuracy: number;
  durationMs: number;
  avgMs: number | null;
  finishedAt: number;
  dateLabel: string;
}

export interface ProgressReport {
  examCode: string;
  examName: string;
  answered: number;
  correct: number;
  accuracy: number | null;
  avgTimeMs: number | null;
  subjects: SubjectReport[];
  topics: TopicReport[];
  totalTopics: number;
  mocks: MockReport[];
}

function subjectLabel(code: string): string {
  return SUBJECT_LABELS[code] ?? code;
}

function examNameFor(examCode: string): string {
  return examCode === "NET" ? "NUST NET" : examCode;
}

export function formatPace(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return seconds + "s";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return rest ? minutes + "m " + rest + "s" : minutes + "m";
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes ? hours + "h " + restMinutes + "m" : hours + "h";
}

export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return seconds + "s";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return rest ? minutes + "m " + rest + "s" : minutes + "m";
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes ? hours + "h " + restMinutes + "m" : hours + "h";
}

export function formatReportDate(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "";
  const date = new Date(timestamp);
  return date.getDate() + " " + MONTHS[date.getMonth()] + " " + date.getFullYear();
}

export function buildProgressReport(history: HistoryData, examCode: string): ProgressReport {
  const topicStats = Object.values(history.topics).filter((entry) => entry.examCode === examCode && entry.answered > 0);
  const subjectMap = new Map<string, { answered: number; correct: number; timeMs: number; timedAnswers: number }>();
  let answered = 0;
  let correct = 0;
  for (const entry of topicStats) {
    answered += entry.answered;
    correct += entry.correct;
    const subject = subjectMap.get(entry.subjectCode) ?? { answered: 0, correct: 0, timeMs: 0, timedAnswers: 0 };
    subject.answered += entry.answered;
    subject.correct += entry.correct;
    subject.timeMs += entry.timeMs;
    subject.timedAnswers += entry.timedAnswers;
    subjectMap.set(entry.subjectCode, subject);
  }

  const subjects: SubjectReport[] = [...subjectMap.entries()]
    .map(([subjectCode, entry]) => ({
      subjectCode,
      subjectLabel: subjectLabel(subjectCode),
      answered: entry.answered,
      correct: entry.correct,
      accuracy: Math.round((entry.correct / entry.answered) * 100),
      avgTimeMs: entry.timedAnswers > 0 ? entry.timeMs / entry.timedAnswers : null,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || a.subjectLabel.localeCompare(b.subjectLabel));

  const topics: TopicReport[] = topicStats
    .map((entry) => ({
      key: entry.examCode + "::" + entry.subjectCode + "::" + entry.topic,
      subjectCode: entry.subjectCode,
      subjectLabel: subjectLabel(entry.subjectCode),
      topic: entry.topic,
      answered: entry.answered,
      correct: entry.correct,
      accuracy: Math.round((entry.correct / entry.answered) * 100),
      avgTimeMs: entry.timedAnswers > 0 ? entry.timeMs / entry.timedAnswers : null,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.answered - a.answered || a.topic.localeCompare(b.topic));

  const mocks: MockReport[] = history.mocks
    .filter((mock) => mock.examCode === examCode)
    .map((mock) => ({
      id: mock.id,
      examCode: mock.examCode,
      type: mock.type,
      typeLabel: mock.type === "FULL_MOCK" ? "Full mock" : "Timed mock",
      correct: mock.correct,
      total: mock.total,
      answered: mock.answered,
      accuracy: mock.total > 0 ? Math.round((mock.correct / mock.total) * 100) : 0,
      durationMs: mock.durationMs,
      avgMs: mock.total > 0 ? mock.durationMs / mock.total : null,
      finishedAt: mock.finishedAt,
      dateLabel: formatReportDate(mock.finishedAt),
    }))
    .sort((a, b) => b.finishedAt - a.finishedAt);

  const practiceTimeMs = topicStats.reduce((sum, entry) => sum + entry.timeMs, 0);
  const practiceTimedQuestions = topicStats.reduce((sum, entry) => sum + entry.timedAnswers, 0);
  const mockTimeMs = mocks.reduce((sum, mock) => sum + mock.durationMs, 0);
  const mockQuestions = mocks.reduce((sum, mock) => sum + mock.total, 0);
  const timedQuestions = practiceTimedQuestions + mockQuestions;
  const totalTimeMs = practiceTimeMs + mockTimeMs;

  return {
    examCode,
    examName: examNameFor(examCode),
    answered,
    correct,
    accuracy: answered > 0 ? Math.round((correct / answered) * 100) : null,
    avgTimeMs: timedQuestions > 0 ? totalTimeMs / timedQuestions : null,
    subjects,
    topics,
    totalTopics: topics.length,
    mocks,
  };
}
