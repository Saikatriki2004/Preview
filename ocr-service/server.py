from flask import Flask, request, jsonify
from flask_cors import CORS
import pdfplumber
import pytesseract
from PIL import Image
import io
import os
import tempfile

app = Flask(__name__)
CORS(app)

def extract_text_with_pdfplumber(pdf_path):
    """Extract text from PDF using pdfplumber (best for text-based PDFs)"""
    try:
        text = ""
        page_count = 0
        with pdfplumber.open(pdf_path) as pdf:
            page_count = len(pdf.pages)
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n\n"
        
        word_count = len(text.split())
        return {
            "text": text.strip(),
            "method": "pdfplumber",
            "page_count": page_count,
            "word_count": word_count,
            "success": True
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

def extract_text_with_tesseract(pdf_path):
    """Extract text from PDF using OCR (best for scanned PDFs)"""
    try:
        from pdf2image import convert_from_path
        text = ""
        page_count = 0
        
        # Convert PDF to images
        images = convert_from_path(pdf_path)
        page_count = len(images)
        
        # OCR each image
        for img in images:
            page_text = pytesseract.image_to_string(img)
            if page_text:
                text += page_text + "\n\n"
        
        word_count = len(text.split())
        return {
            "text": text.strip(),
            "method": "tesseract_ocr",
            "page_count": page_count,
            "word_count": word_count,
            "success": True
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({"status": "ok", "service": "OCR Service"})

@app.route('/extract', methods=['POST'])
def extract_text():
    """Extract text from uploaded PDF file"""
    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400
    
    if not file.filename.lower().endswith('.pdf'):
        return jsonify({"error": "File must be a PDF"}), 400
    
    # Save file temporarily
    temp_dir = tempfile.mkdtemp()
    temp_path = os.path.join(temp_dir, 'temp.pdf')
    
    try:
        file.save(temp_path)
        
        # Try pdfplumber first (faster and better for text-based PDFs)
        result = extract_text_with_pdfplumber(temp_path)
        
        # If pdfplumber returns very little text, try OCR
        if result.get("success") and result.get("word_count", 0) < 50:
            ocr_result = extract_text_with_tesseract(temp_path)
            if ocr_result.get("success") and ocr_result.get("word_count", 0) > result.get("word_count", 0):
                result = ocr_result
        
        # Clean up temp file
        os.remove(temp_path)
        os.rmdir(temp_dir)
        
        if result.get("success"):
            return jsonify(result)
        else:
            return jsonify({"error": result.get("error", "Unknown error")}), 500
            
    except Exception as e:
        # Clean up on error
        if os.path.exists(temp_path):
            os.remove(temp_path)
        if os.path.exists(temp_dir):
            os.rmdir(temp_dir)
        
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    print("Starting OCR Service on port 3031...")
    app.run(host='0.0.0.0', port=3031, debug=True)
