const sharp = require('sharp');
const MarkdownIt = require('markdown-it');
const { JSDOM } = require('jsdom');
const mime = require('mime-types');

const md = new MarkdownIt();

/**
 * Convert fragment data to the requested format
 * @param {Buffer} data Original data
 * @param {string} fromType Original MIME type
 * @param {string} toType Target MIME type
 * @returns {Promise<Buffer>} Converted data
 */
async function convertFragment(data, fromType, toType) {
  // No conversion needed if types are the same
  if (fromType === toType) {
    return data;
  }

  // Get clean MIME types
  const sourceContentType = mime.contentType(fromType);
  const targetContentType = mime.contentType(toType);
  
  if (!sourceContentType || !targetContentType) {
    throw new Error(`Invalid MIME types: ${fromType} to ${toType}`);
  }
  
  const sourceType = sourceContentType.split(';')[0].trim();
  const targetType = targetContentType.split(';')[0].trim();

  // Text conversions
  if (sourceType.startsWith('text/') || sourceType === 'application/json') {
    return await convertText(data, sourceType, targetType);
  }

  // Image conversions
  if (sourceType.startsWith('image/')) {
    return await convertImage(data, sourceType, targetType);
  }

  throw new Error(`Conversion from ${sourceType} to ${targetType} is not supported`);
}

/**
 * Convert text-based fragments
 * @param {Buffer} data Original data
 * @param {string} fromType Source MIME type
 * @param {string} toType Target MIME type
 * @returns {Promise<Buffer>} Converted data
 */
async function convertText(data, fromType, toType) {
  const text = data.toString('utf8');

  switch (fromType) {
    case 'text/markdown':
      if (toType === 'text/html') {
        const html = md.render(text);
        return Buffer.from(html, 'utf8');
      } else if (toType === 'text/plain') {
        // Convert markdown to plain text (strip markdown syntax)
        const html = md.render(text);
        const dom = new JSDOM(html);
        const plainText = dom.window.document.body.textContent || '';
        return Buffer.from(plainText, 'utf8');
      }
      break;

    case 'text/html':
      if (toType === 'text/plain') {
        const dom = new JSDOM(text);
        const plainText = dom.window.document.body.textContent || '';
        return Buffer.from(plainText, 'utf8');
      }
      break;

    case 'application/json':
      if (toType === 'text/plain') {
        try {
          const jsonObj = JSON.parse(text);
          const prettyJson = JSON.stringify(jsonObj, null, 2);
          return Buffer.from(prettyJson, 'utf8');
        } catch (error) {
          throw new Error('Invalid JSON format');
        }
      }
      break;

    case 'text/plain':
      // Plain text can only convert to itself
      if (toType === 'text/plain') {
        return data;
      }
      break;
  }

  throw new Error(`Text conversion from ${fromType} to ${toType} is not supported`);
}

/**
 * Convert image fragments using Sharp
 * @param {Buffer} data Original image data
 * @param {string} fromType Source MIME type
 * @param {string} toType Target MIME type
 * @returns {Promise<Buffer>} Converted image data
 */
async function convertImage(data, fromType, toType) {
  try {
    let sharpInstance = sharp(data);

    switch (toType) {
      case 'image/png':
        return await sharpInstance.png().toBuffer();
      
      case 'image/jpeg':
        return await sharpInstance.jpeg({ quality: 90 }).toBuffer();
      
      case 'image/webp':
        return await sharpInstance.webp({ quality: 90 }).toBuffer();
      
      case 'image/gif':
        // Sharp doesn't support GIF output directly, convert to PNG
        return await sharpInstance.png().toBuffer();
      
      default:
        throw new Error(`Image conversion to ${toType} is not supported`);
    }
  } catch (error) {
    throw new Error(`Image conversion failed: ${error.message}`);
  }
}

/**
 * Check if conversion is supported
 * @param {string} fromType Source MIME type
 * @param {string} toType Target MIME type
 * @returns {boolean} True if conversion is supported
 */
function isConversionSupported(fromType, toType) {
  const sourceContentType = mime.contentType(fromType);
  const targetContentType = mime.contentType(toType);
  
  if (!sourceContentType || !targetContentType) {
    return false;
  }
  
  const sourceType = sourceContentType.split(';')[0].trim();
  const targetType = targetContentType.split(';')[0].trim();

  const supportedConversions = {
    'text/plain': ['text/plain'],
    'text/markdown': ['text/markdown', 'text/html', 'text/plain'],
    'text/html': ['text/html', 'text/plain'],
    'application/json': ['application/json', 'text/plain'],
    'image/png': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
    'image/jpeg': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
    'image/webp': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
    'image/gif': ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  };

  const supportedTargets = supportedConversions[sourceType] || [];
  return supportedTargets.includes(targetType);
}

module.exports = {
  convertFragment,
  isConversionSupported
};
