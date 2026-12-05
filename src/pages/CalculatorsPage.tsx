import {useMemo, useState} from 'react';
import {AlertCircle, Calculator, CalendarClock, MessageSquare, Percent, Scale} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {
  calculateAlimonyKzt,
  calculateCourtFeeKzt,
  calculatePenaltyKzt,
  KZ_RATES_CONFIG,
} from '../shared/calculators.config.ts';
import type {AppRoute} from '../components/Header.tsx';

interface CalculatorsPageProps {
  onNavigate: (path: AppRoute) => void;
}

export function CalculatorsPage({onNavigate}: CalculatorsPageProps) {
  const {language} = useI18n();
  const isKk = language === 'kk';

  const [tab, setTab] = useState<'fee' | 'limitation' | 'alimony' | 'penalty'>('fee');

  // Court fee state
  const [claimType, setClaimType] = useState<
    'PROPERTY_INDIVIDUAL' | 'PROPERTY_LEGAL' | 'NON_PROPERTY' | 'DIVORCE' | 'ADMIN_INDIVIDUAL'
  >('PROPERTY_INDIVIDUAL');
  const [claimAmount, setClaimAmount] = useState(500000);
  const feeResult = useMemo(
    () => calculateCourtFeeKzt({claimKind: claimType, claimAmountKzt: claimAmount}),
    [claimType, claimAmount]
  );

  // Limitation period state
  const [disputeType, setDisputeType] = useState<'general' | 'labor_dismissal' | 'labor_pay' | 'consumer'>('general');
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const limitationDeadline = useMemo(() => {
    if (!startDate) return '—';
    const parts = startDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '—';
    const [y, m, d] = parts;
    const dt = new Date(y, m - 1, d);
    if (Number.isNaN(dt.getTime())) return '—';
    if (disputeType === 'labor_dismissal') dt.setMonth(dt.getMonth() + 1);
    else if (disputeType === 'labor_pay') dt.setFullYear(dt.getFullYear() + 1);
    else dt.setFullYear(dt.getFullYear() + 3);
    return dt.toLocaleDateString(isKk ? 'kk-KZ' : 'ru-KZ');
  }, [disputeType, startDate, isKk]);

  // Alimony state
  const [netIncome, setNetIncome] = useState(320000);
  const [childrenCount, setChildrenCount] = useState(1);
  const [employed, setEmployed] = useState(true);
  const alimonyResult = useMemo(
    () => calculateAlimonyKzt(employed ? netIncome : 385000, childrenCount),
    [netIncome, childrenCount, employed]
  );

  // Penalty state
  const [debtAmount, setDebtAmount] = useState(400000);
  const [delayDays, setDelayDays] = useState(45);
  const [contractRate, setContractRate] = useState(0.1);
  const [useNbRate, setUseNbRate] = useState(false);
  const penaltyResult = useMemo(
    () =>
      calculatePenaltyKzt({
        principalKzt: debtAmount,
        daysOverdue: delayDays,
        dailyRatePercent: useNbRate ? undefined : contractRate,
      }),
    [debtAmount, delayDays, contractRate, useNbRate]
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
          {isKk ? 'ҚР құқықтық калькуляторлары' : 'Правовые калькуляторы РК'}
        </h1>
        <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 tabular-nums">
          {isKk
            ? `АЕК (${KZ_RATES_CONFIG.year} ж.): ${KZ_RATES_CONFIG.mrpKzt.toLocaleString('kk-KZ')} ₸ · Жалақы төменгі мөлшері: ${KZ_RATES_CONFIG.mzpKzt.toLocaleString('kk-KZ')} ₸ · Базалық мөлшерлеме: ${KZ_RATES_CONFIG.nationalBankBaseRatePercent}%`
            : `Базовые показатели ${KZ_RATES_CONFIG.year} г.: 1 МРП = ${KZ_RATES_CONFIG.mrpKzt.toLocaleString('ru-RU')} ₸ · МЗП = ${KZ_RATES_CONFIG.mzpKzt.toLocaleString('ru-RU')} ₸ · Ставка НБ РК = ${KZ_RATES_CONFIG.nationalBankBaseRatePercent}%`}
        </p>
      </section>

      {/* Tabs */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {id: 'fee' as const, icon: Scale, label: isKk ? 'Мемлекеттік баж' : 'Госпошлина в суд'},
          {id: 'limitation' as const, icon: CalendarClock, label: isKk ? 'Талап қою мерзімі' : 'Срок давности'},
          {id: 'alimony' as const, icon: Calculator, label: isKk ? 'Алимент есебі' : 'Алименты'},
          {id: 'penalty' as const, icon: Percent, label: isKk ? 'Тұрақсыздық айыбы' : 'Неустойка / пеня'},
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`p-4 min-h-[44px] rounded-2xl border text-left flex items-center gap-2.5 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                active
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-[#14213D] dark:border-[#F5B301]'
                  : 'bg-white dark:bg-[#161F30] border-[#14213D]/10 dark:border-white/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* Calculator Panel */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 sm:p-8 space-y-6">
        {tab === 'fee' && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold tracking-[-0.01em]">{isKk ? 'Сотқа мемлекеттік баж есебі (ҚР СК 610-бабы)' : 'Расчёт госпошлины в суд (ст. 610 НК РК)'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <label className="space-y-1.5">
                <span className="font-semibold text-xs">{isKk ? 'Талап түрі' : 'Тип иска'}</span>
                <select
                  value={claimType}
                  onChange={(e) => setClaimType(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                >
                  <option value="PROPERTY_INDIVIDUAL">{isKk ? 'Жеке тұлға — мүліктік талап (1%)' : 'Физ. лицо — имущественный спор (1%)'}</option>
                  <option value="PROPERTY_LEGAL">{isKk ? 'Заңды тұлға — мүліктік талап (3%)' : 'Юр. лицо — имущественный спор (3%)'}</option>
                  <option value="NON_PROPERTY">{isKk ? 'Мүліктік емес талап (0.5 АЕК)' : 'Неимущественный иск (0.5 МРП)'}</option>
                  <option value="DIVORCE">{isKk ? 'Некені бұзу (0.3 АЕК)' : 'Расторжение брака (0.3 МРП)'}</option>
                  <option value="ADMIN_INDIVIDUAL">{isKk ? 'Әкімшілік талап (0.3 АЕК)' : 'Административный иск (0.3 МРП)'}</option>
                </select>
              </label>

              {(claimType === 'PROPERTY_INDIVIDUAL' || claimType === 'PROPERTY_LEGAL') && (
                <label className="space-y-1.5">
                  <span className="font-bold text-xs">{isKk ? 'Талап сомасы (₸)' : 'Цена иска (тенге)'}</span>
                  <input
                    type="number"
                    min={0}
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                  />
                </label>
              )}
            </div>
            <div className="p-5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10">
              <div className="text-xs font-bold text-[#B8860B] uppercase">{isKk ? 'Болжамды сома' : 'Ориентировочная госпошлина'}</div>
              <div className="text-3xl font-bold tracking-[-0.01em] mt-1 tabular-nums">{feeResult.feeKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-RU')} ₸</div>
              <div className="text-xs opacity-70 mt-1">{isKk ? feeResult.legalBasisKk : feeResult.legalBasisRu}</div>
            </div>
          </div>
        )}

        {tab === 'limitation' && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold tracking-[-0.01em]">{isKk ? 'Талап қою мерзімі (ҚР АК / ҚР ЕК)' : 'Срок исковой давности (ГК РК и ТК РК)'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Дау санаты' : 'Категория спора'}</span>
                <select
                  value={disputeType}
                  onChange={(e) => setDisputeType(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                >
                  <option value="general">{isKk ? 'Жалпы азаматтық мерзім (3 жыл)' : 'Общий гражданский срок (3 года)'}</option>
                  <option value="labor_dismissal">{isKk ? 'Жұмысқа қайта орналастыру (1 ай)' : 'Споры о восстановлении на работе (1 месяц)'}</option>
                  <option value="labor_pay">{isKk ? 'Еңбекақы және өзге еңбек даулары (1 жыл)' : 'Иные трудовые споры / зарплата (1 год)'}</option>
                  <option value="consumer">{isKk ? 'Тұтынушылар құқығы (3 жыл)' : 'Защита прав потребителей (3 года)'}</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Құқық бұзушылық белгілі болған күн' : 'Дата, когда вы узнали о нарушении'}</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                />
              </label>
            </div>
            <div className="p-5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10">
              <div className="text-xs font-bold text-[#B8860B] uppercase">{isKk ? 'Шекті күн (шамамен)' : 'Крайний срок подачи (ориентировочно)'}</div>
              <div className="text-3xl font-bold tracking-[-0.01em] mt-1 tabular-nums">{limitationDeadline}</div>
            </div>
          </div>
        )}

        {tab === 'alimony' && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold tracking-[-0.01em]">{isKk ? 'Алимент есебі (Неке және отбасы кодексі 139-бабы)' : 'Калькулятор алиментов (ст. 139 КоБС РК)'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Жұмыс мәртебесі' : 'Доход плательщика'}</span>
                <select
                  value={employed ? 'yes' : 'no'}
                  onChange={(e) => setEmployed(e.target.value === 'yes')}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                >
                  <option value="yes">{isKk ? 'Ресми табыс бар' : 'Есть официальный доход'}</option>
                  <option value="no">{isKk ? 'Ресми табысы жоқ (Орташа жалақы негізінде)' : 'Не работает (по СЗП БНС РК)'}</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Таза табыс (₸)' : 'Доход после налогов (₸)'}</span>
                <input
                  type="number"
                  min={0}
                  disabled={!employed}
                  value={netIncome}
                  onChange={(e) => setNetIncome(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] disabled:opacity-50 tabular-nums"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Балалар саны' : 'Количество детей'}</span>
                <select
                  value={childrenCount}
                  onChange={(e) => setChildrenCount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
                >
                  <option value={1}>1 (25% / 1/4)</option>
                  <option value={2}>2 (33.3% / 1/3)</option>
                  <option value={3}>3+ (50% / 1/2)</option>
                </select>
              </label>
            </div>
            <div className="p-5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10">
              <div className="text-xs font-bold text-[#B8860B] uppercase">{isKk ? 'Ай сайынғы алимент (шамамен)' : 'Ориентировочная сумма в месяц'}</div>
              <div className="text-3xl font-bold tracking-[-0.01em] mt-1 tabular-nums">
                {alimonyResult.amountKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-RU')} ₸ <span className="text-sm font-semibold opacity-70">({alimonyResult.shareLabel})</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'penalty' && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold tracking-[-0.01em]">{isKk ? 'Тұрақсыздық айыбы / Өсімпұл (ҚР АК 353-бабы)' : 'Неустойка и законная пеня (ст. 353 ГК РК)'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Борыш сомасы (₸)' : 'Сумма долга (₸)'}</span>
                <input
                  type="number"
                  min={0}
                  value={debtAmount}
                  onChange={(e) => setDebtAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Кешіктіру күндері' : 'Дней просрочки'}</span>
                <input
                  type="number"
                  min={0}
                  value={delayDays}
                  onChange={(e) => setDelayDays(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] tabular-nums"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-xs">{isKk ? 'Тәуліктік мөлшерлеме (%)' : 'Договорная ставка (% в день)'}</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  disabled={useNbRate}
                  value={contractRate}
                  onChange={(e) => setContractRate(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] disabled:opacity-50 tabular-nums"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={useNbRate} onChange={(e) => setUseNbRate(e.target.checked)} />
              <span>
                {isKk
                  ? `Шартта көрсетілмеген: ҚР ҰБ базалық мөлшерлемесімен (${KZ_RATES_CONFIG.nationalBankBaseRatePercent}%)`
                  : `Не указана в договоре: считать по базовой ставке НБ РК (${KZ_RATES_CONFIG.nationalBankBaseRatePercent}% годовых)`}
              </span>
            </label>
            <div className="p-5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10">
              <div className="text-xs font-bold text-[#B8860B] uppercase">{isKk ? 'Өсімпұл сомасы (шамамен)' : 'Итого неустойка (ориентировочно)'}</div>
              <div className="text-3xl font-bold tracking-[-0.01em] mt-1 tabular-nums">
                {penaltyResult.penaltyKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-RU')} ₸
              </div>
              <div className="text-xs opacity-70 mt-1">
                {isKk ? penaltyResult.usedAnnualOrDailyNoteKk : penaltyResult.usedAnnualOrDailyNote}
              </div>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs text-[#14213D]/70 dark:text-[#F3F4F6]/70">
            <AlertCircle className="w-4 h-4 text-[#B8860B] shrink-0" />
            <span>
              {isKk
                ? 'Есептеулер анықтамалық сипатта берілген. Нақты іс үшін заңгермен кеңесіңіз.'
                : 'Все расчёты носят ориентировочный справочный характер и зависят от обстоятельств дела.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/bot')}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{isKk ? 'ЖИ-ботпен тексеру' : 'Разобрать с ИИ-ботом'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
