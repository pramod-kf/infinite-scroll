import { Injectable } from '@nestjs/common';

export interface Item {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface ItemsPage {
  data: Item[];
  nextCursor: string | null;
  hasMore: boolean;
}

// More than 100 items so infinite scroll is easy to exercise (multiple pages at limit 20).
const TOTAL_ITEMS = 500;
const DATASET: Item[] = Array.from({ length: TOTAL_ITEMS }, (_, index) => {
  const id = index + 1;
  const createdAt = new Date(Date.UTC(2026, 0, 1, 0, id, 0)).toISOString();

  return {
    id: id.toString(),
    title: `Feed Item ${id}`,
    description: `This is the description for feed item ${id}.`,
    createdAt,
  };
});

@Injectable()
export class AppService {
  private readonly items = DATASET;

  getItems(cursor?: string, limit = 20): ItemsPage {
    const safeLimit = Math.max(1, Math.min(limit, 50));
    const startIndex = this.resolveStartIndex(cursor);
    const data = this.items.slice(startIndex, startIndex + safeLimit);
    const nextIndex = startIndex + data.length;
    const hasMore = nextIndex < this.items.length;

    return {
      data,
      nextCursor: hasMore ? this.items[nextIndex].id : null,
      hasMore,
    };
  }

  private resolveStartIndex(cursor?: string): number {
    if (!cursor) {
      return 0;
    }

    const index = this.items.findIndex((item) => item.id === cursor);
    return index >= 0 ? index : 0;
  }
}
