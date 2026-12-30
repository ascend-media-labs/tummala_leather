import { createMySqlModel } from './mysqlModel.js';

const User = createMySqlModel({
  name: 'User',
  tableName: 'users',
  hiddenFields: [
    'passwordHash',
    'emailVerificationTokenHash',
    'emailVerificationExpiresAt',
    'passwordResetTokenHash',
    'passwordResetExpiresAt',
    'mfaSecret',
  ],
  defaults: {
    role: 'customer',
    isEmailVerified: false,
    isActive: true,
    mfaEnabled: false,
    failedLoginAttempts: 0,
  },
  prepareDoc: (doc) => {
    if (doc.email) doc.email = String(doc.email).trim().toLowerCase();
    if (doc.name) doc.name = String(doc.name).trim();
    if (doc.phone) doc.phone = String(doc.phone).trim();
  },
  extractColumns: (doc) => ({
    name: doc.name || null,
    email: doc.email,
    phone: doc.phone || null,
    role: doc.role || 'customer',
    is_active: doc.isActive === false ? 0 : 1,
    is_verified: doc.isVerified ? 1 : 0,
  }),
});

export default User;
