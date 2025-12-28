"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Sparkles, List, Clock, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import UploadTab from "@/components/UploadTab";
import TestsTab from "@/components/TestsTab";
import TestTakingView from "@/components/TestTakingView";
import { Toaster } from "@/components/ui/toaster";

export default function Home() {
  const [activeTab, setActiveTab] = useState("upload");
  const [activeTest, setActiveTest] = useState<string | null>(null);

  const handleTestGenerated = () => {
    setActiveTab("tests");
    toast.success("Test generated successfully! 🎉");
  };

  const handleStartTest = (testId: string) => {
    setActiveTest(testId);
  };

  const handleExitTest = () => {
    setActiveTest(null);
    setActiveTab("tests");
  };

  if (activeTest) {
    return (
      <>
        <TestTakingView testId={activeTest} onExit={handleExitTest} />
        <Toaster />
      </>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 dark:from-slate-950 dark:via-purple-950 dark:to-pink-950">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
              CBT Portal
            </h1>
            <p className="text-muted-foreground">
              Generate 100-question tests with AI-powered section organization
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="max-w-6xl mx-auto">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upload" className="flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Upload & Generate
              </TabsTrigger>
              <TabsTrigger value="tests" className="flex items-center gap-2">
                <List className="w-4 h-4" />
                Tests
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload">
              <UploadTab onTestGenerated={handleTestGenerated} />
            </TabsContent>

            <TabsContent value="tests">
              <TestsTab onStartTest={handleStartTest} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Toaster />
    </>
  );
}
