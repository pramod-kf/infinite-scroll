export interface FeedItem {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface ItemsPage {
  data: FeedItem[];
  nextCursor: string | null;
  hasMore: boolean;
}
