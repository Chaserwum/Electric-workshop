import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Play,
  Star,
  Zap,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import { KNOWLEDGE_ARTICLES } from '../data/knowledgeBase';
import { PlayerProgress } from '../types/circuit';
import heroImg from '../assets/images/hero_circuit_workbench_1797940648835.jpg';

const HERO_IMG = heroImg;

interface LevelHubProps {
  progress: PlayerProgress;
  onStartLevel: (levelId: number) => void;
  onOpenSandbox: () => void;
  onOpenKnowledge: () => void;
}

export const LevelHub: React.FC<LevelHubProps> = ({
  progress,
  onStartLevel,
  onOpenSandbox,
  onOpenKnowledge,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const completedCount = Object.values(progress.levelRecords).filter(
    (r) => r.completed
  ).length;
  const totalStars = Object.values(progress.levelRecords).reduce(
    (sum, r) => sum + r.stars,
    0
  );
  const levelScoreSum = Object.values(progress.levelRecords).reduce(
    (sum, r) => sum + r.bestScore,
    0
  );
  const totalScore = levelScoreSum + progress.knowledgeScore;

  // Recommend the next uncompleted level (or Level 1)
  const nextLevel =
    LEVELS.find((lvl) => !progress.levelRecords[lvl.id]?.completed) ?? LEVELS[0];

  // Group levels by chapter while preserving order
  const chapters = Array.from(new Set(LEVELS.map((l) => l.chapter)));

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Hero 2-Column Split (Balanced Stretch) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-3">
              建構式物理電路模擬實驗 · 支援手機觸控與電腦操作
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight text-balance mb-3">
              親手拼湊真實電路，從動手實驗建構物理直覺
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              內建即時直流節點物理引擎，真實模擬串聯分壓、並聯分流、歐姆定律限流、電池極性與短路保險絲保護。每一次接線錯誤皆提供即時診斷與探究引導，帶你由淺入深掌握電學原理。
            </p>
          </div>

          <div className="mt-5 sm:mt-6 pt-4 sm:pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => onStartLevel(nextLevel.id)}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {completedCount === 0
                ? '開始第 1 關實驗'
                : completedCount < LEVELS.length
                  ? `繼續第 ${nextLevel.id} 關：${nextLevel.title}`
                  : '重溫第 1 關實驗'}
            </button>

            <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
              <button
                onClick={onOpenSandbox}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-slate-600" />
                自由實驗室
              </button>

              <button
                onClick={onOpenKnowledge}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50/60 sm:border-transparent sm:bg-transparent px-3 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                學習資料庫
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden relative min-h-[220px] lg:min-h-0">
          {!imgFailed ? (
            <img
              src={HERO_IMG}
              alt="物理電路實驗工作台插畫：展示發光燈泡、電阻、開關與電池組"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-slate-100 to-blue-50 text-slate-600">
              <Zap className="w-10 h-10 text-blue-700 mb-2" />
              <span className="text-sm font-semibold text-slate-800">電學工坊實驗台</span>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Full-Width Progress KPI Strip below Hero */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">累計學習總分</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {totalScore}
            <span className="text-xs font-normal text-slate-500 ml-1">分</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">實驗關卡進度</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {completedCount}
            <span className="text-sm font-normal text-slate-500 ml-1">
              / {LEVELS.length} 關
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">獲得星等評價</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {totalStars}
            <span className="text-sm font-normal text-slate-500 ml-1">
              / {LEVELS.length * 3} ★
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">知識庫概念建構</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {progress.masteredKnowledgeIds.length}
            <span className="text-sm font-normal text-slate-500 ml-1">
              / {KNOWLEDGE_ARTICLES.length} 項
            </span>
          </div>
        </div>
      </section>

      {/* Progressive Chapters & 10 Real-World Levels */}
      <section className="space-y-8">
        {chapters.map((chapter) => {
          const chapterLevels = LEVELS.filter((l) => l.chapter === chapter);
          return (
            <div key={chapter}>
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-2.5 mb-4">
                <h2 className="text-lg font-bold text-slate-900">{chapter}</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {chapterLevels.filter((l) => progress.levelRecords[l.id]?.completed).length}{' '}
                  / {chapterLevels.length} 已完成
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {chapterLevels.map((lvl) => {
                  const rec = progress.levelRecords[lvl.id];
                  const isCompleted = !!rec?.completed;
                  const isRecommended = nextLevel.id === lvl.id && !isCompleted;

                  return (
                    <button
                      key={lvl.id}
                      onClick={() => onStartLevel(lvl.id)}
                      className={`group text-left rounded-xl border p-5 transition-all flex flex-col justify-between cursor-pointer ${
                        isRecommended
                          ? 'border-blue-600 bg-white shadow-sm ring-2 ring-blue-600/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                          <span className="tabular-nums font-medium">
                            關卡 {String(lvl.id).padStart(2, '0')} · {lvl.difficulty}
                            {isRecommended ? ' · 建議挑戰' : ''}
                          </span>
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              已通過
                            </span>
                          ) : (
                            <span className="text-slate-400">未完成</span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors mb-1">
                          {lvl.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed mb-3">
                          {lvl.subtitle} — {lvl.realWorldContext}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= (rec?.stars ?? 0)
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                          {rec?.bestScore ? (
                            <span className="text-xs font-mono-tech text-slate-600">
                              {rec.bestScore} 分
                            </span>
                          ) : (
                            <span className="text-xs font-mono-tech text-slate-400">
                              基礎 {lvl.maxBaseScore} 分
                            </span>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                          {isCompleted ? '再次實驗' : '開始挑戰'}
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
