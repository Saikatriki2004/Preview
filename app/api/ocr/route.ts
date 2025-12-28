import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Forward the request to the OCR service
    const ocrFormData = new FormData();
    ocrFormData.append('file', file);

    const response = await fetch('http://localhost:3031/extract', {
      method: 'POST',
      body: ocrFormData,
    });

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.error || 'OCR processing failed' },
        { status: response.status }
      );
    }

    const result = await response.json();
    return NextResponse.json(result);

  } catch (error) {
    console.error('OCR API Error:', error);
    return NextResponse.json(
      { error: 'Failed to process PDF. Make sure the OCR service is running on port 3031.' },
      { status: 500 }
    );
  }
}
