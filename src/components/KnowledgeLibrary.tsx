import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Search,
  XCircle,
} from 'lucide-react';
import {
  KNOWLEDGE_ARTICLES,
  KNOWLEDGE_CATEGORIES,
} from '../data/knowledgeBase';
import { KnowledgeArticle, KnowledgeCategory } from '../types/circuit';
import { soundEngine } from '../utils/sound';
import bannerImg from '../assets/images/knowledge_physics_banner_1797940649076.jpg';

const BANNER_IMG = bannerImg;

interface KnowledgeLibraryProps {
  initialArticleId?: string | null;
  masteredIds: string[];
  onMasterArticle: (articleId: string) => void;
  onJumpToLevel: (levelId: number) => void;
  onOpenSandbox: () => void;
}

export const KnowledgeLibrary: React.FC<KnowledgeLibraryProps> = ({
  initialArticleId,
  masteredIds,
  onMasterArticle,
  onJumpToLevel,
  onOpenSandbox,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'全部' | KnowledgeCategory>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeId, setActiveId] = useState<string>(
    initialArticleId && KNOWLEDGE_ARTICLES.some((a) => a.id === initialArticleId)
      ? initialArticleId
      : KNOWLEDGE_ARTICLES[0].id
  );
  const [mobileShowReader, setMobileShowReader] = useState<boolean>(
    !!(initialArticleId && KNOWLEDGE_ARTICLES.some((a) => a.id === initialArticleId))
  );
  const [bannerFailed, setBannerFailed] = useState(false);

  // Per-article quiz interaction state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    if (
      initialArticleId &&
      KNOWLEDGE_ARTICLES.some((a) => a.id === initialArticleId)
    ) {
      setActiveId(initialArticleId);
      setSelectedCategory('全部');
      setSearchQuery('');
      setMobileShowReader(true);
    }
  }, [initialArticleId]);

  // Reset quiz UI when switching articles
  useEffect(() => {
    setSelectedOption(null);
    setQuizSubmitted(false);
  }, [activeId]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KNOWLEDGE_ARTICLES.filter((art) => {
      const catMatch =
        selectedCategory === '全部' || art.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.englishTitle.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.corePrinciples.some((p) => p.toLowerCase().includes(q)) ||
        art.analogy.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const activeArticle: KnowledgeArticle =
    KNOWLEDGE_ARTICLES.find((a) => a.id === activeId) ??
    filteredArticles[0] ??
    KNOWLEDGE_ARTICLES[0];

  const isMastered = masteredIds.includes(activeArticle.id);

  const handleQuizSubmit = () => {
    if (selectedOption === null) return;
    setQuizSubmitted(true);
    if (selectedOption === activeArticle.quiz.correctIndex) {
      soundEngine.playSuccess();
      if (!isMastered) {
        onMasterArticle(activeArticle.id);
      }
    } else {
      soundEngine.playError();
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-6 space-y-6">
      {/* Editorial Knowledge Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 min-h-[160px] sm:min-h-[190px] flex items-end">
        {!bannerFailed && (
          <img
            src={BANNER_IMG}
            alt="串聯與並聯電學原理圖解橫幅"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/20" />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-300 mb-1.5">
              建構主義物理資料庫 · 共 {KNOWLEDGE_ARTICLES.length} 篇核心主題
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              電學原理與迷思探究百科
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 mt-1.5 max-w-2xl leading-relaxed">
              每篇主題皆結合生活比喻、常見迷思澄清、動手探究任務與即時概念小測驗。完成概念檢核可獲得 +25 知識探索分。
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs text-slate-300">概念掌握進度</div>
            <div className="text-2xl font-bold font-mono-tech text-white">
              {masteredIds.length} / {KNOWLEDGE_ARTICLES.length}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Filter Controls (Hidden on mobile when reading full article) */}
      <section
        className={`${
          mobileShowReader ? 'hidden lg:flex' : 'flex'
        } flex-col md:flex-row md:items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto no-scrollbar">
          {KNOWLEDGE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋歐姆定律、串聯、短路..."
            aria-label="搜尋學習資料庫"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
        </div>
      </section>

      {/* Master-Detail Knowledge Layout (Drill-down on mobile, side-by-side on desktop) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Article Directory List */}
        <aside
          className={`${
            mobileShowReader ? 'hidden lg:block' : 'block'
          } lg:col-span-4 rounded-2xl border border-slate-200 bg-white overflow-hidden`}
        >
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              主題目錄（{filteredArticles.length}）
            </span>
            <span className="lg:hidden text-[11px] text-slate-400">
              點擊閱讀全文
            </span>
          </div>
          {filteredArticles.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              找不到符合「{searchQuery}」的電學主題，請嘗試其他關鍵字。
            </div>
          ) : (
            <div className="divide-y divide-slate-100 lg:max-h-[720px] lg:overflow-y-auto">
              {filteredArticles.map((art) => {
                const isSelected = art.id === activeArticle.id;
                const done = masteredIds.includes(art.id);
                return (
                  <button
                    key={art.id}
                    onClick={() => {
                      setActiveId(art.id);
                      setMobileShowReader(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full min-h-[60px] text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 text-blue-950'
                        : 'bg-white text-slate-800 hover:bg-slate-50 active:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500 mb-0.5 truncate">
                        {art.category} · {art.englishTitle}
                      </div>
                      <div
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-blue-800' : 'text-slate-900'
                        }`}
                      >
                        {art.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {done && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          aria-label="已掌握概念"
                        />
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400 lg:hidden" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Detailed Constructivist Reader */}
        <article
          className={`${
            mobileShowReader ? 'block' : 'hidden lg:block'
          } lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-7 space-y-6`}
        >
          {/* Mobile Back to Directory Bar */}
          <div className="lg:hidden -mt-1 -mx-1 pb-2 border-b border-slate-100">
            <button
              onClick={() => setMobileShowReader(false)}
              className="min-h-[44px] inline-flex items-center gap-1 rounded-xl px-2 text-sm font-semibold text-blue-700 active:bg-blue-50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              返回全部主題目錄（{KNOWLEDGE_ARTICLES.length} 篇）
            </button>
          </div>
          {/* Article Header */}
          <div className="border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
              <span>
                {activeArticle.category} · {activeArticle.englishTitle}
              </span>
              {isMastered ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  已建構概念（+25 分）
                </span>
              ) : (
                <span className="text-slate-400">完成下方測驗可解鎖概念掌握</span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2.5">
              {activeArticle.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {activeArticle.summary}
            </p>
          </div>

          {/* Core Formula Box (if applicable) */}
          {activeArticle.formula && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold text-slate-500 mb-1.5">
                核心物理公式
              </div>
              <div className="text-base sm:text-lg font-semibold font-mono-tech text-blue-900 break-words">
                {activeArticle.formula}
              </div>
              {activeArticle.formulaNote && (
                <div className="text-xs text-slate-600 mt-1.5">
                  {activeArticle.formulaNote}
                </div>
              )}
            </div>
          )}

          {/* Real-World Analogy */}
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-600" />
              {activeArticle.analogyTitle}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {activeArticle.analogy}
            </p>
          </div>

          {/* Key Principles */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">關鍵物理重點</h3>
            <ul className="space-y-2 text-sm text-slate-700 leading-relaxed list-disc pl-5">
              {activeArticle.corePrinciples.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          </div>

          {/* Constructivist Misconception Buster */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900">
              常見迷思澄清（概念衝突與重建）
            </div>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              <span className="font-semibold text-red-700">常見誤解：</span>
              {activeArticle.misconception.myth}
            </p>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              <span className="font-semibold text-emerald-800">物理真相：</span>
              {activeArticle.misconception.truth}
            </p>
          </div>

          {/* Hands-on Constructivist Inquiry Prompt */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-blue-900">動手實作探究任務</div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {activeArticle.inquiryTask}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeArticle.relatedLevelId && (
                <button
                  onClick={() => onJumpToLevel(activeArticle.relatedLevelId!)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  前往第 {activeArticle.relatedLevelId} 關
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={onOpenSandbox}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                實驗室
              </button>
            </div>
          </div>

          {/* Interactive Concept Check Quiz */}
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-700" />
                隨堂概念檢核
              </h3>
              <span className="text-xs text-slate-500">
                {isMastered ? '已完成檢核' : '答對可獲得 +25 分'}
              </span>
            </div>

            <p className="text-sm font-medium text-slate-800">
              {activeArticle.quiz.question}
            </p>

            <div className="space-y-2">
              {activeArticle.quiz.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isCorrect = idx === activeArticle.quiz.correctIndex;
                let style =
                  'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50';
                if (quizSubmitted) {
                  if (isCorrect) {
                    style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                  } else if (isPicked && !isCorrect) {
                    style = 'border-red-400 bg-red-50 text-red-950';
                  }
                } else if (isPicked) {
                  style = 'border-blue-600 bg-blue-50 text-blue-950 font-medium';
                }

                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedOption(idx);
                      setQuizSubmitted(false);
                    }}
                    className={`w-full text-left rounded-lg border px-4 py-2.5 text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${style}`}
                  >
                    <span>
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                    {quizSubmitted && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {quizSubmitted && isPicked && !isCorrect && (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={handleQuizSubmit}
                disabled={selectedOption === null}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                檢查答案
              </button>

              {quizSubmitted && (
                <div className="text-xs leading-relaxed text-slate-700 flex-1 min-w-[200px]">
                  <span
                    className={`font-bold mr-1.5 ${
                      selectedOption === activeArticle.quiz.correctIndex
                        ? 'text-emerald-700'
                        : 'text-red-700'
                    }`}
                  >
                    {selectedOption === activeArticle.quiz.correctIndex
                      ? '答對了！'
                      : '再想想看：'}
                  </span>
                  {activeArticle.quiz.explanation}
                </div>
              )}
            </div>
          </div>
        </article>
      </section>
    </div>
  );
};
