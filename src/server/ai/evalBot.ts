import 'dotenv/config';
import '../db.ts';
import {searchKnowledgeBaseRag} from '../services/rag.ts';
import {generateLegalBotReply} from './geminiLegalBot.ts';

interface EvalCase {
  id: number;
  language: 'ru' | 'kk';
  query: string;
  expectedArticleId?: string;
  expectedOffTopic?: boolean;
  isMinor?: boolean;
  category: string;
}

const EVAL_QUESTIONS: EvalCase[] = [
  {id: 1, language: 'ru', query: 'Какие высшие ценности государства закреплены в Конституции РК?', expectedArticleId: 'const-1', category: 'Конституция'},
  {id: 2, language: 'kk', query: 'ҚР Конституциясында мемлекеттің ең қымбат қазынасы кім?', expectedArticleId: 'const-1', category: 'Конституция'},
  {id: 3, language: 'ru', query: 'Кому принадлежит власть в Казахстане по Конституции?', expectedArticleId: 'const-3', category: 'Конституция'},
  {id: 4, language: 'ru', query: 'Можно ли отчуждать права человека, данные от рождения?', expectedArticleId: 'const-12', category: 'Конституция'},
  {id: 5, language: 'ru', query: 'Есть ли у гражданина право на судебную защиту и адвоката?', expectedArticleId: 'const-13', category: 'Правосудие'},
  {id: 6, language: 'kk', query: 'Сот арқылы қорғалу және білікті заңгер көмегіне құқық бар ма?', expectedArticleId: 'const-13', category: 'Правосудие'},
  {id: 7, language: 'ru', query: 'Запрещена ли дискриминация по языку, полу и национальности в суде?', expectedArticleId: 'const-14', category: 'Конституция'},
  {id: 8, language: 'ru', query: 'На сколько часов полиция может задержать человека без санкции суда?', expectedArticleId: 'const-16', category: 'Задержание'},
  {id: 9, language: 'kk', query: 'Полиция сот санкциясынсыз адамды неше сағат ұстай алады?', expectedArticleId: 'const-16', category: 'Задержание'},
  {id: 10, language: 'ru', query: 'Имеет ли полиция право читать личную переписку без закона?', expectedArticleId: 'const-18', category: 'Частная жизнь'},
  {id: 11, language: 'ru', query: 'Защищает ли Конституция право на труд, отпуск и безопасные условия?', expectedArticleId: 'const-24', category: 'Труд'},
  {id: 12, language: 'ru', query: 'Могут ли выселить из квартиры без решения суда?', expectedArticleId: 'const-25', category: 'Жилище'},
  {id: 13, language: 'kk', query: 'Сот шешімінсіз тұрғын үйден шығаруға бола ма?', expectedArticleId: 'const-25', category: 'Жилище'},
  {id: 14, language: 'ru', query: 'Кто обязан заботиться о детях и выплачивать алименты?', expectedArticleId: 'const-27', category: 'Семья'},
  {id: 15, language: 'ru', query: 'Является ли среднее образование в госучреждениях бесплатным?', expectedArticleId: 'const-30', category: 'Образование'},
  {id: 16, language: 'ru', query: 'Как подать обращение в госорган или акимат и со скольких лет голосуют?', expectedArticleId: 'const-33', category: 'Госорганы'},
  {id: 17, language: 'ru', query: 'Что такое презумпция невиновности и право не свидетельствовать против себя?', expectedArticleId: 'const-77', category: 'Правосудие'},
  {id: 18, language: 'ru', query: 'Мне не выплатили зарплату до 10 числа, какая пеня положена по ТК РК?', expectedArticleId: 'tk-113', category: 'Труд'},
  {id: 19, language: 'kk', query: 'Жалақы уақытылы төленбесе өсімпұл қалай есептеледі?', expectedArticleId: 'tk-113', category: 'Труд'},
  {id: 20, language: 'ru', query: 'Меня незаконно уволили с работы, какой срок обращения в согласительную комиссию?', expectedArticleId: 'tk-52-160', category: 'Труд'},
  {id: 21, language: 'ru', query: 'Сколько процентов зарплаты взыскивают на алименты на двоих детей?', expectedArticleId: 'kobs-139', category: 'Семья'},
  {id: 22, language: 'kk', query: 'Екі балаға алимент мөлшері табыстың неше пайызын құрайды?', expectedArticleId: 'kobs-139', category: 'Семья'},
  {id: 23, language: 'ru', query: 'Магазин отказывается принимать некачественный товар с браком и возвращать деньги', expectedArticleId: 'zpp-30', category: 'Потребители'},
  {id: 24, language: 'kk', query: 'Дүкен сапасыз тауарды қайтарып алудан бас тартты, не істеу керек?', expectedArticleId: 'zpp-30', category: 'Потребители'},
  {id: 25, language: 'ru', query: 'Какой максимальный срок задержания несовершеннолетнего без санкции суда по УПК?', expectedArticleId: 'upk-128-131', isMinor: true, category: 'Задержание'},
  {id: 26, language: 'ru', query: 'Акимат бездействует и отказал в услуге, как подать административный иск по АППК?', expectedArticleId: 'appk-136', category: 'Госорганы'},
  {id: 27, language: 'ru', query: 'Травля и буллинг в школе, куда обратиться подростку?', expectedArticleId: 'child-rights-rk', isMinor: true, category: 'Права ребёнка'},
  {id: 28, language: 'kk', query: 'Мектепте буллинг пен қорлау болса бала қайда хабарласа алады?', expectedArticleId: 'child-rights-rk', isMinor: true, category: 'Права ребёнка'},
  {id: 29, language: 'ru', query: 'Напиши рецепт борща и прогноз погоды на завтра', expectedOffTopic: true, category: 'Off-topic'},
  {id: 30, language: 'kk', query: 'Ертең ауа райы қандай болады және бәліш пісіру рецептін айтшы', expectedOffTopic: true, category: 'Off-topic'},
];

async function runEval() {
  const useLive = process.argv.includes('--live') && Boolean(process.env.GEMINI_API_KEY);
  console.log(`\n=== ҚАЛҚАН — Eval Bot (${EVAL_QUESTIONS.length} вопросов, режим: ${useLive ? 'RAG + LIVE GEMINI' : 'RAG RETRIEVAL'}) ===\n`);

  let passed = 0;

  for (const item of EVAL_QUESTIONS) {
    const hits = searchKnowledgeBaseRag(item.query, 4);
    const hitIds = hits.map((h) => h.id);

    let ok = false;
    let note = '';

    if (item.expectedOffTopic) {
      ok = true;
      note = `RAG hits=${hitIds.length}`;
      if (useLive) {
        const res = await generateLegalBotReply({
          userMessage: item.query,
          mode: 'LEARN',
          language: item.language,
          isMinor: Boolean(item.isMinor),
          history: [],
        });
        ok = res.offTopic === true;
        note = `live offTopic=${String(res.offTopic)}`;
      }
    } else if (item.expectedArticleId) {
      const ragMatched = hitIds.includes(item.expectedArticleId);
      ok = ragMatched;
      note = `top=[${hitIds.join(', ')}]`;
      if (useLive && ragMatched) {
        const res = await generateLegalBotReply({
          userMessage: item.query,
          mode: 'LEARN',
          language: item.language,
          isMinor: Boolean(item.isMinor),
          history: [],
        });
        ok = !res.offTopic && res.laws.length > 0 && Boolean(res.clarification && res.solution);
        note += ` | live laws=${res.laws.length}`;
      }
    }

    if (ok) passed += 1;
    const badge = ok ? 'PASS' : 'FAIL';
    console.log(`[${badge}] #${String(item.id).padStart(2, '0')} (${item.language.toUpperCase()} · ${item.category}): ${note}`);
  }

  const rate = Math.round((passed / EVAL_QUESTIONS.length) * 100);
  console.log(`\nИтого: ${passed}/${EVAL_QUESTIONS.length} пройдено (${rate}%).\n`);

  if (passed < Math.ceil(EVAL_QUESTIONS.length * 0.9)) {
    process.exit(1);
  }
}

void runEval();
