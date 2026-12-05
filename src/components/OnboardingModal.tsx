import {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowRight, Globe, MessageSquare, ShieldCheck, X} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch} from '../lib/api.ts';
import type {AppRoute} from './Header.tsx';
import {buttonTapProps, INTERACTION_TRANSITION, MOTION_EASE} from '../lib/motion.ts';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: AppRoute) => void;
}

export function OnboardingModal({open, onClose, onNavigate}: OnboardingModalProps) {
  const {language, setLanguage} = useI18n();
  const {user, refreshSession} = useAuth();
  const [step, setStep] = useState(0);
  const isKk = language === 'kk';

  const handleLangSwitch = async (next: 'ru' | 'kk') => {
    setLanguage(next);
    if (user) {
      try {
        await apiFetch('/api/auth/language', {
          method: 'PATCH',
          body: {language: next},
        });
        await refreshSession();
      } catch {
        // ignore
      }
    }
  };

  const finishOnboarding = (goTo?: AppRoute) => {
    setStep(0);
    onClose();
    if (goTo) onNavigate(goTo);
  };

  const steps = [
    {
      icon: Globe,
      title: isKk ? '«Қалқан» жобасына қош келдіңіз' : 'Добро пожаловать в «Қалқан»',
      body: isKk
        ? 'AI құқықтық көмекші қазақ және орыс тілдерінде толық жұмыс істейді. Тілді кез келген уақытта ауыстыруға болады.'
        : 'Правовой ИИ-помощник полностью работает на русском и казахском языках. Язык можно сменить в любой момент.',
    },
    {
      icon: MessageSquare,
      title: isKk ? 'ЖИ-көмекші не істей алады' : 'Что умеет ИИ-помощник',
      body: isKk
        ? 'Ол жағдайды нақтылайды, ҚР Конституциясы мен кодекстерінен баптарды табады және нақты қадамдарды ұсынады.'
        : 'Бот уточняет детали ситуации, подбирает статьи Конституции и кодексов РК и объясняет план действий простыми словами.',
    },
    {
      icon: ShieldCheck,
      title: isKk ? 'Құқықты қалай қорғауға болады' : 'Как защитить свои права',
      body: isKk
        ? 'Өтініш жобасын PDF немесе DOCX түрінде сақтаңыз, «Менің ісім» бөлімінде істі жүргізіңіз және қажет болса тексерілген заңгер таңдаңыз.'
        : 'Сохраняйте готовые заявления в PDF и DOCX в разделе «Моё дело» и при необходимости обращайтесь к проверенным юристам.',
    },
  ];

  const current = steps[step];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={INTERACTION_TRANSITION}
            className="fixed inset-0 bg-[#14213D]/45 dark:bg-black/65"
            onClick={() => finishOnboarding()}
            aria-hidden="true"
          />

          <motion.div
            initial={{opacity: 0, y: 16, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 8, scale: 0.98}}
            transition={{duration: 0.25, ease: MOTION_EASE}}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 rounded-2xl p-6 sm:p-7 shadow-[0_12px_40px_rgba(20,33,61,0.18)] space-y-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {steps.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === step
                        ? 'w-7 bg-[#B8860B]'
                        : 'w-2.5 bg-[#14213D]/15 dark:bg-white/20'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => finishOnboarding()}
                className="text-xs font-semibold text-[#14213D]/65 dark:text-[#F3F4F6]/65 hover:text-[#14213D] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isKk ? 'Өткізіп жіберу' : 'Пропустить'}</span>
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-[#F5B301]/12 text-[#B8860B] inline-flex items-center justify-center">
                <Icon className="w-5 h-5" strokeWidth={1.5} />
              </span>
              <h2 className="text-2xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">{current.title}</h2>
              <p className="text-base leading-[1.6] text-[#14213D]/75 dark:text-[#F3F4F6]/75">{current.body}</p>
            </div>

            {step === 0 && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handleLangSwitch('ru')}
                  className={`py-3 px-4 rounded-xl border text-sm font-semibold cursor-pointer transition-all min-h-[44px] ${
                    language === 'ru'
                      ? 'border-[#B8860B] ring-1 ring-[#B8860B] bg-[#F5B301]/10 text-[#14213D] dark:text-[#F3F4F6]'
                      : 'border-[#14213D]/15 dark:border-white/15'
                  }`}
                >
                  Русский язык
                </button>
                <button
                  type="button"
                  onClick={() => void handleLangSwitch('kk')}
                  className={`py-3 px-4 rounded-xl border text-sm font-semibold cursor-pointer transition-all min-h-[44px] ${
                    language === 'kk'
                      ? 'border-[#B8860B] ring-1 ring-[#B8860B] bg-[#F5B301]/10 text-[#14213D] dark:text-[#F3F4F6]'
                      : 'border-[#14213D]/15 dark:border-white/15'
                  }`}
                >
                  Қазақ тілі
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="text-sm font-semibold text-[#14213D]/70 dark:text-[#F3F4F6]/70 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
                >
                  {isKk ? 'Артқа' : 'Назад'}
                </button>
              ) : (
                <span />
              )}

              {step < steps.length - 1 ? (
                <motion.button
                  {...buttonTapProps}
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] text-sm font-semibold cursor-pointer min-h-[44px]"
                >
                  <span>{isKk ? 'Келесі' : 'Далее'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </motion.button>
              ) : (
                <motion.button
                  {...buttonTapProps}
                  type="button"
                  onClick={() => finishOnboarding('/bot')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B8860B] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
                >
                  <span>{isKk ? 'Ботпен бастау' : 'Перейти к ИИ-боту'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </motion.button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
