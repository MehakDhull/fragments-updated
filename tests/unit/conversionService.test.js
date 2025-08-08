const { convertFragment, isConversionSupported } = require('../../src/services/conversionService');

describe('ConversionService', () => {
  describe('isConversionSupported', () => {
    test('should support text/plain to text/plain', () => {
      expect(isConversionSupported('text/plain', 'text/plain')).toBe(true);
    });

    test('should support markdown conversions', () => {
      expect(isConversionSupported('text/markdown', 'text/html')).toBe(true);
      expect(isConversionSupported('text/markdown', 'text/plain')).toBe(true);
      expect(isConversionSupported('text/markdown', 'text/markdown')).toBe(true);
    });

    test('should support HTML to plain text', () => {
      expect(isConversionSupported('text/html', 'text/plain')).toBe(true);
      expect(isConversionSupported('text/html', 'text/html')).toBe(true);
    });

    test('should support JSON conversions', () => {
      expect(isConversionSupported('application/json', 'text/plain')).toBe(true);
      expect(isConversionSupported('application/json', 'application/json')).toBe(true);
    });

    test('should support image conversions', () => {
      expect(isConversionSupported('image/png', 'image/jpeg')).toBe(true);
      expect(isConversionSupported('image/jpeg', 'image/png')).toBe(true);
      expect(isConversionSupported('image/webp', 'image/gif')).toBe(true);
    });

    test('should not support unsupported conversions', () => {
      expect(isConversionSupported('text/plain', 'image/png')).toBe(false);
      expect(isConversionSupported('application/pdf', 'text/plain')).toBe(false);
    });

    test('should handle invalid MIME types', () => {
      expect(isConversionSupported('invalid', 'text/plain')).toBe(false);
      expect(isConversionSupported('text/plain', 'invalid')).toBe(false);
    });
  });

  describe('convertFragment', () => {
    test('should return same data if types are identical', async () => {
      const data = Buffer.from('test data');
      const result = await convertFragment(data, 'text/plain', 'text/plain');
      expect(result).toBe(data);
    });

    describe('text conversions', () => {
      test('should convert markdown to HTML', async () => {
        const markdown = Buffer.from('# Hello\n\nThis is **bold** text.');
        const result = await convertFragment(markdown, 'text/markdown', 'text/html');
        
        const html = result.toString();
        expect(html).toContain('<h1>Hello</h1>');
        expect(html).toContain('<strong>bold</strong>');
      });

      test('should convert markdown to plain text', async () => {
        const markdown = Buffer.from('# Hello\n\nThis is **bold** text.');
        const result = await convertFragment(markdown, 'text/markdown', 'text/plain');
        
        const text = result.toString();
        expect(text).toContain('Hello');
        expect(text).toContain('bold');
        expect(text).not.toContain('#');
        expect(text).not.toContain('**');
      });

      test('should convert HTML to plain text', async () => {
        const html = Buffer.from('<h1>Hello</h1><p>This is <strong>bold</strong> text.</p>');
        const result = await convertFragment(html, 'text/html', 'text/plain');
        
        const text = result.toString();
        expect(text).toContain('Hello');
        expect(text).toContain('bold');
        expect(text).not.toContain('<h1>');
        expect(text).not.toContain('<strong>');
      });

      test('should convert JSON to plain text', async () => {
        const json = Buffer.from('{"message": "hello", "count": 42}');
        const result = await convertFragment(json, 'application/json', 'text/plain');
        
        const text = result.toString();
        expect(text).toContain('"message": "hello"');
        expect(text).toContain('"count": 42');
      });

      test('should handle invalid JSON gracefully', async () => {
        const invalidJson = Buffer.from('invalid json');
        
        await expect(convertFragment(invalidJson, 'application/json', 'text/plain'))
          .rejects.toThrow('Invalid JSON format');
      });
    });

    test('should throw error for unsupported conversions', async () => {
      const data = Buffer.from('test');
      
      await expect(convertFragment(data, 'text/plain', 'image/png'))
        .rejects.toThrow('Text conversion from text/plain to image/png is not supported');
    });

    test('should throw error for invalid MIME types', async () => {
      const data = Buffer.from('test');
      
      await expect(convertFragment(data, 'invalid/type', 'text/plain'))
        .rejects.toThrow('Conversion from invalid/type to text/plain is not supported');
    });
  });
});
