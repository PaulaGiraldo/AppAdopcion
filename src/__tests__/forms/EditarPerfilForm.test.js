import { validateEditarPerfil } from '../../utils/formTestHelpers';

describe('EditarPerfilForm', () => {
    test('valid input', () => {
        const validInput = { name: 'John Doe', email: 'john@example.com', age: 30 };
        expect(validateEditarPerfil(validInput)).toBe(true);
    });

    test('invalid email', () => {
        const invalidInput = { name: 'John Doe', email: 'invalid-email', age: 30 };
        expect(validateEditarPerfil(invalidInput)).toBe(false);
    });

    test('missing name', () => {
        const invalidInput = { email: 'john@example.com', age: 30 };
        expect(validateEditarPerfil(invalidInput)).toBe(false);
    });

    test('age below minimum', () => {
        const invalidInput = { name: 'John Doe', email: 'john@example.com', age: 15 };
        expect(validateEditarPerfil(invalidInput)).toBe(false);
    });

    test('age above maximum', () => {
        const invalidInput = { name: 'John Doe', email: 'john@example.com', age: 120 };
        expect(validateEditarPerfil(invalidInput)).toBe(false);
    });
});