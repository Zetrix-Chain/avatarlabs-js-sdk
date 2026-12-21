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
      // floor ~5 points under the measured value (account: stmts 98.9, branches 76.8; web: 100)
      thresholds: { statements: 93, lines: 93, functions: 95, branches: 71 }
    }
  }
}
