'use strict';

const fs = require('fs');
const http = require('http');
const https = require('https');
const { v2: cloudinary } = require('cloudinary');

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

/**
 * Upload a local multer file to Cloudinary and remove the temporary local file.
 * Returns metadata to save on the DocumentVersion record.
 */
const uploadFileToCloud = async (file) => {
  if (!file || !file.path || !isCloudinaryConfigured()) {
    return {
      storageProvider: 'local',
      cloudUrl: null,
      storageKey: file?.filename || '',
      resourceType: null,
    };
  }

  configureCloudinary();

  const result = await cloudinary.uploader.upload(file.path, {
    folder: process.env.CLOUDINARY_FOLDER || 'dms_documents',
    resource_type: 'auto',
    use_filename: true,
    unique_filename: true,
  });

  // Remove temporary local file after successful cloud upload
  if (fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch (err) {
      console.warn('Could not delete temp local file:', err.message);
    }
  }

  return {
    storageProvider: 'cloudinary',
    cloudUrl: result.secure_url,
    storageKey: result.public_id,
    resourceType: result.resource_type,
  };
};

/**
 * Delete a file from Cloudinary by its public_id.
 */
const deleteCloudFile = async (publicId, resourceType = 'raw') => {
  if (!publicId || !isCloudinaryConfigured()) return;
  configureCloudinary();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    console.warn('Cloudinary delete failed:', err.message);
  }
};

/**
 * Stream a remote cloud file through Express response (for inline preview or attachment download).
 */
const streamRemoteFile = (fileUrl, res, { mimeType, fileName, disposition = 'inline' } = {}) => {
  const client = fileUrl.startsWith('https://') ? https : http;
  client
    .get(fileUrl, (upstreamRes) => {
      if (upstreamRes.statusCode >= 300 && upstreamRes.statusCode < 400 && upstreamRes.headers.location) {
        return streamRemoteFile(upstreamRes.headers.location, res, { mimeType, fileName, disposition });
      }
      if (upstreamRes.statusCode >= 400) {
        return res.status(upstreamRes.statusCode).json({
          success: false,
          message: 'Failed to retrieve file from cloud storage.',
        });
      }

      const contentType = mimeType || upstreamRes.headers['content-type'] || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      if (fileName) {
        res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(fileName)}"`);
      }
      upstreamRes.pipe(res);
    })
    .on('error', (err) => {
      console.error('Cloud stream error:', err.message);
      if (!res.headersSent) {
        res.status(502).json({ success: false, message: 'Cloud storage stream error.' });
      }
    });
};

module.exports = {
  isCloudinaryConfigured,
  uploadFileToCloud,
  deleteCloudFile,
  streamRemoteFile,
};

