// Differs from the DB time zone (UTC) on purpose, to catch code mixing them up.
// Has no DST, so every day is 24 hours long.
process.env.TZ = 'Asia/Tokyo';

module.exports = {
  rootDir: '..',
  testEnvironment: 'node',
  testRegex: 'test/.*\\.e2e-spec\\.ts$',
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  moduleNameMapper: { '^src/(.*)$': '<rootDir>/src/$1' },
  globalSetup: '<rootDir>/test/global-setup.ts',
  // All the suites share one database
  maxWorkers: 1,
};
