export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
export function downloadText(filename, text, mime = 'text/csv;charset=utf-8') {
  downloadBlob(filename, new Blob([text], { type: mime }));
}
export async function downloadImage(filename, url) {
  const response = await fetch(url, { credentials: 'same-origin', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('downloadFailed');
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error('downloadFailed');
  const extension = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' })[blob.type] ?? 'img';
  downloadBlob(`${filename}.${extension}`, blob);
}
