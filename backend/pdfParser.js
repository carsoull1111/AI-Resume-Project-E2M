import pdfParse from 'pdf-parse/lib/pdf-parse.js';

/**
 * Extract plain text from a PDF buffer.
 * @param {Buffer} buffer - The PDF file buffer
 * @returns {Promise<string>} Extracted text
 */
export async function extractTextFromPdf(buffer) {
  try {
    const data = await pdfParse(buffer);
    console.log(`[pdf-parse] Extracted ${data.text.length} characters`);
    return data.text.trim();
  } catch (err) {
    throw new Error(`PDF parsing failed: ${err.message}`);
  }
}
