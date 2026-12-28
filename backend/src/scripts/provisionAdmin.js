/**
 * SECURE ADMIN PROVISIONING SCRIPT
 * Reads admin credentials from environment variables (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME)
 * or interactive CLI prompt. Contains zero hardcoded credentials.
 */
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/index.js';

async function promptIfMissing(rl, currentValue, label) {
  if (currentValue && currentValue.trim()) {
    return currentValue.trim();
  }
  const answer = await rl.question(`${label}: `);
  return answer.trim();
}

async function provisionAdmin() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[ADMIN] Cannot provision admin without a valid MONGODB_URI in backend/.env');
    process.exit(1);
  }

  const rl = readline.createInterface({ input, output });

  try {
    const name = await promptIfMissing(rl, process.env.ADMIN_NAME, 'Admin Full Name');
    const email = (await promptIfMissing(rl, process.env.ADMIN_EMAIL, 'Admin Email')).toLowerCase();
    const password = await promptIfMissing(
      rl,
      process.env.ADMIN_PASSWORD,
      'Admin Password (min 10 chars)'
    );

    if (!name || !email || password.length < 10) {
      throw new Error('Valid name, email, and password (minimum 10 characters) are required.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await User.findOneAndUpdate(
      { email },
      {
        name,
        email,
        passwordHash,
        role: 'superadmin',
        isEmailVerified: true,
        isActive: true,
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log(`[ADMIN] Provisioned superadmin user: ${admin.email} (id: ${admin._id})`);
  } finally {
    rl.close();
    await disconnectDB();
  }
}

provisionAdmin().catch((err) => {
  console.error('[ADMIN] Provisioning failed:', err.message);
  process.exit(1);
});
