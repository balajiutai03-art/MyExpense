import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CURRENCY_MAP,
  getAllExpenseCategories,
  getAllIncomeCategories,
  getTransactionCategoryMeta,
} from '../constants/categories';
import { CategoryBadge } from '../components/CategoryBadge';
import {
  calculateAccountBalances,
  calculateMonthTotal,
  calculateTodayStats,
  formatCurrency,
  formatDisplayDate,
  getCurrentMonthKey,
  getTodayISO,
} from '../lib/format';
import type {
  Account,
  CategoryOverride,
  CurrencyCode,
  CustomCategory,
  Transaction,
  TransactionCategoryId,
  TransactionInput,
  TransactionType,
} from '../types/expense';

const LANG_PREF_KEY = 'my_expense_ai_lang_v1';
const AUTOSAVE_PREF_KEY = 'my_expense_ai_autosave_v1';

const SILENCE_AUTO_STOP_MS = 1350;
const NO_SPEECH_TIMEOUT_MS = 8500;
const RMS_SPEECH_THRESHOLD = 0.024;

type AssistantLanguage = 'english' | 'hindi' | 'hinglish';

interface AssistantDraftItem extends TransactionInput {
  id: string;
  status: 'pending' | 'saved' | 'discarded';
  savedTransactionId?: string;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  viaVoice?: boolean;
  drafts?: AssistantDraftItem[];
  isError?: boolean;
  isRateLimit?: boolean;
  createdAt: number;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read voice recording.'));
    reader.readAsDataURL(blob);
  });
}

function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

interface LocalizedCopy {
  welcome: string;
  thinking: string;
  placeholder: string;
  listeningTitle: string;
  listeningHint: string;
  noSpeechError: string;
  speechLocale: string;
}

const COPY_BY_LANGUAGE: Record<AssistantLanguage, LocalizedCopy> = {
  english: {
    welcome:
      'Hi! I am your My Expense assistant. Tap the mic and speak naturally, or type below to log expenses, income, transfers, or ask about your spending.',
    thinking: 'Thinking',
    placeholder: 'Message assistant...',
    listeningTitle: 'Listening...',
    listeningHint: 'Speak your expense, income, transfer, or question',
    noSpeechError: 'No speech detected. Tap the microphone and try speaking again.',
    speechLocale: 'en-IN',
  },
  hindi: {
    welcome:
      'नमस्ते! मैं आपका My Expense असिस्टेंट हूँ। माइक दबाकर बोलें या नीचे लिखें—खर्च, आय, ट्रांसफर या अपने हिसाब के बारे में पूछें।',
    thinking: 'समझ रहा हूँ',
    placeholder: 'संदेश लिखें...',
    listeningTitle: 'सुन रहा हूँ...',
    listeningHint: 'अपना खर्च, आय, ट्रांसफर या सवाल बोलें',
    noSpeechError: 'कोई आवाज़ सुनाई नहीं दी। कृपया माइक दबाकर फिर से बोलें।',
    speechLocale: 'hi-IN',
  },
  hinglish: {
    welcome:
      'Hello! Main aapka My Expense assistant hoon. Mic dabakar bolein ya neeche message likhein—expense, income, transfer ya apna hisaab pooch sakte hain.',
    thinking: 'Samajh raha hoon',
    placeholder: 'Message likhein...',
    listeningTitle: 'Listening...',
    listeningHint: 'Apna expense, income, transfer ya sawaal bolein',
    noSpeechError: 'Koi awaaz sunai nahi di. Dobara mic dabakar bolein ya type karein.',
    speechLocale: 'en-IN',
  },
};

const LANGUAGE_OPTIONS: Array<{ id: AssistantLanguage; label: string; short: string }> = [
  { id: 'english', label: 'English', short: 'EN' },
  { id: 'hindi', label: 'Hindi', short: 'हिं' },
  { id: 'hinglish', label: 'Hinglish', short: 'Hinglish' },
];

export interface AssistantScreenProps {
  accounts: Account[];
  mainAccountId: string;
  transactions: Transaction[];
  customCategories: CustomCategory[];
  categoryOverrides: CategoryOverride[];
  currency: CurrencyCode;
  onSaveDraft: (input: TransactionInput) => string | null;
  onEditDraft: (input: TransactionInput) => void;
  onEditSavedTransaction: (transactionId: string) => void;
  onUndoSavedTransaction: (transactionId: string) => boolean;
}

export function AssistantScreen({
  accounts,
  mainAccountId,
  transactions,
  customCategories,
  categoryOverrides,
  currency,
  onSaveDraft,
  onEditDraft,
  onEditSavedTransaction,
  onUndoSavedTransaction,
}: AssistantScreenProps) {
  const currencyMeta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.INR;
  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions),
    [accounts, transactions],
  );
  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name])),
    [accounts],
  );

  const [language, setLanguage] = useState<AssistantLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_PREF_KEY);
      if (saved === 'hindi' || saved === 'hinglish' || saved === 'english') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'english';
  });

  const [autoSave, setAutoSave] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTOSAVE_PREF_KEY);
      if (saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const copy = COPY_BY_LANGUAGE[language];

  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: COPY_BY_LANGUAGE[language].welcome,
      createdAt: Date.now(),
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [voiceReply, setVoiceReply] = useState(true);
  const [micError, setMicError] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const analyserCtxRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const silenceIntervalRef = useRef<number | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const cancelRecordingRef = useRef(false);
  const isStoppingRef = useRef(false);
  const hasDetectedSpeechRef = useRef(false);
  const lastSpeechAtRef = useRef(0);
  const recordingStartedAtRef = useRef(0);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const autoSaveRef = useRef(autoSave);
  autoSaveRef.current = autoSave;
  const voiceReplyRef = useRef(voiceReply);
  voiceReplyRef.current = voiceReply;
  const languageRef = useRef(language);
  languageRef.current = language;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending, isRecording]);

  const cleanupRecordingMonitors = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (silenceIntervalRef.current !== null) {
      window.clearInterval(silenceIntervalRef.current);
      silenceIntervalRef.current = null;
    }
    if (analyserCtxRef.current) {
      void analyserCtxRef.current.close().catch(() => {});
      analyserCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const stopMediaTracks = useCallback(() => {
    cleanupRecordingMonitors();
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
  }, [cleanupRecordingMonitors]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore abort errors
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore recorder cleanup errors
      }
      stopMediaTracks();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopMediaTracks]);

  const handleSelectLanguage = (nextLang: AssistantLanguage) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANG_PREF_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg' ? { ...m, text: COPY_BY_LANGUAGE[nextLang].welcome } : m,
      ),
    );
  };

  const handleToggleAutoSave = () => {
    const next = !autoSave;
    setAutoSave(next);
    try {
      localStorage.setItem(AUTOSAVE_PREF_KEY, next ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  };

  const speakText = useCallback((text: string) => {
    if (!voiceReplyRef.current) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = COPY_BY_LANGUAGE[languageRef.current].speechLocale;
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis restrictions
    }
  }, []);

  const buildContextPayload = useCallback(() => {
    const todayISO = getTodayISO();
    const monthKey = getCurrentMonthKey();
    const todayStats = calculateTodayStats(transactions);
    const monthExpense = calculateMonthTotal(transactions, monthKey);
    const monthIncome = transactions
      .filter((t) => t.date.startsWith(monthKey) && t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    let totalBalance = 0;
    for (const v of balances.values()) totalBalance += v;

    const expenseCategories = getAllExpenseCategories(customCategories, categoryOverrides).map(
      (c) => ({ id: c.id, label: c.label }),
    );
    const incomeCategories = getAllIncomeCategories(customCategories, categoryOverrides).map(
      (c) => ({ id: c.id, label: c.label }),
    );

    return {
      todayISO,
      currency,
      currencySymbol: currencyMeta.symbol,
      mainAccountId,
      accounts: accounts.map((acc) => ({
        id: acc.id,
        name: acc.name,
        type: acc.type,
        balance: balances.get(acc.id) ?? 0,
      })),
      expenseCategories,
      incomeCategories,
      summary: {
        todayTotal: todayStats.total,
        monthTotal: monthExpense,
        monthIncome: Math.round(monthIncome * 100) / 100,
        totalBalance: Math.round(totalBalance * 100) / 100,
      },
    };
  }, [
    accounts,
    balances,
    categoryOverrides,
    currency,
    currencyMeta.symbol,
    customCategories,
    mainAccountId,
    transactions,
  ]);

  const submitToAssistant = useCallback(
    async (opts: {
      text?: string;
      audio?: { data: string; mimeType: string };
      viaVoice?: boolean;
    }) => {
      const cleanText = opts.text?.trim() ?? '';
      if (!cleanText && !opts.audio) return;

      setMicError(null);
      const userMsgId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const historyTurns = messagesRef.current
        .filter((m) => !m.isError && m.id !== 'welcome-msg')
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: 'user',
          text: cleanText || 'Voice message...',
          viaVoice: opts.viaVoice,
          createdAt: Date.now(),
        },
      ]);
      setIsSending(true);

      try {
        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText || undefined,
            language: languageRef.current,
            audio: opts.audio,
            history: historyTurns,
            context: buildContextPayload(),
          }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
          heardText?: string;
          reply?: string;
          intent?: 'create_transactions' | 'need_clarification' | 'answer_question';
          drafts?: Array<{
            type: TransactionType;
            amount: number;
            title: string;
            category: string;
            accountId: string;
            toAccountId?: string;
            date: string;
            note?: string;
          }>;
          followUpQuestion?: string;
        };

        if (!response.ok) {
          throw new Error(
            payload.error || `Request failed (${response.status}). Please try again.`,
          );
        }

        if (!cleanText && payload.heardText) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === userMsgId ? { ...m, text: payload.heardText || m.text } : m,
            ),
          );
        }

        const rawDrafts = Array.isArray(payload.drafts) ? payload.drafts : [];
        const draftItems: AssistantDraftItem[] = rawDrafts.map((d, index) => {
          const itemInput: TransactionInput = {
            type: d.type,
            amount: d.amount,
            title: d.title,
            category: d.category as TransactionCategoryId,
            accountId: d.accountId,
            toAccountId: d.toAccountId,
            date: d.date,
            note: d.note,
          };

          let savedTxId: string | null = null;
          if (autoSaveRef.current) {
            savedTxId = onSaveDraft(itemInput);
          }

          return {
            ...itemInput,
            id: `draft_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
            status: savedTxId ? 'saved' : 'pending',
            savedTransactionId: savedTxId ?? undefined,
          };
        });

        const assistantReplyText =
          payload.followUpQuestion && draftItems.length === 0
            ? payload.followUpQuestion
            : payload.reply || 'Done.';

        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            text: assistantReplyText,
            drafts: draftItems.length > 0 ? draftItems : undefined,
            createdAt: Date.now(),
          },
        ]);

        speakText(assistantReplyText);
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach AI Assistant right now.';
        const isRateLimit =
          message.includes('429') ||
          message.toLowerCase().includes('rate limit') ||
          message.toLowerCase().includes('limit') ||
          message.toLowerCase().includes('quota') ||
          message.toLowerCase().includes('resourceexhausted');

        const cleanDisplay = isRateLimit
          ? 'AI Assistant ki daily free limit poori ho gayi hai. Aap niche "Add Manually (+)" se turant transaction save kar sakte hain.'
          : message;

        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            text: cleanDisplay,
            isError: true,
            isRateLimit,
            createdAt: Date.now(),
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [buildContextPayload, onSaveDraft, speakText],
  );

  const finalizeVoiceSession = useCallback(async () => {
    setIsRecording(false);
    isStoppingRef.current = false;
    const wasCancelled = cancelRecordingRef.current;
    cancelRecordingRef.current = false;

    const spokenText = (finalTranscriptRef.current || interimTranscriptRef.current).trim();
    const chunks = [...audioChunksRef.current];
    const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';

    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    audioChunksRef.current = [];
    setLiveTranscript('');
    stopMediaTracks();

    if (wasCancelled) return;

    if (spokenText) {
      await submitToAssistant({ text: spokenText, viaVoice: true });
      return;
    }

    if (chunks.length > 0 && hasDetectedSpeechRef.current) {
      try {
        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size > 600) {
          const base64 = await blobToBase64(blob);
          await submitToAssistant({
            audio: { data: base64, mimeType: blob.type || 'audio/webm' },
            viaVoice: true,
          });
          return;
        }
      } catch (err) {
        setMicError(
          err instanceof Error ? err.message : 'Could not process voice audio.',
        );
        return;
      }
    }

    setMicError(COPY_BY_LANGUAGE[languageRef.current].noSpeechError);
  }, [stopMediaTracks, submitToAssistant]);

  const stopRecording = useCallback(
    (cancel = false) => {
      if (isStoppingRef.current) return;
      isStoppingRef.current = true;
      cancelRecordingRef.current = cancel;
      cleanupRecordingMonitors();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
          return;
        } catch {
          // fall through to finalize
        }
      }
      void finalizeVoiceSession();
    },
    [cleanupRecordingMonitors, finalizeVoiceSession],
  );

  const startRecording = useCallback(async () => {
    if (isRecording || isSending) return;
    setMicError(null);
    cancelRecordingRef.current = false;
    isStoppingRef.current = false;
    hasDetectedSpeechRef.current = false;
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    audioChunksRef.current = [];
    setLiveTranscript('');
    recordingStartedAtRef.current = Date.now();
    lastSpeechAtRef.current = Date.now();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (!navigator.mediaDevices?.getUserMedia && !getSpeechRecognitionCtor()) {
      setMicError('Voice input is unavailable in this browser. Please type your message below.');
      return;
    }

    let stream: MediaStream | null = null;
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
      } catch {
        setMicError(
          'Microphone permission is blocked. Allow microphone access in browser settings or type below.',
        );
        return;
      }
    }

    setIsRecording(true);

    // Web Audio VAD & live microphone level monitor for hands-free auto-stop on silence
    if (stream && typeof window !== 'undefined') {
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          analyserCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.fftSize);

          const sampleVolume = () => {
            if (!analyserCtxRef.current) return;
            analyser.getByteTimeDomainData(dataArray);
            let sumSquares = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const normalized = (dataArray[i] - 128) / 128;
              sumSquares += normalized * normalized;
            }
            const rms = Math.sqrt(sumSquares / dataArray.length);
            const scaled = Math.min(1, rms * 6.5);
            setMicLevel(scaled);

            if (rms >= RMS_SPEECH_THRESHOLD) {
              hasDetectedSpeechRef.current = true;
              lastSpeechAtRef.current = Date.now();
            }

            rafIdRef.current = window.requestAnimationFrame(sampleVolume);
          };

          rafIdRef.current = window.requestAnimationFrame(sampleVolume);
        }
      } catch {
        // Continue smoothly even if Web Audio level meter is unavailable
      }
    }

    // Silence auto-stop check (auto-submits 1.35s after user finishes speaking)
    silenceIntervalRef.current = window.setInterval(() => {
      if (isStoppingRef.current) return;
      const now = Date.now();
      if (hasDetectedSpeechRef.current) {
        if (now - lastSpeechAtRef.current >= SILENCE_AUTO_STOP_MS) {
          stopRecording(false);
        }
      } else if (now - recordingStartedAtRef.current >= NO_SPEECH_TIMEOUT_MS) {
        stopRecording(false);
      }
    }, 150);

    if (stream && typeof MediaRecorder !== 'undefined') {
      try {
        const mimeType = pickRecorderMimeType();
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.onstop = () => {
          void finalizeVoiceSession();
        };
        recorder.start(250);
      } catch {
        mediaRecorderRef.current = null;
      }
    }

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (RecognitionCtor) {
      try {
        const recognition = new RecognitionCtor();
        recognition.lang = COPY_BY_LANGUAGE[languageRef.current].speechLocale;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          let finalized = '';
          let interim = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            const piece = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalized += piece + ' ';
            } else {
              interim += piece + ' ';
            }
          }
          const combined = (finalized + interim).trim();
          finalTranscriptRef.current = finalized.trim();
          interimTranscriptRef.current = interim.trim();
          if (combined) {
            hasDetectedSpeechRef.current = true;
            lastSpeechAtRef.current = Date.now();
            setLiveTranscript(combined);
          }
        };

        recognition.onerror = () => {
          // Audio recorder + VAD handles capture seamlessly
        };

        recognition.onend = () => {
          if (!isStoppingRef.current && (finalTranscriptRef.current || interimTranscriptRef.current)) {
            stopRecording(false);
          } else if (!mediaRecorderRef.current && !cancelRecordingRef.current) {
            void finalizeVoiceSession();
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        recognitionRef.current = null;
      }
    }
  }, [finalizeVoiceSession, isRecording, isSending, stopRecording]);

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSending) return;
    setInputText('');
    void submitToAssistant({ text: trimmed, viaVoice: false });
  };

  const handleSaveSingleDraft = (messageId: string, draftId: string) => {
    const msg = messages.find((m) => m.id === messageId);
    const draft = msg?.drafts?.find((d) => d.id === draftId);
    if (!draft || draft.status !== 'pending') return;

    const savedId = onSaveDraft({
      type: draft.type,
      accountId: draft.accountId,
      toAccountId: draft.toAccountId,
      amount: draft.amount,
      title: draft.title,
      category: draft.category,
      date: draft.date,
      note: draft.note,
    });

    if (savedId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                drafts: m.drafts?.map((d) =>
                  d.id === draftId
                    ? { ...d, status: 'saved', savedTransactionId: savedId }
                    : d,
                ),
              }
            : m,
        ),
      );
    }
  };

  const handleSaveAllDrafts = (messageId: string) => {
    const msg = messages.find((m) => m.id === messageId);
    if (!msg?.drafts) return;
    const savedIdMap = new Map<string, string>();
    for (const draft of msg.drafts) {
      if (draft.status !== 'pending') continue;
      const savedId = onSaveDraft({
        type: draft.type,
        accountId: draft.accountId,
        toAccountId: draft.toAccountId,
        amount: draft.amount,
        title: draft.title,
        category: draft.category,
        date: draft.date,
        note: draft.note,
      });
      if (savedId) savedIdMap.set(draft.id, savedId);
    }
    if (savedIdMap.size > 0) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                drafts: m.drafts?.map((d) =>
                  savedIdMap.has(d.id)
                    ? { ...d, status: 'saved', savedTransactionId: savedIdMap.get(d.id) }
                    : d,
                ),
              }
            : m,
        ),
      );
    }
  };

  const handleDiscardDraft = (messageId: string, draftId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              drafts: m.drafts?.map((d) =>
                d.id === draftId ? { ...d, status: 'discarded' } : d,
              ),
            }
          : m,
      ),
    );
  };

  const handleUndoSaved = (messageId: string, draftId: string, savedTxId: string) => {
    const removed = onUndoSavedTransaction(savedTxId);
    if (!removed) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              drafts: m.drafts?.map((d) =>
                d.id === draftId
                  ? { ...d, status: 'discarded', savedTransactionId: undefined }
                  : d,
              ),
            }
          : m,
      ),
    );
  };

  const formatChatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });

  const orbScale = 1 + Math.min(0.42, micLevel * 0.62);
  const waveWeights = [0.3, 0.48, 0.72, 0.92, 1, 0.92, 0.72, 0.48, 0.3];

  return (
    <div className="animate-view-enter w-full max-w-3xl mx-auto flex flex-col h-[calc(100dvh-10.25rem)] lg:h-[calc(100dvh-2.75rem)] min-h-[400px]">
      {/* Compact Full-Chat Header */}
      <div className="shrink-0 rounded-2xl bg-white/92 dark:bg-[#14181F]/92 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 px-3.5 py-2.5 surface-card flex items-center justify-between gap-2.5 mb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-xl hero-card text-white flex items-center justify-center shrink-0 shadow-xs">
            <Bot className="w-[18px] h-[18px]" strokeWidth={2.2} />
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#14181F]"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-[15px] font-bold text-slate-900 dark:text-white leading-tight truncate">
              AI Assistant
            </h1>
            <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 leading-tight truncate">
              {isRecording ? 'Listening...' : isSending ? copy.thinking : 'Voice & Chat'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Compact Language Switcher */}
          <div
            className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#0E1218] border border-slate-200/70 dark:border-slate-800"
            role="group"
            aria-label="Assistant language"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectLanguage(opt.id)}
                className={`h-7 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  language === opt.id
                    ? 'bg-white dark:bg-[#1A2029] text-teal-700 dark:text-teal-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span className="sm:hidden">{opt.short}</span>
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleAutoSave}
            aria-pressed={autoSave}
            title={autoSave ? 'Instant Save On' : 'Review Before Save'}
            aria-label={autoSave ? 'Disable instant save' : 'Enable instant save'}
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              autoSave
                ? 'bg-teal-50 dark:bg-teal-500/15 border-teal-500/45 text-teal-800 dark:text-teal-300'
                : 'bg-slate-50 dark:bg-[#0E1218] border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{autoSave ? 'Auto Save' : 'Review'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !voiceReply;
              setVoiceReply(next);
              if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              }
            }}
            aria-label={voiceReply ? 'Mute voice replies' : 'Enable voice replies'}
            title={voiceReply ? 'Voice replies On' : 'Voice replies Off'}
            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              voiceReply
                ? 'bg-teal-50/70 dark:bg-teal-500/12 border-teal-200/80 dark:border-teal-500/30 text-teal-700 dark:text-teal-400'
                : 'bg-slate-50 dark:bg-[#0E1218] border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {voiceReply ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Full-Height Scrollable Chat Thread */}
      <div className="flex-1 min-h-0 overflow-y-auto px-0.5 sm:px-1.5 py-3 space-y-4 no-scrollbar">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const pendingDraftsCount =
            msg.drafts?.filter((d) => d.status === 'pending').length ?? 0;

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-lg hero-card text-white flex items-center justify-center shrink-0 mb-4 shadow-xs">
                  <Bot className="w-3.5 h-3.5" strokeWidth={2.3} />
                </div>
              )}

              <div
                className={`max-w-[86%] sm:max-w-[78%] space-y-2 ${
                  isUser ? 'items-end flex flex-col' : 'flex flex-col items-start min-w-0'
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
                    isUser
                      ? 'hero-card text-white rounded-br-sm shadow-sm'
                      : msg.isError
                        ? 'bg-rose-50 dark:bg-rose-500/12 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-bl-sm'
                        : 'bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/85 text-slate-800 dark:text-slate-100 rounded-bl-sm surface-card'
                  }`}
                >
                  {isUser && msg.viaVoice && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-white/80 mb-1">
                      <Mic className="w-3 h-3" />
                      Voice
                    </span>
                  )}
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {msg.isError && (
                    <div className="mt-2.5 pt-2 border-t border-rose-200/60 dark:border-rose-500/20 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onEditDraft({
                            type: 'expense',
                            amount: 0,
                            title: '',
                            category: 'food',
                            accountId: mainAccountId,
                            date: getTodayISO(),
                          })
                        }
                        className="h-8 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span>Add Manually</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Parsed Draft / Saved Transaction Cards */}
                {msg.drafts && msg.drafts.length > 0 && (
                  <div className="space-y-2.5 w-full">
                    {pendingDraftsCount > 1 && (
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {pendingDraftsCount} entries ready to save
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSaveAllDrafts(msg.id)}
                          className="h-8 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save All ({pendingDraftsCount})</span>
                        </button>
                      </div>
                    )}

                    {msg.drafts.map((draft) => {
                      const catMeta = getTransactionCategoryMeta(draft.category);
                      const fromAcc = accountNames.get(draft.accountId) ?? 'Account';
                      const toAcc = draft.toAccountId
                        ? accountNames.get(draft.toAccountId) ?? 'Account'
                        : '';
                      const isIncome = draft.type === 'income';
                      const isTransfer = draft.type === 'transfer';

                      return (
                        <div
                          key={draft.id}
                          className={`rounded-2xl bg-white dark:bg-[#14181F] border p-3.5 surface-card transition-opacity ${
                            draft.status === 'discarded'
                              ? 'opacity-50 border-slate-200/60 dark:border-slate-800/60'
                              : draft.status === 'saved'
                                ? 'border-emerald-300/80 dark:border-emerald-500/40'
                                : 'border-slate-200/85 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <CategoryBadge
                                emoji={catMeta.emoji}
                                iconBg={catMeta.iconBg}
                                size="md"
                              />
                              <div className="min-w-0">
                                <p className="text-[14px] font-bold text-slate-900 dark:text-white truncate">
                                  {draft.title}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                  <span
                                    className={`font-semibold ${
                                      isIncome
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : isTransfer
                                          ? 'text-sky-600 dark:text-sky-400'
                                          : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                  >
                                    {isIncome ? 'Income' : isTransfer ? 'Transfer' : 'Expense'}
                                  </span>
                                  <span> · </span>
                                  <span>{catMeta.label}</span>
                                  <span> · </span>
                                  <span>{formatDisplayDate(draft.date)}</span>
                                </p>
                              </div>
                            </div>

                            <p
                              className={`font-display text-[17px] font-bold tabular-nums shrink-0 ${
                                isIncome
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : isTransfer
                                    ? 'text-sky-600 dark:text-sky-400'
                                    : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {isIncome ? '+' : isTransfer ? '' : '-'}
                              {formatCurrency(draft.amount, currency)}
                            </p>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="truncate">
                              {isTransfer ? `${fromAcc} → ${toAcc}` : `Account: ${fromAcc}`}
                              {draft.note ? ` · ${draft.note}` : ''}
                            </span>

                            {draft.status === 'saved' && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Saved
                              </span>
                            )}
                            {draft.status === 'discarded' && (
                              <span className="text-xs font-medium text-slate-400">
                                Removed
                              </span>
                            )}
                          </div>

                          {draft.status === 'saved' && draft.savedTransactionId && (
                            <div className="mt-2.5 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onEditSavedTransaction(draft.savedTransactionId!)}
                                className="h-8 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1218] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUndoSaved(msg.id, draft.id, draft.savedTransactionId!)
                                }
                                className="h-8 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Undo</span>
                              </button>
                            </div>
                          )}

                          {draft.status === 'pending' && (
                            <div className="mt-3 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveSingleDraft(msg.id, draft.id)}
                                className="flex-1 min-h-[40px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
                              >
                                <Check className="w-4 h-4" strokeWidth={2.4} />
                                <span>
                                  {isIncome
                                    ? 'Save Income'
                                    : isTransfer
                                      ? 'Save Transfer'
                                      : 'Save Expense'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onEditDraft(draft)}
                                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1218] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDiscardDraft(msg.id, draft.id)}
                                aria-label="Discard entry"
                                className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 px-1 tabular-nums">
                  {formatChatTime(msg.createdAt)}
                </span>
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-lg hero-card text-white flex items-center justify-center shrink-0 shadow-xs">
              <Bot className="w-3.5 h-3.5" strokeWidth={2.3} />
            </div>
            <div className="rounded-2xl rounded-bl-sm bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/85 px-4 py-3 flex items-center gap-2 surface-card">
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-aura-typing-1" />
                <span className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-aura-typing-2" />
                <span className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-aura-typing-3" />
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {copy.thinking}...
              </span>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Mic Error Banner */}
      {micError && (
        <div
          role="alert"
          className="shrink-0 mb-2 rounded-2xl bg-rose-50 dark:bg-rose-500/12 border border-rose-200 dark:border-rose-500/30 px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{micError}</span>
          </span>
          <button
            type="button"
            onClick={() => setMicError(null)}
            className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sleek Pinned Bottom Chat Composer */}
      <form
        onSubmit={handleTextSubmit}
        className="shrink-0 rounded-[26px] bg-white dark:bg-[#14181F] border border-slate-200/85 dark:border-slate-800 p-1.5 pl-4 surface-card flex items-center gap-2 shadow-sm"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={copy.placeholder}
          disabled={isSending}
          className="flex-1 min-w-0 h-11 bg-transparent text-[14px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
        />

        {inputText.trim() ? (
          <button
            type="submit"
            disabled={isSending}
            aria-label="Send message"
            className="w-11 h-11 rounded-full hero-card text-white flex items-center justify-center shrink-0 active:scale-92 transition-transform cursor-pointer disabled:opacity-50 shadow-sm"
          >
            <Send className="w-[18px] h-[18px]" strokeWidth={2.2} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startRecording()}
            disabled={isSending}
            aria-label="Speak with Aura Voice Assistant"
            className="w-11 h-11 rounded-full hero-card text-white flex items-center justify-center shrink-0 active:scale-92 transition-transform cursor-pointer disabled:opacity-50 shadow-sm"
          >
            <Mic className="w-5 h-5" strokeWidth={2.3} />
          </button>
        )}
      </form>

      {/* Full-Screen Aura Voice Overlay */}
      {isRecording &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] bg-[#070B14]/90 backdrop-blur-2xl flex flex-col items-center justify-between px-6 py-8 pt-safe pb-safe animate-fade-in overflow-hidden select-none"
            role="dialog"
            aria-modal="true"
            aria-label="Voice assistant listening"
          >
            {/* Ambient bottom aurora glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-[-20%] -bottom-28 h-[340px] rounded-full blur-3xl opacity-55 transition-transform duration-150"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(20,184,166,0.55) 0%, rgba(99,102,241,0.42) 45%, rgba(236,72,153,0.18) 72%, transparent 100%)',
                transform: `scale(${0.92 + micLevel * 0.45})`,
              }}
            />

            {/* Top Header */}
            <div className="relative z-10 w-full max-w-md flex items-center justify-between">
              <div className="flex items-center gap-2 text-white/90">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-semibold tracking-wide">
                  {copy.listeningTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() => stopRecording(true)}
                aria-label="Cancel voice input"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/18 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Center Glowing Aura Orb + Transcript */}
            <div className="relative z-10 flex flex-col items-center justify-center flex-1 w-full max-w-lg text-center px-2">
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center mb-8">
                {/* Expanding sonar rings */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute w-40 h-40 rounded-full border border-teal-300/45 animate-aura-ring-1"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute w-40 h-40 rounded-full border border-indigo-300/40 animate-aura-ring-2"
                />

                {/* Reactive Aura Scale Wrapper */}
                <div
                  className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center transition-transform duration-100 ease-out"
                  style={{ transform: `scale(${orbScale})` }}
                >
                  {/* Outer wide soft aura */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-4 rounded-full blur-2xl opacity-75 animate-aura-spin"
                    style={{
                      background:
                        'conic-gradient(from 0deg, #14b8a6, #38bdf8, #6366f1, #ec4899, #14b8a6)',
                    }}
                  />

                  {/* Secondary counter-rotating plasma layer */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 rounded-full blur-lg opacity-85 animate-aura-spin-reverse"
                    style={{
                      background:
                        'conic-gradient(from 140deg, rgba(45,212,191,0.95), rgba(59,130,246,0.9), rgba(168,85,247,0.95), rgba(244,114,182,0.85), rgba(45,212,191,0.95))',
                    }}
                  />

                  {/* Liquid breathing core */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 rounded-full animate-aura-breathe shadow-[0_0_50px_rgba(45,212,191,0.55),inset_0_0_30px_rgba(255,255,255,0.45)]"
                    style={{
                      background:
                        'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.92) 0%, rgba(153,246,228,0.85) 26%, rgba(56,189,248,0.75) 54%, rgba(99,102,241,0.88) 78%, rgba(15,23,42,0.95) 100%)',
                    }}
                  />

                  {/* Crisp rotating inner ring highlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 rounded-full border border-white/45 animate-aura-spin-fast"
                    style={{
                      background:
                        'radial-gradient(circle at 70% 75%, rgba(236,72,153,0.45), transparent 55%)',
                    }}
                  />

                  {/* Center Mic Glyph */}
                  <div className="relative z-10 w-16 h-16 rounded-full bg-slate-950/35 backdrop-blur-md border border-white/35 flex items-center justify-center shadow-lg">
                    <Mic className="w-7 h-7 text-white drop-shadow" strokeWidth={2.2} />
                  </div>
                </div>
              </div>

              {/* Reactive Sound Wave Bars */}
              <div
                className="flex items-center justify-center gap-1.5 h-10 mb-6"
                aria-hidden="true"
              >
                {waveWeights.map((weight, idx) => {
                  const scaleY = Math.max(0.2, Math.min(1, 0.2 + micLevel * weight * 1.15));
                  return (
                    <span
                      key={idx}
                      className="w-1.5 h-9 rounded-full origin-center transition-transform duration-75"
                      style={{
                        transform: `scaleY(${scaleY})`,
                        background:
                          'linear-gradient(180deg, #5eead4 0%, #38bdf8 50%, #a78bfa 100%)',
                      }}
                    />
                  );
                })}
              </div>

              {/* Live Spoken Transcript */}
              <p
                className={`font-display text-xl sm:text-2xl font-semibold leading-snug tracking-tight max-w-md min-h-[3.5rem] transition-colors ${
                  liveTranscript ? 'text-white' : 'text-white/60'
                }`}
              >
                {liveTranscript || copy.listeningHint}
              </p>
            </div>

            {/* Bottom Action Controls */}
            <div className="relative z-10 w-full max-w-sm flex items-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => stopRecording(true)}
                className="h-12 px-5 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-sm font-semibold active:scale-95 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => stopRecording(false)}
                className="flex-1 h-12 px-6 rounded-2xl bg-white text-slate-950 hover:bg-teal-50 text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_30px_-8px_rgba(45,212,191,0.5)] active:scale-95 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" strokeWidth={2.4} />
                <span>Send Now</span>
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
