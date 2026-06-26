export interface ArtistNode {
  mbid: string;
  name: string;
  type: string | null;
  country: string | null;
  gender: string | null;
  beginDate: string | null;
  endDate: string | null;
  disambiguation: string | null;
  popularity: number;
}

export interface RecordingNode {
  mbid: string;
  title: string;
  length: number | null;
  firstReleaseDate: string | null;
  popularity: number;
  source: string;
}

export interface ReleaseNode {
  mbid: string;
  title: string;
  date: string | null;
  country: string | null;
  status: string | null;
  releaseType: string | null;
  coverArtUrl: string | null;
}

export interface LabelNode {
  mbid: string;
  name: string;
  country: string | null;
}

export interface GenreNode {
  name: string;
}

export interface AreaNode {
  mbid: string;
  name: string;
  type: string | null;
}

export interface ArtistCredit {
  mbid: string;
  name: string;
  role: 'primary' | 'featured';
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
}

export interface GraphLink {
  source: string;
  target: string;
  type: string;
}

export interface PathResult {
  nodes: GraphNode[];
  links: GraphLink[];
  length: number;
}

export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    limit?: number;
    offset?: number;
  };
}

export interface SearchArtistResult {
  mbid: string;
  name: string;
  country: string | null;
  type: string | null;
  beginDate: string | null;
  score: number | null;
  disambiguation: string | null;
}

export interface CollaborationPair {
  artist1: ArtistNode;
  artist2: ArtistNode;
  count: number;
}

export interface StatsOverview {
  artists: number;
  recordings: number;
  releases: number;
  labels: number;
  genres: number;
  performedRelations: number;
  featuredRelations: number;
  collaborationRelations: number;
}

export interface TopRecording {
  mbid: string;
  title: string;
  artistCount: number;
}
