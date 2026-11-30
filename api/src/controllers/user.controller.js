import * as userService from '../services/user.service.js';
import { getPagination } from '../utils/pagination.js';
import { paginated } from '../utils/response.js';

/** GET /api/admin/users */
export async function index(req, res) {
  const { search } = req.validated.query;
  const { page, perPage, offset, limit } = getPagination(req.validated.query);
  const { rows, total } = await userService.listUsers({ search, offset, limit });
  return paginated(res, req, { rows, total, page, perPage }, 'Users fetched successfully.');
}
