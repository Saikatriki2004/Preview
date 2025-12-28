"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, FileQuestion, Play, Loader2, Calendar } from "lucide-react";
import { toast } from "sonner";

interface Section {
  order: number;
  name: string;
  questionCount: number;
}

interface Test {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  duration: number;
  questionCount: number;
  submissionCount: number;
  sections: Section[];
  createdAt: string;
}

interface TestsTabProps {
  onStartTest: (testId: string) => void;
}

export default function TestsTab({ onStartTest }: TestsTabProps) {
  const [tests, setTests] = useState<Test[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTests();
  }, []);

  const fetchTests = async () => {
    try {
      const response = await fetch("/api/tests");
      if (!response.ok) {
        throw new Error("Failed to fetch tests");
      }
      const data = await response.json();
      setTests(data);
    } catch (error: any) {
      toast.error(error.message || "Failed to load tests");
    } finally {
      setIsLoading(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case "easy":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";
      case "hard":
        return "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300";
      default:
        return "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-purple-600" />
            <p className="text-muted-foreground">Loading tests...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (tests.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <FileQuestion className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No tests available</h3>
            <p className="text-muted-foreground mb-4">
              Upload a PDF and generate your first test
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {tests.map((test) => (
        <Card
          key={test.id}
          className="hover:shadow-lg transition-shadow border-l-4 border-l-purple-500"
        >
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="mb-2">{test.title}</CardTitle>
                <CardDescription>{test.description}</CardDescription>
              </div>
              <Badge className={getDifficultyColor(test.difficulty)}>
                {test.difficulty}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <FileQuestion className="w-4 h-4 text-muted-foreground" />
                  <span>{test.questionCount} Questions</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span>{test.duration} minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span>{new Date(test.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">
                    {test.submissionCount} submission{test.submissionCount !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              {test.sections.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Sections:</p>
                  <div className="space-y-1">
                    {test.sections.map((section) => (
                      <div
                        key={section.order}
                        className="flex items-center justify-between text-sm bg-muted rounded-lg px-3 py-2"
                      >
                        <span className="font-medium">{section.name}</span>
                        <Badge variant="secondary">
                          {section.questionCount} questions
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button
                onClick={() => onStartTest(test.id)}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <Play className="w-4 h-4 mr-2" />
                Start Test
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
