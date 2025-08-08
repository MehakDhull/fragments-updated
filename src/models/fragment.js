const { v4: uuidv4 } = require('uuid');
const mime = require('mime-types');

class Fragment {
  constructor({ id, ownerId, created, updated, type, size = 0 }) {
    if (!ownerId || !type) {
      throw new Error('ownerId and type are required');
    }

    if (!Fragment.isSupportedType(type)) {
      throw new Error(`Unsupported type: ${type}`);
    }

    if (typeof size !== 'number' || size < 0) {
      throw new Error('size must be a non-negative number');
    }

    this.id = id || uuidv4();
    this.ownerId = ownerId;
    this.created = created || new Date().toISOString();
    this.updated = updated || new Date().toISOString();
    this.type = type;
    this.size = size;
  }

  /**
   * Get all fragments (id or full) for the given user
   * @param {string} ownerId user's id
   * @param {boolean} expand whether to expand ids to full fragments
   * @return {Promise<Array>} array of fragments
   */
  static async byUser(ownerId, expand = false) {
    const servicePath = process.env.NODE_ENV === 'test' 
      ? '../services/fragmentService.test.mock' 
      : '../services/fragmentService';
    const fragmentService = require(servicePath);
    return await fragmentService.getFragmentsByOwner(ownerId, expand);
  }

  /**
   * Get a fragment for the user by id
   * @param {string} ownerId user's id
   * @param {string} id fragment's id
   * @return {Promise<Fragment>} fragment instance
   */
  static async byId(ownerId, id) {
    const servicePath = process.env.NODE_ENV === 'test' 
      ? '../services/fragmentService.test.mock' 
      : '../services/fragmentService';
    const fragmentService = require(servicePath);
    const data = await fragmentService.getFragment(ownerId, id);
    if (!data) {
      throw new Error('Fragment not found');
    }
    return new Fragment(data);
  }

  /**
   * Delete the user's fragment data and metadata
   * @param {string} ownerId user's id
   * @param {string} id fragment's id
   * @return {Promise} promise that resolves when fragment is deleted
   */
  static async delete(ownerId, id) {
    const servicePath = process.env.NODE_ENV === 'test' 
      ? '../services/fragmentService.test.mock' 
      : '../services/fragmentService';
    const fragmentService = require(servicePath);
    return await fragmentService.deleteFragment(ownerId, id);
  }

  /**
   * Save the current fragment to the database
   * @return {Promise} promise that resolves when fragment is saved
   */
  async save() {
    this.updated = new Date().toISOString();
    const servicePath = process.env.NODE_ENV === 'test' 
      ? '../services/fragmentService.test.mock' 
      : '../services/fragmentService';
    const fragmentService = require(servicePath);
    return await fragmentService.saveFragment(this);
  }

  /**
   * Get the fragment's data from the database
   * @return {Promise<Buffer>} promise that resolves to fragment's data
   */
  async getData() {
    const servicePath = process.env.NODE_ENV === 'test' 
      ? '../services/fragmentService.test.mock' 
      : '../services/fragmentService';
    const fragmentService = require(servicePath);
    return await fragmentService.getFragmentData(this.ownerId, this.id);
  }

  /**
   * Set the fragment's data in the database
   * @param {Buffer} data fragment's data
   * @return {Promise} promise that resolves when data is saved
   */
  async setData(data) {
    if (!Buffer.isBuffer(data)) {
      throw new Error('Data must be a Buffer');
    }
    
    this.size = data.length;
    this.updated = new Date().toISOString();
    
    const servicePath = process.env.NODE_ENV === 'test' 
      ? '../services/fragmentService.test.mock' 
      : '../services/fragmentService';
    const fragmentService = require(servicePath);
    await fragmentService.saveFragmentData(this.ownerId, this.id, data);
    await this.save();
  }

  /**
   * Returns the mime type (e.g., without encoding) for the fragment's type:
   * "text/html; charset=utf-8" -> "text/html"
   * @return {string} fragment's mime type (without encoding)
   */
  get mimeType() {
    const contentType = mime.contentType(this.type);
    if (!contentType) {
      return this.type;
    }
    // Extract just the mime type part (before any semicolon)
    return contentType.split(';')[0].trim();
  }

  /**
   * Returns true if this fragment is a text/* mime type
   * @return {boolean} true if fragment is text
   */
  get isText() {
    return this.mimeType.startsWith('text/');
  }

  /**
   * Returns the formats this fragment type can be converted to
   * @return {Array<string>} array of supported conversion formats
   */
  get formats() {
    const conversions = {
      'text/plain': ['text/plain'],
      'text/markdown': ['text/markdown', 'text/html', 'text/plain'],
      'text/html': ['text/html', 'text/plain'],
      'application/json': ['application/json', 'text/plain'],
      'image/png': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
      'image/jpeg': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
      'image/webp': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
      'image/gif': ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
    };
    
    return conversions[this.mimeType] || [this.mimeType];
  }

  /**
   * Returns true if we know how to work with this content type
   * @param {string} value a Content-Type value (e.g., 'text/plain' or 'text/plain; charset=utf-8')
   * @return {boolean} true if we support this Content-Type (i.e., type/subtype)
   */
  static isSupportedType(value) {
    const supportedTypes = [
      'text/plain',
      'text/markdown',
      'text/html',
      'application/json',
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif'
    ];
    
    // Parse the mime type to get just the type/subtype without parameters
    const contentType = mime.contentType(value);
    if (!contentType) {
      return false;
    }
    
    // Extract just the mime type part (before any semicolon)
    const mimeType = contentType.split(';')[0].trim();
    return supportedTypes.includes(mimeType);
  }
}

module.exports = Fragment;
