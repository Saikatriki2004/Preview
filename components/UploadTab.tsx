"use client";

import { useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Sparkles, Copy, ChevronDown, ChevronUp, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

interface UploadTabProps {
  onTestGenerated: () => void;
}

export default function UploadTab({ onTestGenerated }: UploadTabProps) {
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [extractionMetadata, setExtractionMetadata] = useState<any>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showExtractedText, setShowExtractedText] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "application/pdf") {
        setFile(droppedFile);
        setExtractedText("");
        setExtractionMetadata(null);
      } else {
        toast.error("Please upload a PDF file");
      }
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === "application/pdf") {
        setFile(selectedFile);
        setExtractedText("");
        setExtractionMetadata(null);
      } else {
        toast.error("Please upload a PDF file");
      }
    }
  };

  const handleExtractText = async () => {
    if (!file) {
      toast.error("Please select a PDF file first");
      return;
    }

    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to extract text");
      }

      const data = await response.json();
      setExtractedText(data.text);
      setExtractionMetadata({
        method: data.method,
        pageCount: data.page_count,
        wordCount: data.word_count,
      });
      setShowExtractedText(true);
      toast.success("Text extracted successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to extract text");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleGenerateCBT = async () => {
    if (!extractedText) {
      toast.error("Please extract text first");
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate-cbt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          extractedText,
          title: file?.name.replace(".pdf", "") || "Generated Test",
          difficulty: "medium",
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to generate test");
      }

      const data = await response.json();
      toast.success(`Test "${data.test.title}" created with ${data.test.questionCount} questions!`);
      onTestGenerated();
    } catch (error: any) {
      toast.error(error.message || "Failed to generate test");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyText = () => {
    if (extractedText) {
      navigator.clipboard.writeText(extractedText);
      toast.success("Text copied to clipboard!");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload PDF
          </CardTitle>
          <CardDescription>
            Upload a PDF file (syllabus, exam paper, study material) to extract text and generate a CBT
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive
                ? "border-purple-500 bg-purple-50 dark:bg-purple-950/20"
                : "border-border hover:border-purple-400"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground mb-2">
              Drag and drop your PDF file here, or click to browse
            </p>
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
              id="file-upload"
            />
            <Button
              variant="outline"
              onClick={() => document.getElementById("file-upload")?.click()}
            >
              Browse Files
            </Button>
            {file && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            )}
          </div>

          {file && !extractedText && (
            <Button
              onClick={handleExtractText}
              disabled={isExtracting}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Extracting Text...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Extract Text
                </>
              )}
            </Button>
          )}

          {extractedText && extractionMetadata && (
            <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 border-emerald-200 dark:border-emerald-800">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2">Text Extracted Successfully</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">
                        Method: {extractionMetadata.method}
                      </Badge>
                      <Badge variant="secondary">
                        {extractionMetadata.pageCount} pages
                      </Badge>
                      <Badge variant="secondary">
                        {extractionMetadata.wordCount} words
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowExtractedText(!showExtractedText)}
                  >
                    {showExtractedText ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>
                </div>

                {showExtractedText && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <p className="text-sm font-medium">Extracted Content:</p>
                      <Button variant="ghost" size="sm" onClick={handleCopyText}>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </Button>
                    </div>
                    <div className="bg-background border rounded-lg p-4 max-h-64 overflow-y-auto text-sm">
                      <pre className="whitespace-pre-wrap font-mono text-xs">
                        {extractedText}
                      </pre>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {extractedText && (
            <Card className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-purple-600 dark:text-purple-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">Ready to Generate CBT</p>
                    <p className="text-xs text-muted-foreground mb-4">
                      AI will analyze your content and generate 100 MCQ questions organized into 3 sections:
                      Section I (25 questions), Section II (50 questions), and Section III (25 questions)
                    </p>
                    <Button
                      onClick={handleGenerateCBT}
                      disabled={isGenerating}
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Generating Test...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Generate CBT (100 Questions)
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
