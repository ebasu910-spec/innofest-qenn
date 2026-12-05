import {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Plus, Trash2, Pencil, Check, X, MessageSquare} from 'lucide-react';
import type {ChatSessionData} from '../shared/types.ts';
import {useI18n} from '../context/I18nContext.tsx';
import {DRAWER_SPRING, INTERACTION_TRANSITION} from '../lib/motion.ts';
import {EmptyStateIllustration} from './EmptyStateIllustration.tsx';

interface ChatHistoryDrawerProps {
  open: boolean;
  sessions: ChatSessionData[];
  activeSessionId: string | null;
  onClose: () => void;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onRenameSession: (id: string, title: string) => Promise<void>;
  onDeleteSession: (id: string) => Promise<void>;
}

export function ChatHistoryDrawer({
  open,
  sessions,
  activeSessionId,
  onClose,
  onSelectSession,
  onNewChat,
  onRenameSession,
  onDeleteSession,
}: ChatHistoryDrawerProps) {
  const {language, t} = useI18n();
  const isKk = language === 'kk';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const commitRename = async (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed.length >= 2) {
      await onRenameSession(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex">
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={INTERACTION_TRANSITION}
            className="fixed inset-0 bg-[#14213D]/40 dark:bg-black/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            initial={{x: '-100%'}}
            animate={{x: 0}}
            exit={{x: '-100%'}}
            transition={DRAWER_SPRING}
            className="relative z-10 w-80 max-w-[85vw] bg-[#F7F8FA] dark:bg-[#0F1623] border-r border-[#14213D]/12 dark:border-white/12 h-full flex flex-col shadow-2xl"
          >
            <div className="p-4 border-b border-[#14213D]/10 dark:border-white/10 flex items-center justify-between gap-2">
              <h2 className="font-semibold text-base text-[#14213D] dark:text-[#F3F4F6]">{t.bot.historyBtn}</h2>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-[#14213D]/10 dark:hover:bg-white/10 text-[#14213D] dark:text-[#F3F4F6] cursor-pointer"
                aria-label={isKk ? 'Жабу' : 'Закрыть'}
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-3 border-b border-[#14213D]/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer transition-opacity"
              >
                <Plus className="w-4 h-4 text-[#F5B301] dark:text-[#0F1623]" strokeWidth={1.5} />
                <span>{t.bot.newChatBtn}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {sessions.length === 0 ? (
                <EmptyStateIllustration title={t.bot.noHistory} className="p-6" />
              ) : (
                sessions.map((s) => {
                  const isActive = s.id === activeSessionId;
                  const isEditing = editingId === s.id;
                  const dateLabel = new Date(s.updatedAt).toLocaleDateString(isKk ? 'kk-KZ' : 'ru-KZ', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  });
                  const modeLabel =
                    s.mode === 'LEARN'
                      ? t.bot.modeLearn
                      : s.mode === 'DEFEND'
                        ? t.bot.modeDefend
                        : t.bot.modeLawyerSearch;

                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-3 transition-colors ${
                        isActive
                          ? 'border-[#B8860B] bg-[#F5B301]/10'
                          : 'border-[#14213D]/10 dark:border-white/10 bg-white dark:bg-[#161F30] hover:border-[#14213D]/25 dark:hover:border-white/25'
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            placeholder={t.bot.renameTitle}
                            className="flex-1 px-2 py-1 text-sm border border-[#14213D]/20 dark:border-white/20 rounded-lg bg-white dark:bg-[#0F1623] text-[#14213D] dark:text-[#F3F4F6]"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => void commitRename(s.id)}
                            className="p-1.5 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 text-[#14213D]/60 dark:text-[#F3F4F6]/60 hover:bg-[#14213D]/5 dark:hover:bg-white/10 rounded cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSession(s.id);
                              onClose();
                            }}
                            className="flex-1 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5 text-xs text-[#1D4ED8] dark:text-[#93C5FD] font-semibold tabular-nums">
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                              <span>{dateLabel}</span>
                              <span>·</span>
                              <span>{modeLabel}</span>
                            </div>
                            <div className="mt-1 text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6] line-clamp-2">
                              {s.title}
                            </div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(s.id);
                                setEditValue(s.title);
                              }}
                              className="p-1.5 text-[#14213D]/60 dark:text-[#F3F4F6]/60 hover:text-[#14213D] dark:hover:text-white rounded cursor-pointer"
                              title={t.bot.renameTitle}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteSession(s.id)}
                              className="p-1.5 text-[#14213D]/60 dark:text-[#F3F4F6]/60 hover:text-red-700 dark:hover:text-red-400 rounded cursor-pointer"
                              title={t.bot.deleteChat}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
