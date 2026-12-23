import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  ChevronRight,
  RotateCcw,
  Star,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import { KNOWLEDGE_ARTICLES } from '../data/knowledgeBase';
import { PlayerProgress } from '../types/circuit';

interface ScoreDashboardProps {
  progress: PlayerProgress;
  onStartLevel: (levelId: number) => void;
  onOpenKnowledge: (knowledgeId: string) => void;
  onResetProgress: () => void;
}

export const ScoreDashboard: React.FC<ScoreDashboardProps> = ({
  progress,
  onStartLevel,
  onOpenKnowledge,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const completedLevels = LEVELS.filter(
    (l) => progress.levelRecords[l.id]?.completed
  );
  const levelScoreSum = Object.values(progress.levelRecords).reduce(
    (sum, r) => sum + r.bestScore,
    0
  );
  const totalScore = levelScoreSum + progress.knowledgeScore;
  const totalStars = Object.values(progress.levelRecords).reduce(
    (sum, r) => sum + r.stars,
    0
  );
  const maxStars = LEVELS.length * 3;
  const knowledgePct = Math.round(
    (progress.masteredKnowledgeIds.length / KNOWLEDGE_ARTICLES.length) * 100
  );

  // Rank title derived strictly from actual progress
  const rankTitle =
    completedLevels.length === LEVELS.length && totalStars >= 25
      ? '資深電路工程師'
      : completedLevels.length >= 6
        ? '進階電學實驗員'
        : completedLevels.length >= 2
          ? '初階迴路探索者'
          : '物理實驗見習生';

  const mistakeItems = [
    {
      label: '短路事件診斷',
      count: progress.mistakeStats.shortCircuits,
      knowledgeId: 'short-circuit-fuse',
      note: '電流找到零電阻捷徑繞過負載',
    },
    {
      label: '斷路未閉合',
      count: progress.mistakeStats.openCircuits,
      knowledgeId: 'closed-loop',
      note: '導線缺口或開關斷開導致無電流',
    },
    {
      label: '過載燒毀 / 保險絲熔斷',
      count: progress.mistakeStats.overloads,
      knowledgeId: 'ohms-law',
      note: '電流超過元件額定上限，需串聯限流電阻',
    },
    {
      label: '電池極性相抵',
      count: progress.mistakeStats.polarityConflicts,
      knowledgeId: 'battery-series-polarity',
      note: '多顆電池正負極反向串聯抵消電壓',
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-medium text-slate-500 mb-1">
            學習歷程與分數統計 · 本機自動儲存
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            成績統計與探究分析
          </h1>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-800">
          <Award className="w-4 h-4" />
          目前稱號：{rankTitle}
        </div>
      </div>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">綜合總分</div>
          <div className="text-2xl font-bold font-mono-tech text-blue-700">
            {totalScore}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            關卡 {levelScoreSum} 分 · 知識測驗 {progress.knowledgeScore} 分
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">關卡通關進度</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {completedLevels.length} / {LEVELS.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            首次驗證即通關：{progress.firstTryClears} 關
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">累計星等</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {totalStars} / {maxStars}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            達成率 {Math.round((totalStars / maxStars) * 100)}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500 mb-1">概念資料庫掌握</div>
          <div className="text-2xl font-bold font-mono-tech text-slate-900">
            {knowledgePct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            已掌握 {progress.masteredKnowledgeIds.length} /{' '}
            {KNOWLEDGE_ARTICLES.length} 個主題
          </div>
        </div>
      </section>

      {/* Constructivist Mistake Diagnostics (Learning from Errors!) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              探究錯誤類型統計（從嘗試錯誤中建構物理概念）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              每次觸發錯誤診斷都是修正迷思的契機，點擊右側可直接複習對應的物理原理。
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono-tech">
            總驗證次數：{progress.totalVerifications}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {mistakeItems.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-slate-800">
                    {item.label}
                  </span>
                  <span className="text-base font-bold font-mono-tech text-slate-900">
                    {item.count}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {item.note}
                </p>
              </div>
              <button
                onClick={() => onOpenKnowledge(item.knowledgeId)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline self-start cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                複習原理
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Per-Level Score Breakdown (Mobile Card Rows / Desktop Data Table) */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">各關卡成績明細</h2>
        </div>

        {/* Mobile Tap Rows (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {LEVELS.map((lvl) => {
            const rec = progress.levelRecords[lvl.id];
            return (
              <button
                key={lvl.id}
                onClick={() => onStartLevel(lvl.id)}
                className="w-full min-h-[68px] text-left px-4 py-3.5 flex items-center justify-between gap-3 active:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-mono-tech font-bold text-slate-500">
                      {String(lvl.id).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {lvl.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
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
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tech">
                      {rec?.completed ? `${rec.bestScore} 分 (${rec.bestCellCount}格)` : '尚未通關'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-3 px-4 font-semibold">關卡</th>
                <th className="py-3 px-4 font-semibold">物理主題</th>
                <th className="py-3 px-4 font-semibold">星等</th>
                <th className="py-3 px-4 font-semibold text-right">最高分</th>
                <th className="py-3 px-4 font-semibold text-right">最佳格數</th>
                <th className="py-3 px-4 font-semibold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {LEVELS.map((lvl) => {
                const rec = progress.levelRecords[lvl.id];
                return (
                  <tr
                    key={lvl.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-tech font-semibold text-slate-700 whitespace-nowrap">
                      {String(lvl.id).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {lvl.title}
                      </div>
                      <div className="text-xs text-slate-500">{lvl.subtitle}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= (rec?.stars ?? 0)
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tech font-semibold text-slate-900 whitespace-nowrap">
                      {rec?.completed ? `${rec.bestScore} 分` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tech text-slate-600 whitespace-nowrap">
                      {rec?.completed ? `${rec.bestCellCount} 格` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => onStartLevel(lvl.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {rec?.completed ? '再次挑戰' : '開始'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Safe Progress Reset Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-slate-900">
              重設學習進度
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              清除本機儲存的關卡星等、最高分與知識庫測驗紀錄，重新開始挑戰。
            </p>
          </div>
        </div>

        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            清除紀錄
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              取消
            </button>
            <button
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              確認全部重設
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
