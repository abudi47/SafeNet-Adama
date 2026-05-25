process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-safenet';

jest.mock('../../src/services/email.service', () => ({
  sendPasswordReset: jest.fn().mockResolvedValue(true),
  sendReportSubmissionConfirmation: jest.fn().mockResolvedValue(true),
  sendCaseAssignmentEmail: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../src/services/cloudinary.service', () => ({
  uploadFile: jest.fn().mockResolvedValue({ secure_url: 'https://example.com/test.jpg' }),
}));

jest.mock('../../src/config/socket', () => ({
  initSocket: jest.fn(),
  emitPublicReport: jest.fn(),
  emitAlertNew: jest.fn(),
  emitAlert: jest.fn(),
  emitCaseUpdate: jest.fn(),
  getIO: jest.fn(() => null),
}));

jest.mock('../../src/services/notification.service', () => ({
  registerFCMToken: jest.fn().mockResolvedValue(undefined),
  removeFCMToken: jest.fn().mockResolvedValue(undefined),
  sendPushToUsers: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../src/services/alertEscalation.service', () => ({
  startEscalationChecker: jest.fn(),
}));
