import { Link } from 'react-router-dom';
import type { Artist, SearchArtist } from '../api/client';

interface ArtistCardProps {
  artist: Artist | SearchArtist;
  showImport?: boolean;
  onImport?: (mbid: string) => void;
  importing?: boolean;
}

export function ArtistCard({ artist, showImport, onImport, importing }: ArtistCardProps) {
  const isSearch = 'score' in artist;

  return (
    <div className="card">
      <div className="card-header">
        <h3>
          {!isSearch ? (
            <Link to={`/artists/${artist.mbid}`}>{artist.name}</Link>
          ) : (
            artist.name
          )}
        </h3>
        {showImport && onImport && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={importing}
            onClick={() => onImport(artist.mbid)}
          >
            {importing ? 'Import...' : 'Importer'}
          </button>
        )}
      </div>
      <dl className="meta-grid">
        <dt>MBID</dt>
        <dd className="mono">{artist.mbid}</dd>
        <dt>Pays</dt>
        <dd>{artist.country ?? 'N/A'}</dd>
        <dt>Type</dt>
        <dd>{artist.type ?? 'N/A'}</dd>
        <dt>Début</dt>
        <dd>{artist.beginDate ?? 'N/A'}</dd>
        {isSearch && (
          <>
            <dt>Score</dt>
            <dd>{artist.score ?? 'N/A'}</dd>
          </>
        )}
        {'disambiguation' in artist && artist.disambiguation && (
          <>
            <dt>Info</dt>
            <dd>{artist.disambiguation}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
