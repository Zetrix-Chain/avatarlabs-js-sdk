export default {
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
    testTimeout: 120000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reporter: ['text', 'text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      // floor ~5 points under the measured value (account: stmts 98.9, branches 76.8; web: 100)
      thresholds: { statements: 95, lines: 95, functions: 95, branches: 95 }
    }
  }
}
