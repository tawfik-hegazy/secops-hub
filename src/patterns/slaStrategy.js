'use strict';

class AppError extends Error {
  constructor(statusCode, message, code = 'APP_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Strategy Pattern (SRS Appendix B, MVC Class Diagram):
 * Encapsulates CVSS v3.1/v4.0 severity classification and SLA deadline calculation.
 */
class StandardCvssSlaStrategy {
  computeDeadline(cvssInput, createdAt = new Date()) {
    const score = Number(cvssInput);
    if (cvssInput === '' || cvssInput === null || cvssInput === undefined || Number.isNaN(score) || score < 0.0 || score > 10.0) {
      throw new AppError(400, 'CVSS must be between 0.0 and 10.0', 'INVALID_CVSS');
    }

    const rounded = Math.round(score * 10) / 10;
    let severity;
    let slaDays;

    if (rounded >= 9.0) {
      severity = 'CRITICAL';
      slaDays = 7;
    } else if (rounded >= 7.0) {
      severity = 'HIGH';
      slaDays = 14;
    } else if (rounded >= 4.0) {
      severity = 'MEDIUM';
      slaDays = 30;
    } else {
      severity = 'LOW';
      slaDays = 90;
    }

    const baseDate = createdAt instanceof Date ? createdAt : new Date(createdAt);
    const deadline = new Date(baseDate.getTime() + slaDays * 24 * 3600 * 1000);

    return {
      cvssScore: rounded,
      severity,
      slaDays,
      targetRemediationDate: deadline.toISOString()
    };
  }
}

module.exports = {
  AppError,
  StandardCvssSlaStrategy
};
