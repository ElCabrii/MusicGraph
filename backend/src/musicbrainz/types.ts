export interface MbLifeSpan {
  begin?: string | null;
  end?: string | null;
}

export interface MbArea {
  id: string;
  name: string;
  type?: string | null;
  'iso-3166-1-codes'?: string[];
}

export interface MbTag {
  name: string;
  count?: number;
}

export interface MbArtist {
  id: string;
  name: string;
  type?: string | null;
  country?: string | null;
  gender?: string | null;
  'life-span'?: MbLifeSpan;
  disambiguation?: string | null;
  area?: MbArea;
  tags?: MbTag[];
  genres?: MbTag[];
  score?: number;
}

export interface MbArtistCreditEntry {
  artist: MbArtist;
  name?: string;
  joinphrase?: string;
}

export interface MbArtistCredit {
  name?: string;
  'artist-credit'?: MbArtistCreditEntry[];
}

export interface MbRelation {
  type: string;
  'type-id'?: string;
  direction?: string;
  'target-type'?: string;
  artist?: MbArtist;
}

export interface MbRecording extends MbArtistCredit {
  id: string;
  title: string;
  length?: number | null;
  'first-release-date'?: string | null;
  score?: number;
  relations?: MbRelation[];
}

export interface MbTrack {
  id?: string;
  title?: string;
  length?: number | null;
  recording?: Pick<MbRecording, 'id' | 'title' | 'length'>;
}

export interface MbMedium {
  format?: string | null;
  'track-count'?: number;
  tracks?: MbTrack[];
}

export interface MbRelease {
  id: string;
  title: string;
  date?: string | null;
  country?: string | null;
  status?: string | null;
  'release-group'?: { 'primary-type'?: string | null };
  'label-info'?: Array<{
    label?: { id: string; name: string; country?: string | null };
  }>;
  'cover-art-archive'?: { front?: boolean };
  'track-count'?: number;
  media?: MbMedium[];
  recordings?: MbRecording[];
}

export interface MbSearchResponse {
  artists?: MbArtist[];
  recordings?: MbRecording[];
  releases?: MbRelease[];
  count?: number;
  offset?: number;
}

export interface MbBrowseResponse<T> {
  recordings?: T[];
  releases?: T[];
  'recording-count'?: number;
  'release-count'?: number;
  offset?: number;
}
