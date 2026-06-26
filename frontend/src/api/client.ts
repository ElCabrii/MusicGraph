const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    limit?: number;
    offset?: number;
  };
  error?: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });

  const body = (await response.json()) as ApiResponse<T> & { error?: string };

  if (!response.ok) {
    throw new Error(body.error ?? `Request failed: ${response.status}`);
  }

  return body.data;
}

export interface Artist {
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

export interface SearchArtist {
  mbid: string;
  name: string;
  country: string | null;
  type: string | null;
  beginDate: string | null;
  score: number | null;
  disambiguation: string | null;
}

export interface Recording {
  mbid: string;
  title: string;
  length: number | null;
  firstReleaseDate: string | null;
  popularity: number;
  source: string;
}

export interface Release {
  mbid: string;
  title: string;
  date: string | null;
  country: string | null;
  status: string | null;
  releaseType: string | null;
  coverArtUrl: string | null;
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

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface PathResult extends GraphData {
  length: number;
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

export interface CollaborationPair {
  artist1: Artist;
  artist2: Artist;
  count: number;
}

export interface TopRecording {
  mbid: string;
  title: string;
  artistCount: number;
}

export interface ImportResult {
  artistMbid: string;
  recordingsImported: number;
  releasesImported: number;
  collaborationsDetected: number;
  recordingReleaseLinks: number;
}

export const api = {
  searchArtists: (q: string) => request<SearchArtist[]>(`/api/search/artists?q=${encodeURIComponent(q)}`),
  importArtist: (mbid: string) =>
    request<ImportResult>('/api/import/artists', {
      method: 'POST',
      body: JSON.stringify({ mbid }),
    }),
  getArtists: () => request<Artist[]>('/api/artists'),
  getArtist: (id: string) => request<Artist>(`/api/artists/${id}`),
  getArtistRecordings: (id: string) => request<Recording[]>(`/api/artists/${id}/recordings`),
  getArtistReleases: (id: string) => request<Release[]>(`/api/artists/${id}/releases`),
  getArtistCollaborations: (id: string) => request<Artist[]>(`/api/artists/${id}/collaborations`),
  getRecordings: () => request<Recording[]>('/api/recordings'),
  getReleases: () => request<Release[]>('/api/releases'),
  getGraph: (limit = 200) => request<GraphData>(`/api/graph?limit=${limit}`),
  getArtistGraph: (id: string) => request<GraphData>(`/api/graph/artists/${id}`),
  getCollaborationGraph: () => request<GraphData>('/api/graph/collaborations'),
  getShortestPath: (from: string, to: string) =>
    request<PathResult>(`/api/graph/path?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  getStatsOverview: () => request<StatsOverview>('/api/stats/overview'),
  getTopArtists: () => request<Artist[]>('/api/stats/top-artists'),
  getTopCollaborations: () => request<CollaborationPair[]>('/api/stats/top-collaborations'),
  getTopGenres: () => request<Array<{ name: string; count: number }>>('/api/stats/top-genres'),
  getTopRecordings: () => request<TopRecording[]>('/api/stats/top-recordings'),
};
