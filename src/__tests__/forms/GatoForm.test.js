import { strictEqual } from 'assert';

describe('GatoForm', () => {
    it('should accept valid cat names', () => {
        const validNames = ['Mittens', 'Whiskers', 'Fluffy'];
        validNames.forEach(name => {
            strictEqual(validateCatName(name), true);
        });
    });

    it('should reject invalid cat names', () => {
        const invalidNames = ['', ' ', '123', 'Mittens123'];
        invalidNames.forEach(name => {
            strictEqual(validateCatName(name), false);
        });
    });

    it('should accept valid ages', () => {
        const validAges = [0, 1, 5, 10];
        validAges.forEach(age => {
            strictEqual(validateCatAge(age), true);
        });
    });

    it('should reject invalid ages', () => {
        const invalidAges = [-1, 15, 'five', ''];
        invalidAges.forEach(age => {
            strictEqual(validateCatAge(age), false);
        });
    });

    it('should accept valid breeds', () => {
        const validBreeds = ['Siamese', 'Persian', 'Maine Coon'];
        validBreeds.forEach(breed => {
            strictEqual(validateCatBreed(breed), true);
        });
    });

    it('should reject invalid breeds', () => {
        const invalidBreeds = ['', 'Unknown Breed', '123'];
        invalidBreeds.forEach(breed => {
            strictEqual(validateCatBreed(breed), false);
        });
    });
});