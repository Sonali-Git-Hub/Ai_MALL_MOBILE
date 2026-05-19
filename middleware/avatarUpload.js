import multer from 'multer';
import AppError from '../utils/AppError.js';

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);

const allowedExtensions = new Set(['jpg', 'jpeg', 'png', 'webp']);

const getExtension = (filename = '') => {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
};

const fileFilter = (req, file, callback) => {
  const extension = getExtension(file.originalname);

  if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
    return callback(new AppError('Avatar must be a jpg, jpeg, png, or webp image', 400));
  }

  callback(null, true);
};

export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1
  },
  fileFilter
});
