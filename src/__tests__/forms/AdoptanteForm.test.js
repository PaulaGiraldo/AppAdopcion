import { validateAdoptanteForm } from '../../utils/formTestHelpers';

describe('AdoptanteForm', () => {
    test('valid input', () => {
        const validInput = { name: 'John Doe', age: 30, email: 'john@example.com' };
        expect(validateAdoptanteForm(validInput)).toBe(true);
    });

    test('invalid name', () => {
        const invalidInput = { name: '', age: 30, email: 'john@example.com' };
        expect(validateAdoptanteForm(invalidInput)).toBe(false);
    });

    test('invalid age', () => {
        const invalidInput = { name: 'John Doe', age: -1, email: 'john@example.com' };
        expect(validateAdoptanteForm(invalidInput)).toBe(false);
    });

    test('invalid email', () => {
        const invalidInput = { name: 'John Doe', age: 30, email: 'invalid-email' };
        expect(validateAdoptanteForm(invalidInput)).toBe(false);
    });
});