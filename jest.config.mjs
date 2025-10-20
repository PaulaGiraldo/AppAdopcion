export default {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.mjs'],


  moduleNameMapper: {
    '\\.(css|less|sass|scss|pcss)$': '<rootDir>/test/__mocks__/styleMock.cjs',
    '\\.(png|jpg|jpeg|gif|svg|webp|avif)$': '<rootDir>/test/__mocks__/fileMock.cjs',
  },

  transform: {},
};
