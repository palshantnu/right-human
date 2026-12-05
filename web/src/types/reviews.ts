export type Review = { id: number; name: string; city: string | null; rating: number; title: string | null; review: string | null; source: string; date: string | null };
export type ReviewSummary = { average: number; count: number; breakdown: Record<string, number>; items: Review[] };
