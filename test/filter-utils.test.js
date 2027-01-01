const { regexFilter, textFilter, compareFilter } = require('../src/filter-utils.js');

describe('filter-utils', () => {
  describe('regexFilter', () => {
    test('matches case-insensitively and honors negate', () => {
      expect(regexFilter(false, 'abc', '123ABC456')).toBe(true);
      expect(regexFilter(true, 'abc', '123ABC456')).toBe(false);
      expect(regexFilter(false, 'xyz', '123ABC456')).toBe(false);
      expect(regexFilter(true, 'xyz', '123ABC456')).toBe(true);
    });

    test('handles undefined and null test values', () => {
      expect(regexFilter(false, 'abc', undefined)).toBe(false);
      expect(regexFilter(true, 'abc', undefined)).toBe(true);
      expect(regexFilter(false, 'abc', null)).toBe(false);
      expect(regexFilter(true, 'abc', null)).toBe(true);
    });

    test('matches numeric values and regex anchors', () => {
      expect(regexFilter(false, '^42', 420)).toBe(true);
      expect(regexFilter(false, '0$', 420)).toBe(true);
      expect(regexFilter(false, '^20$', 420)).toBe(false);
    });
  });

  describe('textFilter', () => {
    test('matches substrings case-insensitively and honors negate', () => {
      expect(textFilter(false, 'hello', 'Say Hello World')).toBe(true);
      expect(textFilter(true, 'hello', 'Say Hello World')).toBe(false);
      expect(textFilter(false, 'bye', 'Say Hello World')).toBe(false);
      expect(textFilter(true, 'bye', 'Say Hello World')).toBe(true);
    });

    test('strips HTML tags from both filter input and table value', () => {
      expect(textFilter(false, 'hello', '<b>Hello</b> <i>World</i>')).toBe(true);
      expect(textFilter(false, '<span>ell</span>', 'Hello World')).toBe(true);
      expect(textFilter(false, 'b', '<b>xyz</b>')).toBe(false);
    });

    test('treats regex metacharacters as literal text', () => {
      expect(textFilter(false, '10.0$', 'Price: 10.0$')).toBe(true);
      expect(textFilter(false, '.*?', 'Price: 10.0$')).toBe(false);
    });

    test('handles undefined, null, and empty filter input', () => {
      expect(textFilter(false, 'a', undefined)).toBe(false);
      expect(textFilter(true, 'a', undefined)).toBe(true);
      expect(textFilter(false, 'a', null)).toBe(false);
      expect(textFilter(false, '', 'anything')).toBe(true);
      expect(textFilter(false, '', '')).toBe(true);
    });
  });

  describe('compareFilter', () => {
    const eq = (a, b) => a === b;
    const gt = (a, b) => a < b;
    const lt = (a, b) => a > b;

    test('returns false for undefined and null test values', () => {
      expect(compareFilter(eq, '10', undefined)).toBe(false);
      expect(compareFilter(eq, '10', null)).toBe(false);
    });

    test('compares numeric strings including localized decimals and thousands separators', () => {
      expect(compareFilter(gt, '10', 20)).toBe(true);
      expect(compareFilter(lt, '10', 2)).toBe(true);
      expect(compareFilter(eq, '1.234,56', '1,234.56')).toBe(true);
      expect(compareFilter(gt, '1,5', '1.75')).toBe(true);
    });

    test('falls back to string comparison when either side is non-numeric', () => {
      expect(compareFilter(eq, 'apple', 'apple')).toBe(true);
      expect(compareFilter(gt, 'apple', 'banana')).toBe(true);
      expect(compareFilter(lt, '10', 'banana')).toBe(false);
      expect(compareFilter(gt, '10', 'banana')).toBe(true);
    });
  });
});
