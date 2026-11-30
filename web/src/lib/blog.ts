/**
 * Blog data access. Errors from the API never break builds: lists fall back to [],
 * a missing post returns null (→ notFound()).
 */
import { cache } from 'react';
import { endpoints } from '@/config/endpoints';
import { ApiError, apiGetData } from '@/lib/api';
import type { Paginated } from '@/types/api';
import type { Post } from '@/types/blog';

export const getPosts = cache(async (): Promise<Post[]> => {
  try {
    const data = await apiGetData<Post[] | Paginated<Post>>(endpoints.blogs, { tags: ['posts'] });
    return Array.isArray(data) ? data : (data?.data ?? []);
  } catch (err) {
    console.warn(`[blog] could not load posts: ${(err as Error).message}`);
    return [];
  }
});

export const getPost = cache(async (slug: string): Promise<Post | null> => {
  try {
    return await apiGetData<Post>(endpoints.blog(slug), { tags: ['posts', `post:${slug}`] });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});
