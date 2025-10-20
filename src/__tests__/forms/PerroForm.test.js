import { validatePerroForm } from '../../utils/formTestHelpers';

describe('PerroForm', () => {
    test('should accept valid inputs', () => {
        const validInputs = {
            nombre: 'Fido',
            edad: 3,
            raza: 'Labrador',
            vacunas: true
        };
        expect(validatePerroForm(validInputs)).toBe(true);
    });

    test('should reject empty nombre', () => {
        const invalidInputs = {
            nombre: '',
            edad: 3,
            raza: 'Labrador',
            vacunas: true
        };
        expect(validatePerroForm(invalidInputs)).toBe(false);
    });

    test('should reject negative edad', () => {
        const invalidInputs = {
            nombre: 'Fido',
            edad: -1,
            raza: 'Labrador',
            vacunas: true
        };
        expect(validatePerroForm(invalidInputs)).toBe(false);
    });

    test('should reject invalid raza', () => {
        const invalidInputs = {
            nombre: 'Fido',
            edad: 3,
            raza: '',
            vacunas: true
        };
        expect(validatePerroForm(invalidInputs)).toBe(false);
    });

    test('should reject non-boolean vacunas', () => {
        const invalidInputs = {
            nombre: 'Fido',
            edad: 3,
            raza: 'Labrador',
            vacunas: 'yes'
        };
        expect(validatePerroForm(invalidInputs)).toBe(false);
    });
});