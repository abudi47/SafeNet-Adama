const cloudinary = require('cloudinary').v2;
const fs = require('fs');

const isConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('[Cloudinary] Configured — uploads will go to CDN');
} else {
  console.log('[Cloudinary] Not configured — using local file storage');
}

/**
 * Upload a file to Cloudinary or return a local URL.
 *
 * @param {Object} file - Multer file object (has .path, .filename, .mimetype)
 * @param {Object} options - { folder, resourceType }
 * @returns {Promise<{url: string, publicId: string, source: 'cloudinary'|'local'}>}
 */
async function uploadFile(file, options = {}) {
  const folder = options.folder || 'safenet/evidence';

  if (!isConfigured) {
    return {
      url: null, // caller builds the local URL from req
      publicId: file.filename,
      source: 'local',
    };
  }

  const resourceType = file.mimetype.startsWith('video/') ? 'video' : 'auto';

  const result = await cloudinary.uploader.upload(file.path, {
    folder,
    resource_type: resourceType,
    use_filename: true,
    unique_filename: true,
  });

  // Delete local temp file after successful CDN upload
  fs.unlink(file.path, () => {});

  return {
    url: result.secure_url,
    publicId: result.public_id,
    source: 'cloudinary',
  };
}

/**
 * Delete a file from Cloudinary by public ID.
 */
async function deleteFile(publicId, resourceType = 'image') {
  if (!isConfigured) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = { uploadFile, deleteFile, isConfigured };
