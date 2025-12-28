import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { testId, answers, timeTaken, candidateName } = body;

    if (!testId || !answers) {
      return NextResponse.json(
        { error: 'Missing required fields: testId and answers' },
        { status: 400 }
      );
    }

    // Fetch the test with all questions
    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        questions: true
      }
    });

    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }

    // Calculate overall score and per-section scores
    const answerMap = new Map<string, number>();
    (answers as Answer[]).forEach((ans: Answer) => {
      answerMap.set(ans.questionId, ans.selectedAnswer);
    });

    let correctAnswers = 0;
    const sectionScoresMap = new Map<number, { name: string; correct: number; total: number }>();

    test.questions.forEach((question: any) => {
      const userAnswer = answerMap.get(question.id);
      const isCorrect = userAnswer === question.correctAnswer;
      
      if (isCorrect) {
        correctAnswers++;
      }

      // Track section scores
      const sectionData = sectionScoresMap.get(question.sectionOrder);
      if (sectionData) {
        sectionData.total++;
        if (isCorrect) {
          sectionData.correct++;
        }
      } else {
        sectionScoresMap.set(question.sectionOrder, {
          name: question.sectionName,
          correct: isCorrect ? 1 : 0,
          total: 1
        });
      }
    });

    // Format section scores
    const sectionScores: SectionScore[] = Array.from(sectionScoresMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([order, data]) => ({
        sectionName: data.name,
        sectionOrder: order,
        correct: data.correct,
        total: data.total,
        percentage: Math.round((data.correct / data.total) * 100)
      }));

    const totalQuestions = test.questions.length;
    const score = Math.round((correctAnswers / totalQuestions) * 100);

    // Save submission to database
    const submission = await prisma.testSubmission.create({
      data: {
        testId,
        candidateName: candidateName || 'Anonymous',
        answers: JSON.stringify(answers),
        score,
        sectionScores: JSON.stringify(sectionScores),
        totalQuestions,
        correctAnswers,
        timeTaken: timeTaken || null
      }
    });

    return NextResponse.json({
      submissionId: submission.id,
      score,
      correctAnswers,
      totalQuestions,
      sectionScores,
      percentage: score,
      submittedAt: submission.submittedAt
    });

  } catch (error) {
    console.error('Submit Test Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to submit test' },
      { status: 500 }
    );
  }
}
