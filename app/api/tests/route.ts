import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const tests = await prisma.test.findMany({
      include: {
        questions: {
          select: {
            id: true,
            sectionName: true,
            sectionOrder: true
          }
        },
        _count: {
          select: {
            questions: true,
            submissions: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Format the response to include section information
    const formattedTests = tests.map((test: any) => {
      // Group questions by section
      const sectionMap = new Map<number, { name: string; count: number }>();
      
      test.questions.forEach((q: any) => {
        const existing = sectionMap.get(q.sectionOrder);
        if (existing) {
          existing.count++;
        } else {
          sectionMap.set(q.sectionOrder, {
            name: q.sectionName,
            count: 1
          });
        }
      });

      const sections = Array.from(sectionMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([order, data]) => ({
          order,
          name: data.name,
          questionCount: data.count
        }));

      return {
        id: test.id,
        title: test.title,
        description: test.description,
        difficulty: test.difficulty,
        duration: test.duration,
        questionCount: test._count.questions,
        submissionCount: test._count.submissions,
        sections,
        createdAt: test.createdAt,
        updatedAt: test.updatedAt
      };
    });

    return NextResponse.json(formattedTests);
  } catch (error) {
    console.error('Get Tests Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tests' },
      { status: 500 }
    );
  }
}
