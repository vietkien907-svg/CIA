// Thin wrapper nối backend/ với module activity/audit.logger.js độc lập
const { pool } = require('../config/db');
const { createAuditLogger } = require('../../../activity/audit.logger');

const { appendAuditLog, verifyAuditChain, computeHash } = createAuditLogger(pool);

module.exports = { appendAuditLog, verifyAuditChain, computeHash };
