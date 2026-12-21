export default {
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
    testTimeout: 120000,
    coverage: {
      provider: 'v8',
      include: ['lib/**/*.js'],
      exclude: ['lib/protobuf/**'], // protoc-generated
      reporter: ['text', 'text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      // floor ~5 points under the measured value (stmts 97.7, branches 77.1)
      thresholds: { statements: 92, lines: 92, functions: 95, branches: 72 }
    }
  }
}
