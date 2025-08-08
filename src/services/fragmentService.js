const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { 
  DynamoDBDocumentClient, 
  PutCommand, 
  GetCommand, 
  DeleteCommand, 
  QueryCommand 
} = require('@aws-sdk/lib-dynamodb');
const { 
  S3Client, 
  PutObjectCommand, 
  GetObjectCommand, 
  DeleteObjectCommand 
} = require('@aws-sdk/client-s3');
const logger = require('../utils/logger');

// AWS Configuration
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const DYNAMODB_ENDPOINT = process.env.AWS_DYNAMODB_ENDPOINT_URL;
const S3_ENDPOINT = process.env.AWS_S3_ENDPOINT_URL;
const TABLE_NAME = process.env.FRAGMENTS_TABLE_NAME || 'fragments';
const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || 'fragments';

// DynamoDB Client
const dynamodbClientConfig = {
  region: AWS_REGION,
  ...(DYNAMODB_ENDPOINT && { endpoint: DYNAMODB_ENDPOINT })
};

const dynamodbClient = new DynamoDBClient(dynamodbClientConfig);
const docClient = DynamoDBDocumentClient.from(dynamodbClient);

// S3 Client
const s3ClientConfig = {
  region: AWS_REGION,
  forcePathStyle: true, // Required for LocalStack
  ...(S3_ENDPOINT && { endpoint: S3_ENDPOINT })
};

const s3Client = new S3Client(s3ClientConfig);

/**
 * Save fragment metadata to DynamoDB
 * @param {Object} fragment Fragment object
 * @returns {Promise}
 */
async function saveFragment(fragment) {
  const params = {
    TableName: TABLE_NAME,
    Item: {
      ownerId: fragment.ownerId,
      id: fragment.id,
      created: fragment.created,
      updated: fragment.updated,
      type: fragment.type,
      size: fragment.size
    }
  };

  try {
    await docClient.send(new PutCommand(params));
    logger.info(`Fragment ${fragment.id} saved for owner ${fragment.ownerId}`);
  } catch (error) {
    logger.error('Error saving fragment:', error);
    throw error;
  }
}

/**
 * Get fragment metadata from DynamoDB
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise<Object|null>} Fragment metadata or null if not found
 */
async function getFragment(ownerId, id) {
  const params = {
    TableName: TABLE_NAME,
    Key: {
      ownerId,
      id
    }
  };

  try {
    const result = await docClient.send(new GetCommand(params));
    return result.Item || null;
  } catch (error) {
    logger.error('Error getting fragment:', error);
    throw error;
  }
}

/**
 * Get all fragments for an owner
 * @param {string} ownerId Owner ID
 * @param {boolean} expand Whether to return full fragments or just IDs
 * @returns {Promise<Array>} Array of fragments
 */
async function getFragmentsByOwner(ownerId, expand = false) {
  const params = {
    TableName: TABLE_NAME,
    KeyConditionExpression: 'ownerId = :ownerId',
    ExpressionAttributeValues: {
      ':ownerId': ownerId
    }
  };

  try {
    const result = await docClient.send(new QueryCommand(params));
    const fragments = result.Items || [];
    
    if (expand) {
      return fragments;
    } else {
      return fragments.map(fragment => fragment.id);
    }
  } catch (error) {
    logger.error('Error getting fragments by owner:', error);
    throw error;
  }
}

/**
 * Delete fragment metadata from DynamoDB
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise}
 */
async function deleteFragment(ownerId, id) {
  const params = {
    TableName: TABLE_NAME,
    Key: {
      ownerId,
      id
    }
  };

  try {
    // Delete from DynamoDB
    await docClient.send(new DeleteCommand(params));
    
    // Delete from S3
    await deleteFragmentData(ownerId, id);
    
    logger.info(`Fragment ${id} deleted for owner ${ownerId}`);
  } catch (error) {
    logger.error('Error deleting fragment:', error);
    throw error;
  }
}

/**
 * Save fragment data to S3
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @param {Buffer} data Fragment data
 * @returns {Promise}
 */
async function saveFragmentData(ownerId, id, data) {
  const key = `${ownerId}/${id}`;
  
  const params = {
    Bucket: BUCKET_NAME,
    Key: key,
    Body: data
  };

  try {
    await s3Client.send(new PutObjectCommand(params));
    logger.info(`Fragment data ${id} saved to S3 for owner ${ownerId}`);
  } catch (error) {
    logger.error('Error saving fragment data to S3:', error);
    throw error;
  }
}

/**
 * Get fragment data from S3
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise<Buffer>} Fragment data
 */
async function getFragmentData(ownerId, id) {
  const key = `${ownerId}/${id}`;
  
  const params = {
    Bucket: BUCKET_NAME,
    Key: key
  };

  try {
    const result = await s3Client.send(new GetObjectCommand(params));
    const chunks = [];
    
    for await (const chunk of result.Body) {
      chunks.push(chunk);
    }
    
    return Buffer.concat(chunks);
  } catch (error) {
    logger.error('Error getting fragment data from S3:', error);
    throw error;
  }
}

/**
 * Delete fragment data from S3
 * @param {string} ownerId Owner ID
 * @param {string} id Fragment ID
 * @returns {Promise}
 */
async function deleteFragmentData(ownerId, id) {
  const key = `${ownerId}/${id}`;
  
  const params = {
    Bucket: BUCKET_NAME,
    Key: key
  };

  try {
    await s3Client.send(new DeleteObjectCommand(params));
    logger.info(`Fragment data ${id} deleted from S3 for owner ${ownerId}`);
  } catch (error) {
    logger.error('Error deleting fragment data from S3:', error);
    throw error;
  }
}

module.exports = {
  saveFragment,
  getFragment,
  getFragmentsByOwner,
  deleteFragment,
  saveFragmentData,
  getFragmentData,
  deleteFragmentData
};
