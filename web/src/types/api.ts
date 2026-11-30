/** Response envelope produced by the API (see api/src/utils/response.js). */
export type ApiEnvelope<T> = {
  status: boolean;
  message: string;
  data: T;
};

/** Laravel LengthAwarePaginator shape. */
export type Paginated<T> = {
  current_page: number;
  data: T[];
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  next_page_url: string | null;
  prev_page_url: string | null;
};

/** Laravel 422 body. */
export type ValidationErrors = Record<string, string[]>;

export type User = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type LoginResponse = {
  token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: User;
  is_admin: boolean;
};
