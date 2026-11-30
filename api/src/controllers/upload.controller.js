import { storageUrl } from '../middlewares/upload.js';
import { success } from '../utils/response.js';
import { ValidationError } from '../utils/AppError.js';

/** POST /api/admin/uploads (multipart, field "file") — example of the upload pipeline. */
export async function store(req, res) {
  if (!req.file) throw new ValidationError({ file: ['The file field is required.'] });
  return success(
    res,
    {
      path: req.file.relativePath,
      url: storageUrl(req.file.relativePath),
      mime_type: req.file.mimetype,
      size: req.file.size,
    },
    'File uploaded successfully.',
    201,
  );
}
