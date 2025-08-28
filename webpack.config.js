const path = require('path');

module.exports = {
  entry: {
    "ephemeris-1.2.1-juliandate": './src/Ephemeris.js',
  },
  output: {
    filename: '[name].bundle.js',
    path: path.resolve(__dirname, 'build'),
    libraryTarget: 'umd',
    library: 'Ephemeris',
    libraryExport: 'default',
    globalObject: 'this',
    umdNamedDefine: true
  }
};