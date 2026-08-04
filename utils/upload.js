const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
const profileDir = path.join(__dirname, '..', 'public', 'uploads', 'profiles');
const chatDir = path.join(__dirname, '..', 'public', 'uploads', 'chat');
for (const dir of [uploadDir, profileDir, chatDir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, profileDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const chatStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, chatDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    // Voice recordings from the browser often arrive with no/odd extension
    // (e.g. "blob"), so fall back to a sane default per mimetype.
    let ext = path.extname(file.originalname);
    if (!ext || ext === '.blob') {
      if (file.mimetype.includes('webm')) ext = '.webm';
      else if (file.mimetype.includes('ogg')) ext = '.ogg';
      else if (file.mimetype.includes('mp4') || file.mimetype.includes('m4a')) ext = '.m4a';
      else if (file.mimetype.startsWith('audio/')) ext = '.audio';
      else ext = '';
    }
    cb(null, unique + ext);
  }
});

const mediaTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi|mkv|webm/;
function mediaFileFilter(req, file, cb) {
  const extOk = mediaTypes.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/');
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error('Only image (jpg, png, gif, webp) or video (mp4, mov, avi, mkv, webm) files are allowed.'));
}

const imageTypes = /jpeg|jpg|png|gif|webp/;
function imageFileFilter(req, file, cb) {
  const extOk = imageTypes.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = file.mimetype.startsWith('image/');
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error('Profile photo must be an image (jpg, png, gif, webp).'));
}

function chatFileFilter(req, file, cb) {
  const mimeOk = file.mimetype.startsWith('image/') || file.mimetype.startsWith('audio/');
  if (mimeOk) return cb(null, true);
  cb(new Error('Chat attachments must be a photo or a voice recording.'));
}

// Practical cap rather than a literal "unlimited" input, to keep the server safe
// from abuse (a single request with thousands of files would exhaust memory/disk).
// Raise MAX_FILES_PER_POST if you need a higher ceiling.
const MAX_FILES_PER_POST = 30;

// Used by the post composer: req.files, field name "media", any number up to the cap
const upload = multer({
  storage,
  fileFilter: mediaFileFilter,
  limits: { fileSize: 100 * 1024 * 1024 } // 100 MB per file
});

// Used by the profile-picture form: single image, field name "profileImage"
const profileUpload = multer({
  storage: profileStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB
});

// Used by chat: single photo OR voice recording, field name "attachment"
const chatUpload = multer({
  storage: chatStorage,
  fileFilter: chatFileFilter,
  limits: { fileSize: 25 * 1024 * 1024 } // 25 MB
});

module.exports = { upload, profileUpload, chatUpload, MAX_FILES_PER_POST };
