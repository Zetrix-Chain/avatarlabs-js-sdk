export default {
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
    testTimeout: 120000,
    coverage: {
      provider: 'v8',
      include: ['lib/**/*.js'],
      exclude: ['lib/vendor/nacl*'], // vendored tweetnacl
      reporter: ['text', 'text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      // floor ~5 points under the measured value (100%)
      thresholds: { statements: 95, lines: 95, functions: 95, branches: 95 }
    }
  }
}
