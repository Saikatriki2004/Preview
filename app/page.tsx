"use client";

import { useMemo, useState } from "react";

type OCRResult = {
  text: string;
  wordCount: number;
  method: string;
  pageCount: number;
};

type GeneratedSection = {
  name: string;
  order: number;
};

type Question = {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string;
  sectionName: string;
  sectionOrder: number;
};

type TestResult = {
  scorePercent: number;
  totalQuestions: number;
  correctCount: number;
  perSection: Array<{
    sectionName: string;
    sectionOrder: number;
    correctCount: number;
    totalQuestions: number;
    scorePercent: number;
  }>;
  timeTakenMinutes: number;
};

const SECTION_COUNTS = [
  { order: 1, count: 25 },
  { order: 2, count: 50 },
  { order: 3, count: 25 },
];

const SAMPLE_TEXT =
  "This syllabus covers communication fundamentals, computational thinking, data structures, and applied systems. Topics include language usage, grammar, reading comprehension, algorithms, complexity analysis, networks, operating systems, and security fundamentals.";

const SECTION_SEEDS = [
  "Language & Communication",
  "Domain Specific Knowledge",
  "General Test",
];

const buildSectionName = (order: number, seed: string) => {
  const roman = ["I", "II", "III"][order - 1] ?? `${order}`;
  return `Section ${roman}: ${seed}`;
};

const buildQuestionsForSection = (
  section: GeneratedSection,
  count: number,
  offset: number,
): Question[] => {
  return Array.from({ length: count }, (_, index) => {
    const questionNumber = offset + index + 1;
    const options = [
      "Option A",
      "Option B",
      "Option C",
      "Option D",
    ];
    return {
      id: `q-${section.order}-${questionNumber}`,
      text: `Question ${questionNumber}: Which statement best matches ${section.name}?`,
      options,
      correctAnswer: options[0],
      sectionName: section.name,
      sectionOrder: section.order,
    };
  });
};

const generateMockQuestions = (sections: GeneratedSection[]) => {
  let offset = 0;
  return sections.flatMap((section, index) => {
    const count = SECTION_COUNTS[index]?.count ?? 0;
    const questions = buildQuestionsForSection(section, count, offset);
    offset += count;
    return questions;
  });
};

const getScoreBadgeClass = (score: number) => {
  if (score >= 70) {
    return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
  }
  if (score >= 40) {
    return "bg-amber-500/15 text-amber-700 border-amber-500/30";
  }
  return "bg-rose-500/15 text-rose-700 border-rose-500/30";
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<"upload" | "tests">("upload");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [ocrProcessing, setOcrProcessing] = useState(false);
  const [showOcrText, setShowOcrText] = useState(false);
  const [cbtTestName, setCbtTestName] = useState("");
  const [cbtGenerating, setCbtGenerating] = useState(false);
  const [sections, setSections] = useState<GeneratedSection[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [candidateName, setCandidateName] = useState("");
  const [isTestStarted, setIsTestStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setUploadedFile(file);
    setOcrResult(null);
    setShowOcrText(false);
  };

  const handleRunOCR = () => {
    if (!uploadedFile) return;
    setOcrProcessing(true);
    setTimeout(() => {
      setOcrResult({
        text: SAMPLE_TEXT,
        wordCount: SAMPLE_TEXT.split(" ").length,
        method: "pdfplumber + pytesseract",
        pageCount: 3,
      });
      setOcrProcessing(false);
    }, 900);
  };

  const handleGenerateCBT = () => {
    if (!ocrResult || !cbtTestName.trim()) return;
    setCbtGenerating(true);
    setTimeout(() => {
      const generatedSections = SECTION_SEEDS.map((seed, index) => ({
        name: buildSectionName(index + 1, seed),
        order: index + 1,
      }));
      const generatedQuestions = generateMockQuestions(generatedSections);
      setSections(generatedSections);
      setQuestions(generatedQuestions);
      setActiveTab("tests");
      setCbtGenerating(false);
    }, 1200);
  };

  const handleStartTest = () => {
    if (!candidateName.trim() || questions.length === 0) return;
    setIsTestStarted(true);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setTestResult(null);
  };

  const handleSelectAnswer = (questionId: string, option: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSubmitTest = () => {
    const correctCount = questions.filter(
      (question) => answers[question.id] === question.correctAnswer,
    ).length;
    const scorePercent = totalQuestions
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;
    const perSection = sections.map((section) => {
      const sectionQuestions = questions.filter(
        (question) => question.sectionOrder === section.order,
      );
      const sectionCorrect = sectionQuestions.filter(
        (question) => answers[question.id] === question.correctAnswer,
      ).length;
      const sectionScore = sectionQuestions.length
        ? Math.round((sectionCorrect / sectionQuestions.length) * 100)
        : 0;
      return {
        sectionName: section.name,
        sectionOrder: section.order,
        correctCount: sectionCorrect,
        totalQuestions: sectionQuestions.length,
        scorePercent: sectionScore,
      };
    });
    setTestResult({
      scorePercent,
      totalQuestions,
      correctCount,
      perSection,
      timeTakenMinutes: 0,
    });
    setIsTestStarted(false);
  };

  const currentQuestion = questions[currentQuestionIndex];

  const sectionBadges = useMemo(() => {
    return sections.map((section) => (
      <span
        key={section.order}
        className="rounded-full bg-gradient-to-r from-purple-600 to-pink-500 px-3 py-1 text-xs font-semibold text-white"
      >
        {section.name}
      </span>
    ));
  }, [sections]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-6 focus:top-6 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-900"
      >
        Skip to main content
      </a>
      <main
        id="main-content"
        className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10"
      >
        <header className="flex flex-col gap-2">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-400">
            CBT Portal
          </p>
          <h1 className="text-3xl font-semibold">
            AI-powered Computer Based Test Portal
          </h1>
          <p className="text-slate-300">
            Upload a PDF syllabus, extract text with OCR, and generate a 100
            question test with sectioned breakdowns.
          </p>
        </header>

        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            aria-pressed={activeTab === "upload"}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              activeTab === "upload"
                ? "bg-white text-slate-900"
                : "bg-slate-800 text-slate-200"
            }`}
          >
            Upload & Generate
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tests")}
            aria-pressed={activeTab === "tests"}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              activeTab === "tests"
                ? "bg-white text-slate-900"
                : "bg-slate-800 text-slate-200"
            }`}
          >
            Tests
          </button>
        </div>

        {activeTab === "upload" && (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-3xl bg-slate-900/70 p-6 shadow-lg shadow-black/20">
              <h2 className="text-xl font-semibold">Upload PDF syllabus</h2>
              <p className="mt-2 text-sm text-slate-400">
                Drag & drop or select a PDF to extract text with OCR.
              </p>
              <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-dashed border-slate-700 p-6">
                <label htmlFor="pdf-upload" className="text-xs text-slate-400">
                  Select a PDF file for OCR
                </label>
                <input
                  id="pdf-upload"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  className="text-sm text-slate-300"
                />
                {uploadedFile && (
                  <div className="rounded-xl bg-slate-800/60 px-4 py-3 text-sm">
                    {uploadedFile.name}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleRunOCR}
                  disabled={!uploadedFile || ocrProcessing}
                  aria-busy={ocrProcessing}
                  className="w-full rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                >
                  {ocrProcessing ? "Processing OCR..." : "Run OCR Extraction"}
                </button>
                {ocrResult && (
                  <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-200">
                    <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                      <span>Method: {ocrResult.method}</span>
                      <span>Pages: {ocrResult.pageCount}</span>
                      <span>Words: {ocrResult.wordCount}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOcrText((prev) => !prev)}
                      aria-expanded={showOcrText}
                      className="mt-3 text-xs font-semibold text-indigo-300"
                    >
                      {showOcrText ? "Hide Extracted Text" : "Show Extracted Text"}
                    </button>
                    {showOcrText && (
                      <p className="mt-3 max-h-48 overflow-y-auto rounded-xl bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300">
                        {ocrResult.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900/70 p-6 shadow-lg shadow-black/20">
              <h2 className="text-xl font-semibold">Generate CBT test</h2>
              <p className="mt-2 text-sm text-slate-400">
                Generate exactly 100 questions in three sections (25 + 50 + 25).
              </p>
              <div className="mt-6 flex flex-col gap-4">
                <label
                  className="text-sm font-medium text-slate-200"
                  htmlFor="test-name"
                >
                  Test name
                </label>
                <input
                  id="test-name"
                  type="text"
                  value={cbtTestName}
                  onChange={(event) => setCbtTestName(event.target.value)}
                  placeholder="Enter test name"
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={handleGenerateCBT}
                  disabled={!ocrResult || !cbtTestName.trim() || cbtGenerating}
                  className="w-full rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                >
                  {cbtGenerating
                    ? "Generating 100 Questions..."
                    : "Generate CBT (100 Questions)"}
                </button>
                <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 text-xs text-slate-400">
                  <p className="font-semibold text-slate-200">
                    Generation steps
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    <li>Analyze OCR text and auto-generate 3 section titles.</li>
                    <li>Generate 100 MCQs across the three sections.</li>
                    <li>Save questions with section metadata.</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "tests" && (
          <div className="grid gap-6">
            {questions.length === 0 && (
              <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/60 p-10 text-center text-slate-400">
                No tests available at moment
              </div>
            )}

            {questions.length > 0 && (
              <div className="rounded-3xl bg-slate-900/70 p-6 shadow-lg shadow-black/20">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold">{cbtTestName}</h2>
                    <p className="text-sm text-slate-400">
                      Duration: 200 minutes · 100 questions
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">{sectionBadges}</div>
                </div>
                <div className="mt-6 grid gap-4 md:grid-cols-[2fr_1fr]">
                  <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                    <label
                      htmlFor="candidate-name"
                      className="text-sm font-semibold"
                    >
                      Candidate name
                    </label>
                    <input
                      id="candidate-name"
                      type="text"
                      value={candidateName}
                      onChange={(event) => setCandidateName(event.target.value)}
                      placeholder="Enter your full name"
                      className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={handleStartTest}
                      disabled={!candidateName.trim()}
                      className="mt-4 w-full rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                    >
                      Start Test
                    </button>
                  </div>
                  <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4 text-sm text-slate-300">
                    <p className="font-semibold text-white">Test overview</p>
                    <ul className="mt-2 space-y-2 text-xs">
                      <li>100 MCQs, 4 options each.</li>
                      <li>Section split: 25 / 50 / 25.</li>
                      <li>Timer: 200 minutes.</li>
                      <li>Section badges show AI-generated topics.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {isTestStarted && currentQuestion && (
              <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                <div className="rounded-3xl bg-slate-900/70 p-6 shadow-lg shadow-black/20">
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>
                      Question {currentQuestionIndex + 1} of {totalQuestions}
                    </span>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-200">
                      200:00 remaining
                    </span>
                  </div>
                  <div className="mt-4 inline-flex rounded-full bg-gradient-to-r from-purple-600 to-pink-500 px-3 py-1 text-xs font-semibold text-white">
                    {currentQuestion.sectionName}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">
                    {currentQuestion.text}
                  </h3>
                  <div className="mt-6 grid gap-3" role="radiogroup">
                    {currentQuestion.options.map((option) => {
                      const selected = answers[currentQuestion.id] === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() =>
                            handleSelectAnswer(currentQuestion.id, option)
                          }
                          aria-pressed={selected}
                          className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                            selected
                              ? "border-indigo-400 bg-indigo-500/20 text-white"
                              : "border-slate-700 bg-slate-950/60 text-slate-200 hover:border-slate-500"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentQuestionIndex((prev) =>
                          Math.max(prev - 1, 0),
                        )
                      }
                      disabled={currentQuestionIndex === 0}
                      className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentQuestionIndex((prev) =>
                          Math.min(prev + 1, totalQuestions - 1),
                        )
                      }
                      disabled={currentQuestionIndex === totalQuestions - 1}
                      className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
                <div className="rounded-3xl bg-slate-900/70 p-6 shadow-lg shadow-black/20">
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Progress</span>
                    <span>{answeredCount} answered</span>
                  </div>
                  <div
                    className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800"
                    role="progressbar"
                    aria-valuenow={answeredCount}
                    aria-valuemin={0}
                    aria-valuemax={totalQuestions}
                  >
                    <div
                      className="h-full bg-emerald-500"
                      style={{
                        width: `${totalQuestions ? (answeredCount / totalQuestions) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <div className="mt-6 grid grid-cols-5 gap-2 text-xs">
                    {questions.map((question, index) => {
                      const hasAnswer = Boolean(answers[question.id]);
                      return (
                        <button
                          key={question.id}
                          type="button"
                          onClick={() => setCurrentQuestionIndex(index)}
                          aria-label={`Go to question ${index + 1}`}
                          className={`rounded-lg px-2 py-2 text-center ${
                            index === currentQuestionIndex
                              ? "bg-indigo-500 text-white"
                              : hasAnswer
                                ? "bg-emerald-500/20 text-emerald-200"
                                : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmitTest}
                    className="mt-6 w-full rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400"
                  >
                    Submit Test
                  </button>
                </div>
              </div>
            )}

            {testResult && (
              <div className="rounded-3xl bg-slate-900/70 p-6 shadow-lg shadow-black/20">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-400">Overall score</p>
                    <h3 className="text-3xl font-semibold">
                      {testResult.scorePercent}%
                    </h3>
                    <p className="text-xs text-slate-400">
                      {testResult.correctCount} / {testResult.totalQuestions}{" "}
                      correct
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-4 py-2 text-xs font-semibold ${getScoreBadgeClass(
                      testResult.scorePercent,
                    )}`}
                  >
                    {testResult.scorePercent >= 70
                      ? "Excellent"
                      : testResult.scorePercent >= 40
                        ? "Good"
                        : "Needs Improvement"}
                  </span>
                </div>
                <div className="mt-6">
                  <h4 className="text-lg font-semibold">Section breakdown</h4>
                  <div className="mt-4 grid gap-3">
                    {testResult.perSection.map((section) => (
                      <div
                        key={section.sectionOrder}
                        className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-white">
                            {section.sectionName}
                          </span>
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getScoreBadgeClass(
                              section.scorePercent,
                            )}`}
                          >
                            {section.scorePercent}%
                          </span>
                        </div>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-emerald-500"
                            style={{
                              width: `${section.scorePercent}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
