import {useEffect, useMemo, useState} from 'react';
import {FileDown, FolderPlus, Lock, Search} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiDownloadFile, apiFetch} from '../lib/api.ts';
import {localizeDocumentType, localizeLegalCategory} from '../shared/categories.ts';
import {LEGAL_TEMPLATES, type LegalTemplateItem} from '../shared/templatesSeed.ts';
import type {AppRoute} from '../components/Header.tsx';
import {EmptyStateIllustration} from '../components/EmptyStateIllustration.tsx';

interface TemplatesPageProps {
  onNavigate: (path: AppRoute) => void;
}

export function TemplatesPage({onNavigate}: TemplatesPageProps) {
  const {language} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';
  const isMinor = Boolean(user?.isMinor);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [selected, setSelected] = useState<LegalTemplateItem>(LEGAL_TEMPLATES[0]);
  const [recipient, setRecipient] = useState(LEGAL_TEMPLATES[0].draft.recipient);
  const [sender, setSender] = useState(user ? `${user.lastName} ${user.firstName}, тел. ${user.phone}` : LEGAL_TEMPLATES[0].draft.sender);
  const [facts, setFacts] = useState(LEGAL_TEMPLATES[0].draft.facts);
  const [legalBasis, setLegalBasis] = useState(LEGAL_TEMPLATES[0].draft.legalBasis);
  const [requestText, setRequestText] = useState(LEGAL_TEMPLATES[0].draft.request);
  const [attachments, setAttachments] = useState(LEGAL_TEMPLATES[0].draft.attachments);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user && (!sender || sender === LEGAL_TEMPLATES[0].draft.sender)) {
      setSender(`${user.lastName} ${user.firstName}, ${isKk ? 'тел.' : 'тел.'} ${user.phone}`);
    }
  }, [user, isKk]);

  const categories = useMemo(() => {
    const set = new Set(LEGAL_TEMPLATES.map((item) => item.category));
    return ['ALL', ...Array.from(set)];
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LEGAL_TEMPLATES.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (!q) return true;
      return `${item.titleRu} ${item.titleKk} ${item.draft.legalBasis} ${item.category}`.toLowerCase().includes(q);
    });
  }, [search, catFilter]);

  const pickTemplate = (tpl: LegalTemplateItem) => {
    setSelected(tpl);
    setRecipient(tpl.draft.recipient);
    setFacts(tpl.draft.facts);
    setLegalBasis(tpl.draft.legalBasis);
    setRequestText(tpl.draft.request);
    setAttachments(tpl.draft.attachments);
    setStatusMsg(null);
    setErrMsg(null);
  };

  const lockedForMinor = isMinor && !selected.isParentSafe;

  const exportFile = async (format: 'pdf' | 'docx') => {
    if (lockedForMinor) {
      setErrMsg(isKk ? 'Кәмелетке толмағандарға тек ата-анаға өтініш қолжетімді' : 'Несовершеннолетним доступно только обращение к родителям');
      return;
    }
    setErrMsg(null);
    setBusy(true);
    try {
      await apiDownloadFile(
        '/api/documents/export-preview',
        {
          format,
          language,
          draft: {
            type: selected.draft.type,
            title: isKk ? selected.titleKk : selected.titleRu,
            recipient,
            sender,
            facts,
            legalBasis,
            request: requestText,
            attachments,
            isParentAppeal: Boolean(selected.isParentSafe),
          },
        },
        `${selected.id}.${format}`
      );
    } catch (err) {
      setErrMsg(
        err instanceof Error
          ? err.message
          : isKk
          ? 'Құжатты жүктеу қатесі'
          : 'Ошибка скачивания'
      );
    } finally {
      setBusy(false);
    }
  };

  const saveToMyCase = async () => {
    if (!user) {
      onNavigate('/auth');
      return;
    }
    if (lockedForMinor) {
      setErrMsg(
        isKk
          ? 'Кәмелетке толмағандарға тек ата-анаға өтініш сақталады'
          : 'Для пользователей младше 18 лет доступно сохранение только обращения к родителям',
      );
      return;
    }
    setErrMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await apiFetch('/api/documents', {
        method: 'POST',
        body: {
          type: selected.draft.type,
          title: isKk ? selected.titleKk : selected.titleRu,
          recipient,
          sender,
          facts,
          legalBasis,
          request: requestText,
          attachments,
          isParentAppeal: Boolean(selected.isParentSafe),
          category: selected.category,
        },
      });
      setStatusMsg(isKk ? 'Құжат «Менің ісім» бөліміне сақталды (+30 XP)!' : 'Документ сохранён в «Моё дело» (+30 XP в Паспорт)!');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
          {isKk ? '20 құқықтық құжат үлгісі' : 'Библиотека шаблонов документов (20)'}
        </h1>
        <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
          {isKk
            ? 'Үлгіні таңдаңыз, өрістерді өзіңізге бейімдеңіз және PDF / DOCX форматында жүктеп алыңыз.'
            : 'Выберите шаблон, заполните детали ситуации и скачайте готовый документ в PDF или Word (DOCX) с поддержкой кириллицы и казахских букв.'}
        </p>

        <div className="flex flex-wrap gap-3 items-center pt-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#14213D]/45 dark:text-white/45 absolute left-3 top-3.5" strokeWidth={1.5} />
            <input
              data-global-search="1"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isKk ? 'Үлгі атауы немесе заң бойынша іздеу...' : 'Поиск шаблона (претензия, иск, увольнение)...'}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2.5 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs font-semibold"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? (isKk ? 'Барлық санаттар' : 'Все категории') : localizeLegalCategory(c, isKk)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Template list */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <EmptyStateIllustration
              title={isKk ? 'Үлгілер табылмады' : 'Шаблоны не найдены'}
              description={
                isKk
                  ? 'Басқа кілт сөз енгізіңіз немесе санатты ауыстырыңыз.'
                  : 'Измените поисковый запрос или выберите другую категорию.'
              }
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCatFilter('ALL');
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                >
                  {isKk ? 'Іздеуді тазалау' : 'Сбросить поиск'}
                </button>
              }
            />
          ) : (
            filtered.map((tpl) => {
              const active = selected.id === tpl.id;
              const locked = isMinor && !tpl.isParentSafe;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => pickTemplate(tpl)}
                  className={`relative overflow-hidden group w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-[#14213D] dark:border-[#F5B301]'
                      : 'bg-white dark:bg-[#161F30] border-[#14213D]/10 dark:border-white/10 hover:border-[#B8860B]/60'
                  }`}
                >
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 top-2 bottom-2 w-[2px] rounded-r bg-[#B8860B] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold opacity-75">
                    <span>{localizeLegalCategory(tpl.category, isKk)}</span>
                    {locked && <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  </div>
                  <div className="font-bold text-sm mt-1">{isKk ? tpl.titleKk : tpl.titleRu}</div>
                </button>
              );
            })
          )}
        </div>

        {/* Interactive editor & export */}
        <div className="lg:col-span-7 bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase text-[#B8860B]">{localizeDocumentType(selected.draft.type, isKk)}</span>
            <h2 className="text-xl font-bold tracking-[-0.01em]">{isKk ? selected.titleKk : selected.titleRu}</h2>
          </div>

          {lockedForMinor && (
            <div className="p-3.5 rounded-xl bg-[#FFF7E6] dark:bg-amber-950/30 border border-[#F5D9A0] dark:border-amber-800/40 text-xs font-semibold text-amber-900 dark:text-amber-200">
              {isKk
                ? '18 жасқа дейін тек «Ата-анаға / заңды өкілге өтініш» үлгісін жүктеуге болады.'
                : 'Для пользователей младше 18 лет доступен только шаблон «Обращение к родителям / законным представителям».'}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold opacity-80">{isKk ? 'Кімге (Адресат)' : 'Кому (Получатель)'}</span>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold opacity-80">{isKk ? 'Кімнен (Өтініш беруші)' : 'От кого (Отправитель)'}</span>
              <input
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold opacity-80">{isKk ? 'Жағдай мән-жайы' : 'Обстоятельства дела (факты)'}</span>
            <textarea
              rows={3}
              value={facts}
              onChange={(e) => setFacts(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold opacity-80">{isKk ? 'Құқықтық негіздеме' : 'Правовое обоснование (нормы РК)'}</span>
            <textarea
              rows={2}
              value={legalBasis}
              onChange={(e) => setLegalBasis(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold opacity-80">{isKk ? 'Талап / Өтініш мәтіні' : 'Просительная часть'}</span>
            <textarea
              rows={3}
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold opacity-80">{isKk ? 'Қосымшалар' : 'Приложения'}</span>
            <input
              type="text"
              value={attachments}
              onChange={(e) => setAttachments(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>

          {errMsg && <p className="text-xs font-semibold text-red-600">{errMsg}</p>}
          {statusMsg && <p className="text-xs font-semibold text-emerald-600">{statusMsg}</p>}

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy || lockedForMinor}
              onClick={() => void exportFile('pdf')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <FileDown className="w-4 h-4" strokeWidth={1.5} />
              <span>{isKk ? 'PDF жүктеу' : 'Скачать PDF'}</span>
            </button>
            <button
              type="button"
              disabled={busy || lockedForMinor}
              onClick={() => void exportFile('docx')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <FileDown className="w-4 h-4" strokeWidth={1.5} />
              <span>{isKk ? 'DOCX жүктеу' : 'Скачать DOCX'}</span>
            </button>
            <button
              type="button"
              disabled={busy || lockedForMinor}
              onClick={() => void saveToMyCase()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <FolderPlus className="w-4 h-4" strokeWidth={1.5} />
              <span>{isKk ? '«Менің ісім» бөліміне сақтау' : 'Сохранить в «Моё дело»'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
