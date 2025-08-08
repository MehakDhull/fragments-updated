const Fragment = require('../../src/models/fragment');

describe('Fragment class', () => {
  describe('constructor', () => {
    test('should create a fragment with valid data', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'text/plain',
        size: 100
      });

      expect(fragment.ownerId).toBe('user123');
      expect(fragment.type).toBe('text/plain');
      expect(fragment.size).toBe(100);
      expect(fragment.id).toBeDefined();
      expect(fragment.created).toBeDefined();
      expect(fragment.updated).toBeDefined();
    });

    test('should throw error if ownerId is missing', () => {
      expect(() => {
        new Fragment({ type: 'text/plain' });
      }).toThrow('ownerId and type are required');
    });

    test('should throw error if type is missing', () => {
      expect(() => {
        new Fragment({ ownerId: 'user123' });
      }).toThrow('ownerId and type are required');
    });

    test('should throw error for unsupported type', () => {
      expect(() => {
        new Fragment({
          ownerId: 'user123',
          type: 'application/pdf'
        });
      }).toThrow('Unsupported type: application/pdf');
    });

    test('should throw error for negative size', () => {
      expect(() => {
        new Fragment({
          ownerId: 'user123',
          type: 'text/plain',
          size: -1
        });
      }).toThrow('size must be a non-negative number');
    });
  });

  describe('isSupportedType', () => {
    test('should return true for supported text types', () => {
      expect(Fragment.isSupportedType('text/plain')).toBe(true);
      expect(Fragment.isSupportedType('text/markdown')).toBe(true);
      expect(Fragment.isSupportedType('text/html')).toBe(true);
    });

    test('should return true for supported image types', () => {
      expect(Fragment.isSupportedType('image/png')).toBe(true);
      expect(Fragment.isSupportedType('image/jpeg')).toBe(true);
      expect(Fragment.isSupportedType('image/webp')).toBe(true);
      expect(Fragment.isSupportedType('image/gif')).toBe(true);
    });

    test('should return true for supported JSON type', () => {
      expect(Fragment.isSupportedType('application/json')).toBe(true);
    });

    test('should return false for unsupported types', () => {
      expect(Fragment.isSupportedType('application/pdf')).toBe(false);
      expect(Fragment.isSupportedType('video/mp4')).toBe(false);
      expect(Fragment.isSupportedType('audio/mp3')).toBe(false);
    });
  });

  describe('mimeType getter', () => {
    test('should return the mime type without charset', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'text/plain; charset=utf-8'
      });
      
      expect(fragment.mimeType).toBe('text/plain');
    });
  });

  describe('isText getter', () => {
    test('should return true for text types', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'text/plain'
      });
      
      expect(fragment.isText).toBe(true);
    });

    test('should return false for non-text types', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'image/png'
      });
      
      expect(fragment.isText).toBe(false);
    });
  });

  describe('formats getter', () => {
    test('should return supported formats for text/markdown', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'text/markdown'
      });
      
      const expectedFormats = ['text/markdown', 'text/html', 'text/plain'];
      expect(fragment.formats).toEqual(expectedFormats);
    });

    test('should return supported formats for image/png', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'image/png'
      });
      
      const expectedFormats = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      expect(fragment.formats).toEqual(expectedFormats);
    });

    test('should return only itself for text/plain', () => {
      const fragment = new Fragment({
        ownerId: 'user123',
        type: 'text/plain'
      });
      
      expect(fragment.formats).toEqual(['text/plain']);
    });
  });
});
