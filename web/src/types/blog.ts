export type Post = {
  id: number;
  slug: string;
  title: string;
  excerpt?: string | null;
  /** HTML authored in the admin panel (trusted content). */
  content?: string | null;
  /** Relative storage path ("blogs/x.jpg") or absolute URL. */
  image?: string | null;
  image_alt?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  author_name?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};
