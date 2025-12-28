import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const test = await prisma.test.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: {
            order: 'asc'
          }
        }
      }
    });

    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }

    // Parse the options JSON string for each question
    const formattedQuestions = test.questions.map((q: any) => ({
      id: q.id,
      questionText: q.questionText,
      options: JSON.parse(q.options),
      sectionName: q.sectionName,
      sectionOrder: q.sectionOrder,
      order: q.order
    }));

    return NextResponse.json({
      id: test.id,
      title: test.title,
      description: test.description,
      difficulty: test.difficulty,
      duration: test.duration,
      questions: formattedQuestions,
      createdAt: test.createdAt
    });
  } catch (error) {
    console.error('Get Test Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch test' },
      { status: 500 }
    );
  }
}
