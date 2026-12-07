export const MAX_SOURCE_FILE_BYTES = 10 * 1024 * 1024;

export async function readSourceExamFile(file: File): Promise<{
  text: string;
  attachment: { mimeType: string; data: string } | null;
}> {
  if (!file.size) throw new Error('File rỗng.');
  if (file.size > MAX_SOURCE_FILE_BYTES) {
    throw new Error('File vượt 10 MB. Hãy chia đề thành các file nhỏ hơn.');
  }

  const extension = file.name.toLowerCase().split('.').pop();
  if (!['pdf', 'txt', 'tex'].includes(extension || '')) {
    throw new Error('Chọn file PDF, TXT hoặc TEX. Với file Word (.docx) hãy dùng tab Word.');
  }

  if (extension !== 'pdf') {
    const text = await file.text();
    if (!text.trim()) throw new Error('File không có nội dung văn bản.');
    return { text, attachment: null };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const header = new TextDecoder().decode(bytes.subarray(0, 1024));
  if (!header.includes('%PDF-')) {
    throw new Error('Nội dung file không phải PDF hợp lệ.');
  }

  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return {
    text: '',
    attachment: { mimeType: 'application/pdf', data: btoa(binary) },
  };
}
