import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { readFile } from 'fs/promises';
import path from 'path';

/** Parse resume from a file path (used by legacy routes) */
export const parseResumeText = async (filePath: string): Promise<string> => {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.pdf') {
    const dataBuffer = await readFile(filePath);
    const pdfData = await pdfParse(dataBuffer);
    return pdfData.text;
  } else if (ext === '.docx') {
    const dataBuffer = await readFile(filePath);
    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    return result.value;
  }

  throw new Error('Unsupported file type');
};

/** Parse resume from a Buffer (used by Lambda handlers - no file system access needed) */
export const parseResume = async (buffer: Buffer, fileType: 'pdf' | 'docx'): Promise<string> => {
  if (fileType === 'pdf') {
    const pdfData = await pdfParse(buffer);
    return pdfData.text;
  } else if (fileType === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  throw new Error(`Unsupported file type: ${fileType}`);
};
