import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

function resolvePort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  if (process.env.NODE_ENV === 'production') {
    return Number(process.env.PORT) || 3000;
  }
  return Number(process.env.DEFAULT_APP_PORT) || 3000;
}

const PORT = resolvePort();
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface AssistantAccountContext {
  id: string;
  name: string;
  type: string;
  balance: number;
}

interface AssistantCategoryContext {
  id: string;
  label: string;
}

interface AssistantHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

type AssistantLanguage = 'english' | 'hindi' | 'hinglish';

interface AssistantRequestBody {
  text?: string;
  language?: AssistantLanguage;
  audio?: {
    data: string;
    mimeType: string;
  };
  history?: AssistantHistoryTurn[];
  context?: {
    todayISO?: string;
    currency?: string;
    currencySymbol?: string;
    mainAccountId?: string;
    accounts?: AssistantAccountContext[];
    expenseCategories?: AssistantCategoryContext[];
    incomeCategories?: AssistantCategoryContext[];
    summary?: {
      todayTotal?: number;
      monthTotal?: number;
      monthIncome?: number;
      totalBalance?: number;
      topExpenseCategories?: Array<{ label: string; total: number }>;
    };
  };
}

interface ParsedDraft {
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  title: string;
  category: string;
  accountId: string;
  toAccountId?: string;
  date: string;
  note?: string;
}

function getYesterdayISO(todayISO: string): string {
  const parts = todayISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2] - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function parseTextOfflineFallback(
  text: string,
  accounts: Array<{ id: string; name: string; type?: string }>,
  mainAccountId: string,
  todayISO: string,
  yesterdayISO: string,
  language: string,
  expenseCategories: Array<{ id: string; label: string }>,
  incomeCategories: Array<{ id: string; label: string }>,
): { reply: string; drafts: ParsedDraft[] } | null {
  const expenseCatIds = new Set(expenseCategories.map((c) => c.id));
  const incomeCatIds = new Set(incomeCategories.map((c) => c.id));

  // Match target account
  const findAccount = (clause: string): string => {
    const cl = clause.toLowerCase();
    for (const a of accounts) {
      const name = a.name.toLowerCase();
      if (cl.includes(name)) return a.id;
    }
    if (cl.includes('cash')) {
      const acc = accounts.find((a) => a.type === 'cash' || a.name.toLowerCase().includes('cash'));
      if (acc) return acc.id;
    }
    if (cl.includes('bank')) {
      const acc = accounts.find((a) => a.type === 'bank' || a.name.toLowerCase().includes('bank'));
      if (acc) return acc.id;
    }
    if (cl.includes('upi') || cl.includes('gpay') || cl.includes('phonepe') || cl.includes('paytm')) {
      const acc = accounts.find((a) => a.type === 'upi' || a.name.toLowerCase().includes('upi'));
      if (acc) return acc.id;
    }
    return mainAccountId;
  };

  // Split into multiple clauses if 'aur' / 'and' / '+' / comma is used
  const rawClauses = text.split(/\s+(?:aur|and|\+)\s+|,\s*/i).map((s) => s.trim()).filter(Boolean);
  const clauses = rawClauses.length > 0 ? rawClauses : [text];
  const drafts: ParsedDraft[] = [];

  for (const clause of clauses) {
    const cl = clause.toLowerCase();

    // Determine date
    let date = todayISO;
    if (cl.includes('kal') || cl.includes('yesterday')) {
      date = yesterdayISO;
    }

    // Number extraction: digits, or '25k', or spoken Hindi numbers
    let amount = 0;
    const kMatch = clause.match(/(\d+(?:\.\d+)?)\s*k\b/i);
    const digitMatch = clause.match(/(?:rs\.?|inr|₹)?\s*(\d+(?:,\d+)*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees|rupaye|rupya|\/-)?/i);

    if (kMatch) {
      amount = Math.round(parseFloat(kMatch[1]) * 1000);
    } else if (digitMatch) {
      amount = parseFloat(digitMatch[1].replace(/,/g, ''));
    } else if (cl.includes('dhai sau') || cl.includes('dhai-sau')) {
      amount = 250;
    } else if (cl.includes('dedh sau') || cl.includes('dedh-sau')) {
      amount = 150;
    } else if (cl.includes('panch sau') || cl.includes('5 sau')) {
      amount = 500;
    } else if (cl.includes('char sau') || cl.includes('4 sau')) {
      amount = 400;
    } else if (cl.includes('teen sau') || cl.includes('3 sau')) {
      amount = 300;
    } else if (cl.includes('do sau') || cl.includes('2 sau')) {
      amount = 200;
    } else if (cl.includes('ek sau') || cl.includes('1 sau')) {
      amount = 100;
    } else if (cl.includes('ek hazaar') || cl.includes('1 hazaar') || cl.includes('hazar')) {
      amount = 1000;
    }

    if (!Number.isFinite(amount) || amount <= 0) continue;

    // Detect type
    let type: 'expense' | 'income' | 'transfer' = 'expense';
    if (/\b(salary|credit|credited|received|mila|aaye|aaya|bonus|cashback|refund|kamaye)\b/i.test(cl)) {
      type = 'income';
    } else if (/\b(transfer|bheja|bheje|sent|sent to|transfer to)\b/i.test(cl)) {
      type = 'transfer';
    }

    // Determine category and title
    let category = type === 'income' ? 'other_income' : 'other';
    let title = 'Expense';

    if (type === 'income') {
      if (/\bsalary\b/i.test(cl)) {
        category = 'salary';
        title = 'Salary';
      } else if (/\bbusiness|dukan|sales\b/i.test(cl)) {
        category = 'business';
        title = 'Business Income';
      } else if (/\bfreelance|project|client\b/i.test(cl)) {
        category = 'freelance';
        title = 'Freelance Work';
      } else if (/\bgift\b/i.test(cl)) {
        category = 'gift';
        title = 'Gift Received';
      } else if (/\brefund|cashback\b/i.test(cl)) {
        category = 'refund';
        title = 'Refund';
      } else if (/\binterest\b/i.test(cl)) {
        category = 'interest';
        title = 'Bank Interest';
      } else {
        title = 'Income';
      }
      if (!incomeCatIds.has(category)) category = 'other_income';
    } else if (type === 'transfer') {
      category = 'transfer';
      title = 'Transfer';
    } else {
      if (/\b(chai|tea|coffee)\b/i.test(cl)) {
        category = 'food';
        title = /\b(chai|tea)\b/i.test(cl) ? 'Chai' : 'Coffee';
      } else if (/\b(lunch|dinner|breakfast|khana|samosa|nashta|snacks|zomato|swiggy|burger|pizza|hotel|restaurant)\b/i.test(cl)) {
        category = 'food';
        title = 'Food';
      } else if (/\b(petrol|diesel|fuel|cng)\b/i.test(cl)) {
        category = 'fuel';
        title = 'Petrol / Fuel';
      } else if (/\b(sabzi|vegetable|fruits|rashan|ration|kirana|milk|doodh|grocery|groceries)\b/i.test(cl)) {
        category = 'groceries';
        title = 'Groceries';
      } else if (/\b(auto|cab|taxi|ola|uber|metro|bus|train|ticket|toll|travel)\b/i.test(cl)) {
        category = 'travel';
        title = 'Travel';
      } else if (/\b(recharge|jio|airtel|vi|phone bill)\b/i.test(cl)) {
        category = 'mobile_recharge';
        title = 'Mobile Recharge';
      } else if (/\b(bijli|electricity|light bill)\b/i.test(cl)) {
        category = 'electricity';
        title = 'Electricity Bill';
      } else if (/\b(wifi|broadband|fiber|internet)\b/i.test(cl)) {
        category = 'internet';
        title = 'Internet / Wi-Fi';
      } else if (/\b(cylinder|gas|lpg)\b/i.test(cl)) {
        category = 'gas';
        title = 'Gas Cylinder';
      } else if (/\b(rent|kiraya)\b/i.test(cl)) {
        category = 'rent';
        title = 'Rent';
      } else if (/\b(medicine|dawai|doctor|medical|hospital|clinic)\b/i.test(cl)) {
        category = 'health';
        title = 'Medical / Health';
      } else if (/\b(shopping|clothes|kapde|shoes|amazon|flipkart|myntra)\b/i.test(cl)) {
        category = 'shopping';
        title = 'Shopping';
      } else if (/\b(emi|loan|kist|installment)\b/i.test(cl)) {
        category = 'emi';
        title = 'EMI / Loan';
      } else if (/\b(car service|bike service|repair|puncture|mechanic)\b/i.test(cl)) {
        category = 'vehicle_service';
        title = 'Vehicle Repair';
      }
      if (!expenseCatIds.has(category)) category = 'other';
    }

    const accountId = findAccount(clause);
    drafts.push({
      type,
      amount,
      title,
      category,
      accountId,
      date,
      note: 'Auto-prepared by Smart Offline Engine',
    });
  }

  if (drafts.length === 0) return null;

  const total = drafts.reduce((sum, d) => sum + d.amount, 0);
  const titles = drafts.map((d) => d.title).join(', ');

  const reply =
    language === 'hindi'
      ? `स्मार्ट ऑफलाइन इंजन: ₹${total} (${titles}) की एंट्री तैयार कर दी गई है।`
      : language === 'hinglish'
        ? `Smart Offline Mode: ₹${total} (${titles}) ki entry prepare ho gayi hai.`
        : `Smart Offline Mode: Prepared entry of ₹${total} for ${titles}.`;

  return { reply, drafts };
}

const ASSISTANT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    heardText: {
      type: 'string',
      description: 'Clean transcript of what the user asked or said.',
    },
    reply: {
      type: 'string',
      description:
        'Short, helpful, natural reply in the same language style as the user (Hinglish, Hindi, or English).',
    },
    intent: {
      type: 'string',
      enum: ['create_transactions', 'need_clarification', 'answer_question'],
    },
    drafts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['expense', 'income', 'transfer'],
          },
          amount: {
            type: 'number',
            description: 'Positive numeric amount (> 0).',
          },
          title: {
            type: 'string',
            description: 'Short 1-4 word title for the entry (e.g., Lunch, Petrol, Salary).',
          },
          category: {
            type: 'string',
            description:
              'Exact category id from expenseCategories or incomeCategories, or "transfer" for transfers.',
          },
          accountId: {
            type: 'string',
            description: 'Exact account id from the user accounts list.',
          },
          toAccountId: {
            type: 'string',
            description: 'Destination account id for transfers, or empty string otherwise.',
          },
          date: {
            type: 'string',
            description: 'Local date formatted as YYYY-MM-DD.',
          },
          note: {
            type: 'string',
            description: 'Optional short note, or empty string.',
          },
        },
        required: ['type', 'amount', 'title', 'category', 'accountId', 'toAccountId', 'date', 'note'],
      },
    },
    followUpQuestion: {
      type: 'string',
      description: 'Clarification question if details like amount are missing, else empty string.',
    },
  },
  required: ['heardText', 'reply', 'intent', 'drafts', 'followUpQuestion'],
};

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '10mb' }));

  app.post('/api/assistant', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Gemini API key is not configured yet. Please check Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as AssistantRequestBody;
    const textInput = typeof body.text === 'string' ? body.text.trim() : '';
    const hasAudio =
      Boolean(body.audio?.data) &&
      typeof body.audio?.data === 'string' &&
      body.audio.data.length > 0;

    if (!textInput && !hasAudio) {
      res.status(400).json({
        error: 'Please speak or type a message for the assistant.',
      });
      return;
    }

    const rawToday = body.context?.todayISO;
    const todayISO: string = isIsoDate(rawToday)
      ? rawToday
      : new Date().toISOString().slice(0, 10);
    const yesterdayISO: string = getYesterdayISO(todayISO);
    const accounts = Array.isArray(body.context?.accounts) ? body.context.accounts : [];
    const expenseCategories = Array.isArray(body.context?.expenseCategories)
      ? body.context.expenseCategories
      : [];
    const incomeCategories = Array.isArray(body.context?.incomeCategories)
      ? body.context.incomeCategories
      : [];
    const rawMainAcc = body.context?.mainAccountId;
    const mainAccountId: string =
      typeof rawMainAcc === 'string' && accounts.some((a) => a.id === rawMainAcc)
        ? rawMainAcc
        : (accounts[0]?.id ?? 'default');
    const currencySymbol = body.context?.currencySymbol || '₹';
    const currency = body.context?.currency || 'INR';
    const summary = body.context?.summary ?? {};
    const language: AssistantLanguage =
      body.language === 'hindi' || body.language === 'hinglish' ? body.language : 'english';

    const languageRule =
      language === 'hindi'
        ? 'Respond strictly in polite, natural Hindi (Devanagari script) for "reply" and "followUpQuestion". Keep transaction "title" crisp (English or Hindi as appropriate).'
        : language === 'hinglish'
          ? 'Respond in clean, polite Hinglish (Roman script, e.g., "Food me ₹250 add kar diye hain.") for "reply" and "followUpQuestion". Keep transaction "title" crisp.'
          : 'Respond strictly in crisp, professional English for "reply" and "followUpQuestion" (e.g., "Saved ₹250 for Food from Cash.").';

    const historyLines = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
            (turn) =>
              turn &&
              (turn.role === 'user' || turn.role === 'assistant') &&
              typeof turn.text === 'string' &&
              turn.text.trim().length > 0,
          )
          .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text.trim()}`)
      : [];

    const systemInstruction = `You are the smart voice and text financial assistant inside the "My Expense" app.
You understand English, Hindi, and Hinglish seamlessly regardless of which reply language is selected.

LANGUAGE SETTING: ${language.toUpperCase()}
- ${languageRule}

CURRENT CONTEXT:
- Today's date: ${todayISO}
- Yesterday's date: ${yesterdayISO}
- Currency: ${currency} (${currencySymbol})
- Main/Default Account ID: "${mainAccountId}"
- User Accounts: ${JSON.stringify(accounts)}
- Valid Expense Categories: ${JSON.stringify(expenseCategories)}
- Valid Income Categories: ${JSON.stringify(incomeCategories)}
- Spending Summary: ${JSON.stringify(summary)}

TASK RULES:
1. Extract transaction entries whenever the user wants to add/save an expense, income, or transfer (including multiple entries in one sentence, e.g., "40 tea and 300 petrol").
2. Understand spoken Hindi/Hinglish numbers (e.g., "dedh sau"=150, "dhai sau"=250, "panch sau"=500, "ek hazaar"=1000, "2k"=2000) and dates ("aaj"/"today" -> "${todayISO}", "kal"/"yesterday" -> "${yesterdayISO}").
3. Always pick an EXACT "category" id from Valid Expense Categories (for expense), Valid Income Categories (for income), or "transfer" (for transfer). Never invent a category id.
4. Match "accountId" (and "toAccountId" for transfer) to the closest account in User Accounts. If the user does not mention an account, use "${mainAccountId}".
5. If a user asks to add a transaction WITHOUT a positive numeric amount (e.g., "Add a food expense today") OR asks for a transfer without a clear destination account (when >1 accounts exist), set intent="need_clarification", drafts=[], and ask a clear, short follow-up in the configured LANGUAGE SETTING. Combine context from recent conversation history across turns.
6. If the user asks a summary question (e.g., "How much did I spend this month?", "What is my balance?"), set intent="answer_question", drafts=[], and answer concisely using Spending Summary and User Accounts.
7. Keep "title" clean and professional (1-4 words max, e.g., "Lunch", "Petrol", "Monthly Salary", "Groceries"). Put any extra detail in "note".
8. Keep "reply" concise, professional, and direct (1-2 short sentences).`;

    const contextPrefix =
      historyLines.length > 0
        ? `Recent conversation:\n${historyLines.join('\n')}\n\nLatest user message:`
        : 'Latest user message:';

    const inputContent: Array<
      | { type: 'text'; text: string }
      | { type: 'audio'; data: string; mime_type: string }
    > = [];

    if (hasAudio && body.audio) {
      inputContent.push({
        type: 'audio',
        data: body.audio.data,
        mime_type: body.audio.mimeType || 'audio/webm',
      });
    }

    inputContent.push({
      type: 'text',
      text: textInput
        ? `${contextPrefix}\n${textInput}`
        : `${contextPrefix}\n[Listen carefully to the user voice audio above in Hindi, Hinglish, or English, transcribe it into heardText, and respond according to the rules.]`,
    });

    let rawText: string | undefined;

    const executeAiCall = async (modelName: string): Promise<string | undefined> => {
      const interaction = await ai.interactions.create({
        model: modelName,
        input: inputContent,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ASSISTANT_RESPONSE_SCHEMA,
        },
        store: false,
      });
      return interaction.output_text?.trim();
    };

    try {
      try {
        rawText = await executeAiCall('gemini-helium');
      } catch (firstErr: unknown) {
        const firstErrObj = firstErr as { status?: number; message?: string } | undefined;
        const isRateLimit =
          firstErrObj?.status === 429 ||
          String(firstErrObj?.message || '').toLowerCase().includes('429') ||
          String(firstErrObj?.message || '').toLowerCase().includes('rate limit') ||
          String(firstErrObj?.message || '').toLowerCase().includes('quota') ||
          String(firstErrObj?.message || '').toLowerCase().includes('resourceexhausted');

        if (isRateLimit) {
          console.warn('[/api/assistant] gemini-helium rate-limited, falling back to gemini-3.5-flash-lite...');
          try {
            rawText = await executeAiCall('gemini-3.5-flash-lite');
          } catch (secondErr: unknown) {
            console.warn('[/api/assistant] gemini-3.5-flash-lite also failed:', (secondErr as Error)?.message);
            if (textInput) {
              const offlineRes = parseTextOfflineFallback(
                textInput,
                accounts,
                mainAccountId,
                todayISO,
                yesterdayISO,
                language,
                expenseCategories,
                incomeCategories,
              );
              if (offlineRes && offlineRes.drafts.length > 0) {
                res.json({
                  heardText: textInput,
                  reply: offlineRes.reply,
                  intent: 'create_transactions',
                  drafts: offlineRes.drafts,
                  followUpQuestion: '',
                  rateLimited: true,
                });
                return;
              }
            }
            res.status(429).json({
              error:
                language === 'hindi'
                  ? 'AI असिस्टेंट की फ्री लिमिट पूरी हो गई है। कृपया मैन्युअल रूप से एंट्री जोड़ें।'
                  : language === 'hinglish'
                    ? 'AI Assistant ki daily free limit poori ho gayi hai. Kripya niche manual "+" se add karein.'
                    : 'AI Assistant daily limit reached. Please add the transaction manually.',
              rateLimited: true,
            });
            return;
          }
        } else {
          if (textInput) {
            const offlineRes = parseTextOfflineFallback(
              textInput,
              accounts,
              mainAccountId,
              todayISO,
              yesterdayISO,
              language,
              expenseCategories,
              incomeCategories,
            );
            if (offlineRes && offlineRes.drafts.length > 0) {
              res.json({
                heardText: textInput,
                reply: offlineRes.reply,
                intent: 'create_transactions',
                drafts: offlineRes.drafts,
                followUpQuestion: '',
                rateLimited: false,
              });
              return;
            }
          }
          throw firstErr;
        }
      }

      if (!rawText) {
        if (textInput) {
          const offlineRes = parseTextOfflineFallback(
            textInput,
            accounts,
            mainAccountId,
            todayISO,
            yesterdayISO,
            language,
            expenseCategories,
            incomeCategories,
          );
          if (offlineRes && offlineRes.drafts.length > 0) {
            res.json({
              heardText: textInput,
              reply: offlineRes.reply,
              intent: 'create_transactions',
              drafts: offlineRes.drafts,
              followUpQuestion: '',
              rateLimited: false,
            });
            return;
          }
        }
        res.status(502).json({
          error: 'Assistant did not return a response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        heardText?: string;
        reply?: string;
        intent?: 'create_transactions' | 'need_clarification' | 'answer_question';
        drafts?: Array<Record<string, unknown>>;
        followUpQuestion?: string;
      };

      const accountIds = new Set(accounts.map((a) => a.id));
      const expenseCatIds = new Set(expenseCategories.map((c) => c.id));
      const incomeCatIds = new Set(incomeCategories.map((c) => c.id));

      const cleanDrafts: ParsedDraft[] = [];
      if (Array.isArray(parsed.drafts)) {
        for (const rawDraft of parsed.drafts) {
          if (!rawDraft || typeof rawDraft !== 'object') continue;
          const type =
            rawDraft.type === 'income' || rawDraft.type === 'transfer' ? rawDraft.type : 'expense';
          const amountNum = Number(rawDraft.amount);
          if (!Number.isFinite(amountNum) || amountNum <= 0) continue;
          const amount = Math.round(amountNum * 100) / 100;

          const rawAccountId = typeof rawDraft.accountId === 'string' ? rawDraft.accountId : '';
          const accountId = accountIds.has(rawAccountId) ? rawAccountId : mainAccountId;

          let toAccountId: string | undefined;
          if (type === 'transfer') {
            const rawTo = typeof rawDraft.toAccountId === 'string' ? rawDraft.toAccountId : '';
            if (accountIds.has(rawTo) && rawTo !== accountId) {
              toAccountId = rawTo;
            } else {
              const alternate = accounts.find((a) => a.id !== accountId);
              toAccountId = alternate?.id;
            }
            if (!toAccountId) continue;
          }

          let category = typeof rawDraft.category === 'string' ? rawDraft.category : '';
          if (type === 'transfer') {
            category = 'transfer';
          } else if (type === 'income') {
            if (!incomeCatIds.has(category)) {
              category = incomeCatIds.has('other_income')
                ? 'other_income'
                : incomeCategories[0]?.id ?? 'other_income';
            }
          } else {
            if (!expenseCatIds.has(category)) {
              category = expenseCatIds.has('other')
                ? 'other'
                : expenseCategories[0]?.id ?? 'other';
            }
          }

          const titleRaw = typeof rawDraft.title === 'string' ? rawDraft.title.trim() : '';
          const catLabel =
            (type === 'income'
              ? incomeCategories.find((c) => c.id === category)?.label
              : expenseCategories.find((c) => c.id === category)?.label) ?? 'Entry';
          const title = (titleRaw || (type === 'transfer' ? 'Account Transfer' : catLabel)).slice(
            0,
            60,
          );
          const rawDate = rawDraft.date;
          const date: string = isIsoDate(rawDate) ? rawDate : todayISO;
          const note =
            typeof rawDraft.note === 'string' && rawDraft.note.trim()
              ? rawDraft.note.trim().slice(0, 140)
              : undefined;

          cleanDrafts.push({
            type,
            amount,
            title,
            category,
            accountId,
            toAccountId,
            date,
            note,
          });
        }
      }

      const intent =
        cleanDrafts.length > 0
          ? 'create_transactions'
          : parsed.intent === 'answer_question'
            ? 'answer_question'
            : 'need_clarification';

      const defaultReply =
        cleanDrafts.length > 0
          ? language === 'hindi'
            ? 'एंट्री तैयार हो गई है।'
            : language === 'hinglish'
              ? 'Entry ready hai.'
              : 'Your entry has been prepared.'
          : language === 'hindi'
            ? 'कृपया राशि और विवरण बताएं।'
            : language === 'hinglish'
              ? 'Kripya amount aur details batayein.'
              : 'Please share the amount and category details.';

      res.json({
        heardText:
          typeof parsed.heardText === 'string' && parsed.heardText.trim()
            ? parsed.heardText.trim()
            : textInput || 'Voice message',
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : defaultReply,
        intent,
        drafts: cleanDrafts,
        followUpQuestion:
          typeof parsed.followUpQuestion === 'string' ? parsed.followUpQuestion.trim() : '',
      });
    } catch (err: unknown) {
      console.error('[/api/assistant] error:', err);
      if (textInput) {
        const offlineRes = parseTextOfflineFallback(
          textInput,
          accounts,
          mainAccountId,
          todayISO,
          yesterdayISO,
          language,
          expenseCategories,
          incomeCategories,
        );
        if (offlineRes && offlineRes.drafts.length > 0) {
          res.json({
            heardText: textInput,
            reply: offlineRes.reply,
            intent: 'create_transactions',
            drafts: offlineRes.drafts,
            followUpQuestion: '',
            rateLimited: true,
          });
          return;
        }
      }

      const errObj = err as { status?: number; message?: string } | undefined;
      const isRateLimit =
        errObj?.status === 429 ||
        String(errObj?.message || '').toLowerCase().includes('429') ||
        String(errObj?.message || '').toLowerCase().includes('rate limit') ||
        String(errObj?.message || '').toLowerCase().includes('quota') ||
        String(errObj?.message || '').toLowerCase().includes('resourceexhausted');

      const message = isRateLimit
        ? language === 'hindi'
          ? 'AI असिस्टेंट की फ्री लिमिट पूरी हो गई है। कृपया मैन्युअल रूप से एंट्री जोड़ें।'
          : language === 'hinglish'
            ? 'AI Assistant ki daily free limit poori ho gayi hai. Kripya niche manual "+" se add karein.'
            : 'AI Assistant daily free limit reached. Please add the transaction manually.'
        : err instanceof Error && err.message
          ? err.message
          : 'Failed to process your request with Gemini AI.';

      res.status(isRateLimit ? 429 : 500).json({
        error: message,
        rateLimited: isRateLimit,
      });
    }
  });

  if (IS_PRODUCTION) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req: Request, res: Response) => {
      res
        .status(200)
        .set({
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
        })
        .end('export default function registerDevSW() {}\n');
    });
    app.get('/dev-sw.js', (_req: Request, res: Response) => {
      res
        .status(200)
        .set({
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
        })
        .end(`self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {}
    try {
      await self.registration.unregister();
    } catch {}
  })());
});
`);
    });
    app.use(vite.middlewares);
    app.get('*', async (req: Request, res: Response, next) => {
      try {
        const templatePath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`My Expense server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
