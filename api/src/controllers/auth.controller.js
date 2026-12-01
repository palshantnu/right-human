import * as authService from '../services/auth.service.js';
import { success } from '../utils/response.js';

/** POST /api/login */
export async function login(req, res) {
  const { user, token, expiresIn } = await authService.login(req.validated.body);
  return success(
    res,
    {
      token,
      token_type: 'Bearer',
      expires_in: expiresIn,
      user,
      is_admin: user.isAdmin(),
    },
    'Login successful.',
  );
}

/** POST /api/logout */
export async function logout(req, res) {
  await authService.logout(req.auth);
  return success(res, null, 'Logged out successfully.');
}

/** GET /api/me */
export async function me(req, res) {
  return success(res, { user: req.user, is_admin: req.user.isAdmin() }, 'Authenticated user.');
}
