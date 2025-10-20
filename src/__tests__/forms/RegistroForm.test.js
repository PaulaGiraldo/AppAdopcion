import { validateRegistroForm } from '@/../utils/formTestHelpers';

test('RegistroForm - valid input', () => {
    const validInput = { username: 'testUser', password: 'Test@123', email: 'test@example.com' };
    expect(validateRegistroForm(validInput)).toBe(true);
});

test('RegistroForm - invalid username', () => {
    const invalidInput = { username: '', password: 'Test@123', email: 'test@example.com' };
    expect(validateRegistroForm(invalidInput)).toBe(false);
});

test('RegistroForm - invalid password', () => {
    const invalidInput = { username: 'testUser', password: '123', email: 'test@example.com' };
    expect(validateRegistroForm(invalidInput)).toBe(false);
});

test('RegistroForm - invalid email', () => {
    const invalidInput = { username: 'testUser', password: 'Test@123', email: 'invalidEmail' };
    expect(validateRegistroForm(invalidInput)).toBe(false);
});