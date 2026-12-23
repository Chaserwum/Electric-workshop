/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  FlaskConical,
} from 'lucide-react';
import { LEVELS } from './data/levels';
import { AppView, DiagnosticType, PlayerProgress } from './types/circuit';
import { clearProgress, loadProgress, saveProgress } from './utils/storage';
import { LevelHub } from './components/LevelHub';
import { CircuitWorkbench } from './components/CircuitWorkbench';
import { KnowledgeLibrary } from './components/KnowledgeLibrary';
import { ScoreDashboard } from './components/ScoreDashboard';
import { GuideModal } from './components/GuideModal';

export default function App() {
  const [view, setView] = useState<AppView>('levels');
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [knowledgeTargetId, setKnowledgeTargetId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const currentLevel =
    LEVELS.find((l) => l.id === currentLevelId) ?? LEVELS[0];
  const currentLevelIndex = LEVELS.findIndex((l) => l.id === currentLevel.id);
  const hasNextLevel = currentLevelIndex < LEVELS.length - 1;

  const handleStartLevel = useCallback((levelId: number) => {
    setCurrentLevelId(levelId);
    setView('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenKnowledge = useCallback((articleId?: string) => {
    if (articleId) {
      setKnowledgeTargetId(articleId);
    }
    setView('knowledge');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLevelComplete = useCallback(
    (result: {
      levelId: number;
      score: number;
      stars: 1 | 2 | 3;
      attempts: number;
      hintsUsed: number;
      cellCount: number;
    }) => {
      setProgress((prev) => {
        const existing = prev.levelRecords[result.levelId];
        const isFirstCompletion = !existing?.completed;
        const firstTryIncrement =
          isFirstCompletion && result.attempts === 1 ? 1 : 0;

        return {
          ...prev,
          totalVerifications: prev.totalVerifications + 1,
          firstTryClears: prev.firstTryClears + firstTryIncrement,
          levelRecords: {
            ...prev.levelRecords,
            [result.levelId]: {
              completed: true,
              bestScore: Math.max(existing?.bestScore ?? 0, result.score),
              stars: Math.max(existing?.stars ?? 0, result.stars) as 0 | 1 | 2 | 3,
              attempts: (existing?.attempts ?? 0) + result.attempts,
              hintsUsed: Math.min(
                existing?.hintsUsed ?? result.hintsUsed,
                result.hintsUsed
              ),
              bestCellCount: existing?.bestCellCount
                ? Math.min(existing.bestCellCount, result.cellCount)
                : result.cellCount,
              completedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const handleRecordDiagnostic = useCallback((type: DiagnosticType) => {
    setProgress((prev) => {
      const nextMistakes = { ...prev.mistakeStats };
      if (type === 'SHORT_CIRCUIT') nextMistakes.shortCircuits += 1;
      else if (type === 'OPEN_CIRCUIT') nextMistakes.openCircuits += 1;
      else if (type === 'BULB_BURNOUT' || type === 'FUSE_BLOWN') {
        nextMistakes.overloads += 1;
      } else if (type === 'POLARITY_CONFLICT') {
        nextMistakes.polarityConflicts += 1;
      }
      return {
        ...prev,
        totalVerifications: prev.totalVerifications + 1,
        mistakeStats: nextMistakes,
      };
    });
  }, []);

  const handleMasterArticle = useCallback((articleId: string) => {
    setProgress((prev) => {
      if (prev.masteredKnowledgeIds.includes(articleId)) return prev;
      return {
        ...prev,
        masteredKnowledgeIds: [...prev.masteredKnowledgeIds, articleId],
        knowledgeScore: prev.knowledgeScore + 25,
      };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(clearProgress());
  }, []);

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ReactNode;
    isActive: boolean;
  }> = [
    {
      id: 'levels',
      label: '關卡挑戰',
      icon: <Compass className="w-4 h-4" />,
      isActive: view === 'levels' || view === 'play',
    },
    {
      id: 'sandbox',
      label: '自由實驗室',
      icon: <FlaskConical className="w-4 h-4" />,
      isActive: view === 'sandbox',
    },
    {
      id: 'knowledge',
      label: '學習資料庫',
      icon: <BookOpen className="w-4 h-4" />,
      isActive: view === 'knowledge',
    },
    {
      id: 'stats',
      label: '成績統計',
      icon: <BarChart3 className="w-4 h-4" />,
      isActive: view === 'stats',
    },
  ];

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col bg-[#F4F6F8] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 pt-safe border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-12 sm:h-14 max-w-[1360px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            onClick={() => setView('levels')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            電學工坊
          </button>

          {/* Zone 2: 4 clean single-line text navigation links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="主導覽"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  item.isActive
                    ? 'text-blue-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {item.isActive && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-blue-700" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => setGuideOpen(true)}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              操作指南
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (extra bottom padding on mobile for bottom nav bar + safe area) */}
      <main className="flex-1 pb-20 md:pb-8">
        {view === 'levels' && (
          <LevelHub
            progress={progress}
            onStartLevel={handleStartLevel}
            onOpenSandbox={() => setView('sandbox')}
            onOpenKnowledge={() => handleOpenKnowledge()}
          />
        )}

        {view === 'play' && (
          <CircuitWorkbench
            mode="level"
            level={currentLevel}
            hasNextLevel={hasNextLevel}
            onNextLevel={() => {
              if (hasNextLevel) {
                handleStartLevel(LEVELS[currentLevelIndex + 1].id);
              }
            }}
            onBackToLevels={() => setView('levels')}
            onOpenKnowledge={(kid) => handleOpenKnowledge(kid)}
            onLevelComplete={handleLevelComplete}
            onRecordDiagnostic={handleRecordDiagnostic}
          />
        )}

        {view === 'sandbox' && (
          <CircuitWorkbench
            mode="sandbox"
            level={null}
            hasNextLevel={false}
            onOpenKnowledge={(kid) => handleOpenKnowledge(kid)}
          />
        )}

        {view === 'knowledge' && (
          <KnowledgeLibrary
            initialArticleId={knowledgeTargetId}
            masteredIds={progress.masteredKnowledgeIds}
            onMasterArticle={handleMasterArticle}
            onJumpToLevel={handleStartLevel}
            onOpenSandbox={() => setView('sandbox')}
          />
        )}

        {view === 'stats' && (
          <ScoreDashboard
            progress={progress}
            onStartLevel={handleStartLevel}
            onOpenKnowledge={(kid) => handleOpenKnowledge(kid)}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Thumb-zone anchor with iOS safe-area support, within 15% sticky cap) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe"
        aria-label="行動版導覽"
      >
        <div className="grid grid-cols-4 h-[56px]">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setView(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:bg-slate-100 cursor-pointer ${
                item.isActive ? 'text-blue-700 font-semibold' : 'text-slate-500'
              }`}
            >
              {item.isActive && (
                <span className="absolute top-0 inset-x-5 h-0.5 rounded-full bg-blue-700" />
              )}
              {item.icon}
              <span className="whitespace-nowrap leading-none">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Subtle Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white py-4">
        <div className="mx-auto max-w-[1360px] px-6 flex items-center justify-between text-xs text-slate-500">
          <span>電學工坊 — 建構主義互動式物理電路教學遊戲</span>
          <span>支援串聯、並聯、混聯、歐姆定律與短路保護即時模擬</span>
        </div>
      </footer>

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
