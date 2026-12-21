export default {
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
    testTimeout: 120000,
    coverage: {
      provider: 'v8',
      include: ['lib/**/*.js'],
      reporter: ['text', 'text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      // floor ~5 points under the measured value (stmts 100, branches 94.7)
      thresholds: { statements: 95, lines: 95, functions: 95, branches: 89 }
    }
  }
}
