// Mock Fragment Service for Testing
const logger = require('../utils/logger');

// In-memory stores
const fragments = {};
const fragmentData = {};

/**
 * Save fragment metadata to in-memory store
 * @param {Object} fragment Fragment object
 * @returns {Promise}
 */
async function saveFragment(fragment) {
  const key = `${fragment.ownerId}#${fragment.id}`;
  fragments[key] = { ...fragment };
  logger.info(`Fragment ${fragment.id} saved for owner ${fragment.ownerId}`);
}

/**
 * Get fragment metadata from in-memory store
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise<Object|null>} Fragment metadata or null if not found
 */
async function getFragment(ownerId, id) {
  const key = `${ownerId}#${id}`;
  return fragments[key] || null;
}

/**
 * Get all fragments for an owner
 * @param {string} ownerId Owner ID
 * @param {boolean} expand Whether to return full fragments or just IDs
 * @returns {Promise<Array>} Array of fragments
 */
async function getFragmentsByOwner(ownerId, expand = false) {
  const userFragments = Object.values(fragments)
    .filter(fragment => fragment.ownerId === ownerId);
  
  if (expand) {
    return userFragments;
  } else {
    return userFragments.map(fragment => fragment.id);
  }
}

/**
 * Delete fragment metadata from in-memory store
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise}
 */
async function deleteFragment(ownerId, id) {
  const key = `${ownerId}#${id}`;
  delete fragments[key];
  
  // Delete from data store too
  const dataKey = `${ownerId}/${id}`;
  delete fragmentData[dataKey];
  
  logger.info(`Fragment ${id} deleted for owner ${ownerId}`);
}

/**
 * Save fragment data to in-memory store
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @param {Buffer} data Fragment data
 * @returns {Promise}
 */
async function saveFragmentData(ownerId, id, data) {
  const key = `${ownerId}/${id}`;
  fragmentData[key] = Buffer.from(data);
  logger.info(`Fragment data ${id} saved for owner ${ownerId}`);
}

/**
 * Get fragment data from in-memory store
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise<Buffer>} Fragment data
 */
async function getFragmentData(ownerId, id) {
  const key = `${ownerId}/${id}`;
  const data = fragmentData[key];
  if (!data) {
    throw new Error('Fragment data not found');
  }
  return data;
}

/**
 * Delete fragment data from in-memory store
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise}
 */
async function deleteFragmentData(ownerId, id) {
  const key = `${ownerId}/${id}`;
  delete fragmentData[key];
  logger.info(`Fragment data ${id} deleted for owner ${ownerId}`);
}

/**
 * Clear all test data
 */
function clearTestData() {
  Object.keys(fragments).forEach(key => delete fragments[key]);
  Object.keys(fragmentData).forEach(key => delete fragmentData[key]);
}

module.exports = {
  saveFragment,
  getFragment,
  getFragmentsByOwner,
  deleteFragment,
  saveFragmentData,
  getFragmentData,
  deleteFragmentData,
  clearTestData
};
