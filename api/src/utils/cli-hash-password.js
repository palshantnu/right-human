// Usage: npm run hash:password -w api -- "secret"
import { hashPassword, verifyPassword } from './password.js';

const plain = process.argv[2];
if (!plain) {
  console.error('Usage: npm run hash:password -w api -- "<password>"');
  process.exit(1);
}
const hash = await hashPassword(plain);
console.log(hash);
console.log('verifies:', await verifyPassword(plain, hash));
