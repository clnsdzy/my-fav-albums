export interface Album {
  slug: string;
  legacy_rank?: number;
  archived?: boolean;
  year: number;
  rank: number;
  artist: string;
  album: string;
  rating: number; // 1-5
  image: string;
  summary: string;
  apple_url: string;
  spotify_id: string;
  youtube_music_url?: string;
  genre: string;
}

export interface CollectionView {
  search: string;
  position: number;
  slug: string;
  filtersOpen: boolean;
}
