import {useEffect, useState} from 'react';
import {useI18n} from '../context/I18nContext.tsx';

const KAZAKH_UPPER = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];
const KAZAKH_LOWER = ['ә', 'ғ', 'қ', 'ң', 'ө', 'ұ', 'ү', 'һ', 'і'];

const SAMPLE_WORDS = [
  'Қазақстан Республикасының Конституциясы',
  'ҚАЛҚАН · AI құқықтық көмекші · Әділет · Құқық',
  'Өтініш · Тұтынушы · Мемлекеттік қызмет',
  'Ұлттық заңнама · Үкімет · Іс жүргізу',
  'Байланыс · Жұмыс беруші · Қорғау',
];

const SIZES = [14, 24, 64] as const;

export function DevGlyphsPage() {
  const {language, setLanguage} = useI18n();
  const [computedSans, setComputedSans] = useState('');
  const [computedQuote, setComputedQuote] = useState('');

  useEffect(() => {
    try {
      const rootStyle = window.getComputedStyle(document.body);
      setComputedSans(rootStyle.fontFamily);
      const quote = document.querySelector('.font-quote');
      if (quote) {
        setComputedQuote(window.getComputedStyle(quote).fontFamily);
      }
    } catch {
      // ignore
    }
  }, [language]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14213D]/12 dark:border-white/12 pb-5">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#B8860B] tabular-nums">DEV ONLY · /dev/glyphs</div>
          <h1 className="text-3xl font-bold text-[#14213D] dark:text-[#F3F4F6]">
            Қазақ әріптері мен шрифт тексеруі · Проверка казахских глифов
          </h1>
          <p className="text-sm text-[#14213D]/70 dark:text-[#F3F4F6]/70">
            html[lang=&quot;{language}&quot;] · font-feature-settings: &quot;locl&quot; · Inter (cyrillic + cyrillic-ext, 400/600/700) + Noto Sans + PT Serif italic
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage('kk')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer min-h-[44px] ${
              language === 'kk'
                ? 'bg-[#14213D] text-white border-[#14213D] dark:bg-[#B8860B] dark:text-[#0F1623]'
                : 'border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30]'
            }`}
          >
            lang=&quot;kk&quot;
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ru')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer min-h-[44px] ${
              language === 'ru'
                ? 'bg-[#14213D] text-white border-[#14213D] dark:bg-[#B8860B] dark:text-[#0F1623]'
                : 'border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30]'
            }`}
          >
            lang=&quot;ru&quot;
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 shadow-[0_8px_30px_rgba(20,33,61,0.06)]">
        <div>
          <div className="text-[#B8860B] font-semibold">Computed UI &amp; Headings (Inter / Noto Sans):</div>
          <div className="mt-1 break-all opacity-80">{computedSans || 'Loading...'}</div>
        </div>
        <div>
          <div className="text-[#B8860B] font-semibold">Computed Hero Quote (PT Serif italic):</div>
          <div className="mt-1 break-all opacity-80 font-quote">{computedQuote || 'PT Serif, Georgia, serif'}</div>
        </div>
      </div>

      {/* Special Kazakh Letters Grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">9 казахских букв (14px, 24px, 64px · Regular 400, Semibold 600, Bold 700)</h2>
        {(['sans', 'serif'] as const).map((family) => (
          <div
            key={family}
            className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-6 shadow-[0_8px_30px_rgba(20,33,61,0.06)]"
          >
            <div className="text-xs font-semibold text-[#B8860B]">
              {family === 'sans' ? 'Inter + Noto Sans (Headings & Body)' : 'PT Serif Italic (Hero Quote)'}
            </div>
            {SIZES.map((size) => (
              <div key={size} className="space-y-3 border-t border-[#14213D]/10 dark:border-white/10 pt-4 first:border-t-0 first:pt-0">
                <div className="text-xs font-semibold text-[#14213D]/60 dark:text-[#F3F4F6]/60 tabular-nums">{size}px</div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] opacity-60 mb-1">Regular (400)</div>
                    <p
                      style={{
                        fontFamily: family === 'serif' ? 'var(--font-serif)' : 'var(--font-sans)',
                        fontStyle: family === 'serif' ? 'italic' : 'normal',
                        fontSize: `${size}px`,
                        fontWeight: 400,
                        lineHeight: 1.25,
                      }}
                      className="break-words"
                    >
                      {KAZAKH_UPPER.join(' ')} · {KAZAKH_LOWER.join(' ')}
                    </p>
                  </div>
                  <div>
                    <div className="text-[11px] opacity-60 mb-1">{family === 'sans' ? 'Bold (700)' : 'Regular Italic'}</div>
                    <p
                      style={{
                        fontFamily: family === 'serif' ? 'var(--font-serif)' : 'var(--font-sans)',
                        fontStyle: family === 'serif' ? 'italic' : 'normal',
                        fontSize: `${size}px`,
                        fontWeight: family === 'sans' ? 700 : 400,
                        lineHeight: 1.25,
                      }}
                      className="break-words"
                    >
                      {KAZAKH_UPPER.join(' ')} · {KAZAKH_LOWER.join(' ')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>

      {/* Real Legal Phrases */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Реальные фразы в интерфейсе</h2>
        <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-4 shadow-[0_8px_30px_rgba(20,33,61,0.06)]">
          {SAMPLE_WORDS.map((phrase, idx) => (
            <div key={idx} className="border-b border-[#14213D]/10 dark:border-white/10 last:border-b-0 pb-3 last:pb-0 space-y-1">
              <div className="text-2xl font-bold tracking-[-0.01em]">
                {phrase}
              </div>
              <div className="text-base leading-[1.6] opacity-85">
                {phrase}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
