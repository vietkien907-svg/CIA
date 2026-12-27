// Entry point thư mục activity/ — Export State Machine + Audit Logger
const workflow = require('./workflow.machine');
const audit = require('./audit.logger');
const gpsPolicy = require('./gps.policy');

module.exports = {
  ...workflow,
  ...audit,
  ...gpsPolicy,
};
