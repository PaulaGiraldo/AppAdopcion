import { strictEqual } from 'assert';

describe('ReestablecerForm', () => {
    it('should accept valid email', () => {
        const email = 'test@example.com';
        strictEqual(isValidEmail(email), true);
    });

    it('should reject invalid email without @', () => {
        const email = 'testexample.com';
        strictEqual(isValidEmail(email), false);
    });

    it('should reject invalid email without domain', () => {
        const email = 'test@.com';
        strictEqual(isValidEmail(email), false);
    });

    it('should reject empty email', () => {
        const email = '';
        strictEqual(isValidEmail(email), false);
    });

    it('should reject email exceeding length limit', () => {
        const email = 'a'.repeat(256) + '@example.com';
        strictEqual(isValidEmail(email), false);
    });
});

function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}