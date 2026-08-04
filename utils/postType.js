// Classifies a single uploaded file as 'photo' or 'video' (used per-file now
// that a post can carry multiple attachments of mixed types).
function detectMediaType(file) {
  if (!file) return null;
  if (file.mimetype && file.mimetype.startsWith('image/')) return 'photo';
  if (file.mimetype && file.mimetype.startsWith('video/')) return 'video';
  const ext = (file.originalname || '').split('.').pop().toLowerCase();
  if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) return 'video';
  return 'photo';
}

module.exports = { detectMediaType };
