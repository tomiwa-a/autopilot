export interface DocumentChunk {
  index: number;
  content: string;
  char_count: number;
}

export interface UploadedDocument {
  id: string;
  filename: string;
  type: "resume" | "cover_letter" | "other";
  content_text: string;
  chunks: DocumentChunk[];
  char_count: number;
  word_count: number;
  uploaded_at: string;
}

export interface DocumentStore {
  documents: UploadedDocument[];
}

const CHUNK_SIZE = 3000;

export function chunkText(text: string, size: number = CHUNK_SIZE): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let i = 0;
  while (i < text.length) {
    const slice = text.slice(i, i + size);
    chunks.push({
      index: chunks.length,
      content: slice,
      char_count: slice.length,
    });
    i += size;
  }
  return chunks;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function createUploadedDocument(
  filename: string,
  type: UploadedDocument["type"],
  contentText: string,
): UploadedDocument {
  const chunks = chunkText(contentText);
  return {
    id: crypto.randomUUID(),
    filename,
    type,
    content_text: contentText,
    chunks,
    char_count: contentText.length,
    word_count: countWords(contentText),
    uploaded_at: new Date().toISOString(),
  };
}
