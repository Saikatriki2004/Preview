# CBT Portal - AI-Powered Testing Platform

A comprehensive Computer-Based Test (CBT) portal with PDF OCR, AI-powered question generation, and intelligent section organization.

## Features

✅ **PDF Upload & OCR Processing**
- Upload PDF files (syllabus, exam papers, study materials)
- Automatic text extraction using OCR (pdfplumber + pytesseract)
- Support for both text-based and scanned PDFs

✅ **AI-Powered Test Generation**
- Automatically generates 100 MCQ questions
- Organized into 3 sections (25 + 50 + 25 distribution)
- AI analyzes content to create meaningful section names
- Questions aligned with PDF content

✅ **Advanced Test Taking Interface**
- Real-time timer with auto-submit
- Section-based navigation
- Progress tracking
- Visual question navigator

✅ **Detailed Results & Analytics**
- Overall score percentage
- Section-by-section breakdown
- Color-coded performance indicators
- Progress bars for each section

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **Styling**: Tailwind CSS 4, shadcn/ui
- **Database**: Prisma ORM with SQLite
- **OCR Service**: Python (Flask, pdfplumber, pytesseract)
- **AI**: z-ai-web-dev-sdk for question generation

## Setup Instructions

### Prerequisites

- Node.js 20+ and npm
- Python 3.8+
- Tesseract OCR installed on your system

### 1. Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Install Python dependencies for OCR service
cd ocr-service
pip install -r requirements.txt
cd ..
```

### 2. Set Up Database

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev
```

### 3. Start the OCR Service

In a separate terminal:

```bash
cd ocr-service
python server.py
```

The OCR service will run on `http://localhost:3031`

### 4. Start the Next.js Application

```bash
npm run dev
```

The application will run on `http://localhost:3000`

## Project Structure

```
├── app/
│   ├── api/                    # API routes
│   │   ├── ocr/               # OCR endpoint
│   │   ├── generate-cbt/      # Test generation endpoint
│   │   ├── tests/             # Test management
│   │   └── submissions/       # Test submissions
│   ├── generated/             # Prisma client
│   ├── globals.css            # Global styles
│   ├── layout.tsx             # Root layout
│   └── page.tsx               # Main page
├── components/
│   ├── ui/                    # shadcn/ui components
│   ├── UploadTab.tsx          # PDF upload interface
│   ├── TestsTab.tsx           # Tests list
│   └── TestTakingView.tsx     # Test taking interface
├── lib/
│   ├── prisma.ts              # Prisma client instance
│   └── utils.ts               # Utility functions
├── ocr-service/
│   ├── server.py              # Python OCR microservice
│   └── requirements.txt       # Python dependencies
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── migrations/            # Database migrations
└── README.md
```

## Usage

### 1. Upload a PDF
- Navigate to the "Upload & Generate" tab
- Drag and drop or browse to select a PDF file
- Click "Extract Text" to process the PDF using OCR

### 2. Generate a Test
- After text extraction, review the extracted content
- Click "Generate CBT (100 Questions)" to create a test
- AI will analyze the content and generate 100 questions in 3 sections

### 3. Take a Test
- Switch to the "Tests" tab
- Select a test and click "Start Test"
- Answer questions with the timer running
- Navigate between questions using the sidebar
- Submit when complete or let it auto-submit on timeout

### 4. View Results
- See your overall score
- Review section-by-section performance
- View color-coded performance indicators

## Database Models

### Test
- Stores test metadata (title, description, difficulty, duration)

### Question
- Individual questions with options and correct answers
- Includes section information (name, order)

### TestSubmission
- Records test attempts with answers and scores
- Stores section-wise performance data

## API Endpoints

- `POST /api/ocr` - Extract text from PDF
- `POST /api/generate-cbt` - Generate 100-question test
- `GET /api/tests` - List all tests
- `GET /api/tests/[id]` - Get specific test with questions
- `POST /api/submissions` - Submit test answers

## Development

```bash
# Development mode
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="file:./dev.db"
```

## License

MIT

## Support

For issues or questions, please open an issue on the repository.
