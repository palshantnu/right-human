import { api, unwrap } from './client';

export const usersApi = {
  /** Laravel paginator: { data, current_page, last_page, per_page, total, from, to } */
  list: ({ page = 1, perPage = 15, search = '' } = {}) =>
    api
      .get('/api/admin/users', { params: { page, per_page: perPage, ...(search ? { search } : {}) } })
      .then(unwrap),
};
