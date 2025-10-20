function validateInput(input, type) {
    const validInputs = {
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        password: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/,
        username: /^[a-zA-Z0-9]{3,}$/,
    };

    return validInputs[type].test(input);
}

function generateTestCases() {
    return [
        { input: 'test@example.com', type: 'email', expected: true },
        { input: 'invalid-email', type: 'email', expected: false },
        { input: 'Password1', type: 'password', expected: true },
        { input: 'short', type: 'password', expected: false },
        { input: 'user123', type: 'username', expected: true },
        { input: 'us', type: 'username', expected: false },
    ];
}

export default {
    validateInput,
    generateTestCases,
};