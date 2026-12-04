/**
 * Jest configuration.
 *
 * Tests run with Supabase and every external provider mocked, so no database,
 * credentials or network access are needed — see docs/testing.md.
 */
module.exports = {
  testEnvironment: 'node',

  collectCoverageFrom: [
    'src/**/*.js',
    // The Supabase client is replaced by a test double in every suite, so it is
    // never executed. Including it would report 0% for a file that by design
    // cannot be unit tested: it only reads env vars and calls createClient.
    '!src/config/supabaseClient.js',
  ],

  // A floor, not a target. Set just below the current numbers so an accidental
  // drop fails CI, while a small refactor does not. Raise it when coverage
  // rises; do not lower it to make a red build green.
  coverageThreshold: {
    global: {
      statements: 88,
      branches: 76,
      functions: 95,
      lines: 90,
    },
  },

  coverageReporters: ['text-summary', 'lcov'],
};
