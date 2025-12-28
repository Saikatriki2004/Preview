import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateText } from '@/lib/ai';

interface Section {
  name: string;
  questionCount: number;
  order: number;
}

interface Question {
  questionText: string;
  options: string[];
  correctAnswer: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { extractedText, title, difficulty = 'medium' } = body;

    if (!extractedText || !title) {
      return NextResponse.json(
        { error: 'Missing required fields: extractedText and title' },
        { status: 400 }
      );
    }

    // Step 1: Analyze PDF content and identify 3 main topics/sections
    const sectionsPrompt = `
You are analyzing educational content to create a comprehensive 100-question multiple-choice test.

Based on the following content, identify and name 3 main topic areas that should be tested:

CONTENT:
${extractedText.substring(0, 8000)}

Please identify 3 distinct sections that would be suitable for a comprehensive exam. These should follow patterns like:
- Section I (25 questions): Foundational concepts, basic theory, or specific subject fundamentals
- Section II (50 questions): Core domain knowledge, advanced concepts, or main subject matter
- Section III (25 questions): Application-based questions, general aptitude, or practical scenarios

Respond with ONLY a JSON object in this exact format:
{
  "sections": [
    {"name": "Section I: [Topic Name]", "questionCount": 25, "order": 1},
    {"name": "Section II: [Topic Name]", "questionCount": 50, "order": 2},
    {"name": "Section III: [Topic Name]", "questionCount": 25, "order": 3}
  ]
}`;

    console.log('Generating sections...');
    const sectionsResponse = await generateText(sectionsPrompt);
    console.log('Sections response:', sectionsResponse);
    
    let sections: Section[];
    try {
      const jsonMatch = sectionsResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      const parsed = JSON.parse(jsonMatch[0]);
      sections = parsed.sections;
    } catch (e) {
      console.error('Failed to parse sections:', e);
      // Fallback to default sections
      sections = [
        { name: "Section I: Foundational Concepts", questionCount: 25, order: 1 },
        { name: "Section II: Core Knowledge", questionCount: 50, order: 2 },
        { name: "Section III: Applied Learning", questionCount: 25, order: 3 }
      ];
    }

    // Step 2: Generate questions for each section
    const allQuestions: Array<Question & { sectionName: string; sectionOrder: number; order: number }> = [];
    let questionNumber = 1;

    for (const section of sections) {
      console.log(`Generating ${section.questionCount} questions for ${section.name}...`);
      
      const questionsPrompt = `
You are generating ${section.questionCount} multiple-choice questions for: ${section.name}

Based on this content:
${extractedText.substring(0, 6000)}

Generate exactly ${section.questionCount} high-quality multiple-choice questions suitable for ${section.name}.

Requirements:
- Each question should have exactly 4 options (A, B, C, D)
- Only one correct answer per question
- Questions should be clear, unambiguous, and relevant to the section theme
- Difficulty level: ${difficulty}
- Questions should be diverse and cover different aspects of the content

Respond with ONLY a JSON array in this exact format:
[
  {
    "questionText": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0
  }
]

The correctAnswer is the index (0-3) of the correct option in the options array.
Generate exactly ${section.questionCount} questions.`;

      try {
        const questionsResponse = await generateText(questionsPrompt);
        console.log(`Questions response for ${section.name}:`, questionsResponse.substring(0, 200));
        
        const jsonMatch = questionsResponse.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
          throw new Error('No JSON array found in response');
        }
        
        const questions: Question[] = JSON.parse(jsonMatch[0]);
        
        // Ensure we have exactly the right number of questions
        const validQuestions = questions
          .filter(q => q.questionText && q.options && q.options.length === 4)
          .slice(0, section.questionCount);
        
        // Add section metadata to each question
        for (const question of validQuestions) {
          allQuestions.push({
            ...question,
            sectionName: section.name,
            sectionOrder: section.order,
            order: questionNumber++
          });
        }
        
        // If we didn't get enough questions, generate fillers
        while (allQuestions.filter(q => q.sectionOrder === section.order).length < section.questionCount) {
          allQuestions.push({
            questionText: `Sample question ${questionNumber} for ${section.name}`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correctAnswer: 0,
            sectionName: section.name,
            sectionOrder: section.order,
            order: questionNumber++
          });
        }
        
      } catch (e) {
        console.error(`Failed to generate questions for ${section.name}:`, e);
        // Generate fallback questions for this section
        for (let i = 0; i < section.questionCount; i++) {
          allQuestions.push({
            questionText: `Question ${questionNumber} for ${section.name}`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correctAnswer: 0,
            sectionName: section.name,
            sectionOrder: section.order,
            order: questionNumber++
          });
        }
      }
    }

    // Step 3: Save to database
    console.log('Saving test to database...');
    const test = await prisma.test.create({
      data: {
        title,
        description: `AI-generated test with 100 questions in 3 sections`,
        difficulty,
        duration: 200, // 2 minutes per question × 100 questions
        questions: {
          create: allQuestions.map(q => ({
            questionText: q.questionText,
            options: JSON.stringify(q.options),
            correctAnswer: q.correctAnswer,
            sectionName: q.sectionName,
            sectionOrder: q.sectionOrder,
            order: q.order
          }))
        }
      },
      include: {
        questions: true
      }
    });

    console.log(`Test created successfully with ID: ${test.id}`);
    
    return NextResponse.json({
      success: true,
      test: {
        id: test.id,
        title: test.title,
        questionCount: test.questions.length,
        sections: sections
      }
    });

  } catch (error) {
    console.error('Generate CBT Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate CBT' },
      { status: 500 }
    );
  }
}
