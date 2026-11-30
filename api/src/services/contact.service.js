import { logger } from '../utils/logger.js';

/**
 * Placeholder: receives a validated contact form submission.
 * TODO: persist to the existing Laravel contacts table and/or send mail, matching the old behaviour.
 */
export async function submitContact(submission) {
  logger.info(`Contact form submission received (${submission.subject ?? "no subject"})`);
}
