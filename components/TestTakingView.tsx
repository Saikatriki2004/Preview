"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  X,
  Loader2,
  Award,
} from "lucide-react";
import { toast } from "sonner";

interface Question {
  id: string;
  questionText: string;
  options: string[];
  sectionName: string;
  sectionOrder: number;
  order: number;
}

interface Test {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  duration: number;
  questions: Question[];
  createdAt: string;
}

interface Answer {
  questionId: string;
  selectedAnswer: number;
  sectionOrder: number;
}

interface SectionScore {
  sectionName: string;
  sectionOrder: number;
  correct: number;
  total: number;
  percentage: number;
}

interface TestTakingViewProps {
  testId: string;
  onExit: () => void;
}

export default function TestTakingView({ testId, onExit }: TestTakingViewProps) {
  const [test, setTest] = useState<Test | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, number>>(new Map());
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testCompleted, setTestCompleted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    fetchTest();
  }, [testId]);

  useEffect(() => {
    if (!test || testCompleted) return;

    setTimeRemaining(test.duration * 60);

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitTest(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [test, testCompleted]);

  const fetchTest = async () => {
    try {
      const response = await fetch(`/api/tests/${testId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch test");
      }
      const data = await response.json();
      setTest(data);
    } catch (error: any) {
      toast.error(error.message || "Failed to load test");
      onExit();
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (answerIndex: number) => {
    if (!test || testCompleted) return;
    
    const currentQuestion = test.questions[currentQuestionIndex];
    setAnswers(new Map(answers.set(currentQuestion.id, answerIndex)));
  };

  const handleNextQuestion = () => {
    if (test && currentQuestionIndex < test.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleQuestionJump = (index: number) => {
    setCurrentQuestionIndex(index);
  };

  const handleSubmitTest = async (autoSubmit = false) => {
    if (!test) return;

    if (!autoSubmit && answers.size < test.questions.length) {
      const confirmed = confirm(
        `You have answered ${answers.size} out of ${test.questions.length} questions. Are you sure you want to submit?`
      );
      if (!confirmed) return;
    }

    setIsSubmitting(true);
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);

    try {
      const submissionData: Answer[] = Array.from(answers.entries()).map(
        ([questionId, selectedAnswer]) => {
          const question = test.questions.find((q) => q.id === questionId);
          return {
            questionId,
            selectedAnswer,
            sectionOrder: question?.sectionOrder || 1,
          };
        }
      );

      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          testId: test.id,
          answers: submissionData,
          timeTaken,
          candidateName: "Test Taker",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit test");
      }

      const data = await response.json();
      setResult(data);
      setTestCompleted(true);
      
      if (autoSubmit) {
        toast.info("Time's up! Test submitted automatically.");
      } else {
        toast.success("Test submitted successfully!");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to submit test");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 70) return "text-emerald-600 dark:text-emerald-400";
    if (percentage >= 40) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreBadgeColor = (percentage: number) => {
    if (percentage >= 70)
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";
    if (percentage >= 40)
      return "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300";
    return "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-purple-950 dark:to-pink-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-purple-600" />
          <p className="text-muted-foreground">Loading test...</p>
        </div>
      </div>
    );
  }

  if (!test) {
    return null;
  }

  if (testCompleted && result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-purple-950 dark:to-pink-950 py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center">
                <Award className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-3xl mb-2">Test Completed!</CardTitle>
              <p className="text-muted-foreground">
                Here's how you performed
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center py-8">
                <div
                  className={`text-6xl font-bold mb-2 ${getScoreColor(
                    result.percentage
                  )}`}
                >
                  {result.percentage}%
                </div>
                <p className="text-lg text-muted-foreground">
                  {result.correctAnswers} out of {result.totalQuestions} correct
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Section Breakdown</h3>
                {result.sectionScores.map((section: SectionScore) => (
                  <Card
                    key={section.sectionOrder}
                    className="border-l-4"
                    style={{
                      borderLeftColor:
                        section.percentage >= 70
                          ? "#10b981"
                          : section.percentage >= 40
                          ? "#f59e0b"
                          : "#ef4444",
                    }}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-semibold">{section.sectionName}</p>
                          <p className="text-sm text-muted-foreground">
                            {section.correct} / {section.total} correct
                          </p>
                        </div>
                        <Badge className={getScoreBadgeColor(section.percentage)}>
                          {section.percentage}%
                        </Badge>
                      </div>
                      <Progress
                        value={section.percentage}
                        className="h-2"
                        style={{
                          backgroundColor:
                            section.percentage >= 70
                              ? "#d1fae5"
                              : section.percentage >= 40
                              ? "#fef3c7"
                              : "#fee2e2",
                        }}
                      />
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={onExit}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  Back to Tests
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];
  const selectedAnswer = answers.get(currentQuestion.id);
  const progress = ((currentQuestionIndex + 1) / test.questions.length) * 100;

  const questionsBySectionNumber = test.questions.reduce((acc, q) => {
    if (!acc[q.sectionOrder]) acc[q.sectionOrder] = [];
    acc[q.sectionOrder].push(q);
    return acc;
  }, {} as Record<number, Question[]>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-purple-950 dark:to-pink-950">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">{test.title}</h2>
              <p className="text-sm text-muted-foreground">
                Question {currentQuestionIndex + 1} of {test.questions.length}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                  timeRemaining < 300
                    ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300"
                    : "bg-muted"
                }`}
              >
                <Clock className="w-4 h-4" />
                <span className="font-mono font-semibold">
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={onExit}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <Progress value={progress} className="mt-4 h-2" />
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="mb-4">
                  <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
                    {currentQuestion.sectionName}
                  </Badge>
                </div>
                <CardTitle className="text-2xl">
                  {currentQuestionIndex + 1}. {currentQuestion.questionText}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentQuestion.options.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => handleAnswerSelect(index)}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      selectedAnswer === index
                        ? "border-purple-500 bg-purple-50 dark:bg-purple-950/20"
                        : "border-border hover:border-purple-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          selectedAnswer === index
                            ? "border-purple-500 bg-purple-500"
                            : "border-border"
                        }`}
                      >
                        {selectedAnswer === index && (
                          <CheckCircle2 className="w-4 h-4 text-white" />
                        )}
                      </div>
                      <span className="text-sm font-medium">
                        {String.fromCharCode(65 + index)}.
                      </span>
                      <span>{option}</span>
                    </div>
                  </button>
                ))}

                <div className="flex gap-4 pt-6">
                  <Button
                    variant="outline"
                    onClick={handlePreviousQuestion}
                    disabled={currentQuestionIndex === 0}
                  >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Previous
                  </Button>
                  {currentQuestionIndex === test.questions.length - 1 ? (
                    <Button
                      onClick={() => handleSubmitTest(false)}
                      disabled={isSubmitting}
                      className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Test"
                      )}
                    </Button>
                  ) : (
                    <Button onClick={handleNextQuestion} className="flex-1">
                      Next
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-lg">Question Navigator</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(questionsBySectionNumber)
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([sectionOrder, questions]) => (
                      <div key={sectionOrder}>
                        <p className="text-xs font-semibold text-muted-foreground mb-2">
                          Section {sectionOrder}
                        </p>
                        <div className="grid grid-cols-5 gap-2">
                          {questions.map((q) => {
                            const index = test.questions.findIndex(
                              (tq) => tq.id === q.id
                            );
                            const isAnswered = answers.has(q.id);
                            const isCurrent = index === currentQuestionIndex;

                            return (
                              <button
                                key={q.id}
                                onClick={() => handleQuestionJump(index)}
                                className={`aspect-square rounded-lg text-sm font-semibold transition-all ${
                                  isCurrent
                                    ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white"
                                    : isAnswered
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "bg-muted hover:bg-muted/80"
                                }`}
                              >
                                {index + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>

                <div className="mt-6 pt-6 border-t space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Answered:</span>
                    <span className="font-semibold">{answers.size}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Remaining:</span>
                    <span className="font-semibold">
                      {test.questions.length - answers.size}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
