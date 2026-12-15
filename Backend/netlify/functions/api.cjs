const serverless = require('serverless-http');
const { createApp } = require('../../app');

const app = createApp({ enableCors: false });

module.exports.handler = serverless(app);
