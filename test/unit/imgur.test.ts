import { describe, expect, it } from 'vitest';

import { validateIconFile } from '../../server/utils/imgur';

describe('validateIconFile', () => {
  it('accepts supported image types within 2 MB', () => {
    expect(validateIconFile('image/png', 1024)).toBeNull();
    expect(validateIconFile('image/jpeg', 2048)).toBeNull();
    expect(validateIconFile('image/gif', 4096)).toBeNull();
  });

  it('rejects unsupported types and oversized files', () => {
    expect(validateIconFile('application/pdf', 1024)).toBe('Unsupported image format');
    expect(validateIconFile(undefined, 1024)).toBe('Unsupported image format');
    expect(validateIconFile('image/png', 0)).toBe('Image must be smaller than 2 MB');
    expect(validateIconFile('image/png', 3 * 1024 * 1024)).toBe('Image must be smaller than 2 MB');
  });
});
