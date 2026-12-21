export default {
  test: {
    environment: 'node',
    testTimeout: 60000, // the test that runs `npm ls --all` can take longer than 5s on slow machines
    include: ['test/**/*.test.js']
  }
}
