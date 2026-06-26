import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Artist, type Recording, type Release } from '../api/client';

type Tab = 'recordings' | 'releases' | 'collaborations';

export function ArtistDetail() {
  const { id } = useParams<{ id: string }>();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [collaborations, setCollaborations] = useState<Artist[]>([]);
  const [tab, setTab] = useState<Tab>('recordings');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api.getArtist(id),
      api.getArtistRecordings(id),
      api.getArtistReleases(id),
      api.getArtistCollaborations(id),
    ])
      .then(([a, rec, rel, collab]) => {
        setArtist(a);
        setRecordings(rec);
        setReleases(rel);
        setCollaborations(collab);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p>Chargement...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!artist) return <p>Artiste introuvable.</p>;

  return (
    <div>
      <h1>{artist.name}</h1>
      <dl className="meta-grid detail-meta">
        <dt>MBID</dt>
        <dd className="mono">{artist.mbid}</dd>
        <dt>Type</dt>
        <dd>{artist.type ?? 'N/A'}</dd>
        <dt>Pays</dt>
        <dd>{artist.country ?? 'N/A'}</dd>
        <dt>Activité</dt>
        <dd>
          {artist.beginDate ?? '?'} — {artist.endDate ?? 'présent'}
        </dd>
        <dt>Popularité</dt>
        <dd>{artist.popularity}</dd>
      </dl>

      <div className="tabs">
        <button
          type="button"
          className={tab === 'recordings' ? 'tab active' : 'tab'}
          onClick={() => setTab('recordings')}
        >
          Morceaux ({recordings.length})
        </button>
        <button
          type="button"
          className={tab === 'releases' ? 'tab active' : 'tab'}
          onClick={() => setTab('releases')}
        >
          Releases ({releases.length})
        </button>
        <button
          type="button"
          className={tab === 'collaborations' ? 'tab active' : 'tab'}
          onClick={() => setTab('collaborations')}
        >
          Collaborations ({collaborations.length})
        </button>
      </div>

      {tab === 'recordings' && (
        <ul className="item-list">
          {recordings.map((r) => (
            <li key={r.mbid}>
              <strong>{r.title}</strong>
              <span>{r.firstReleaseDate ?? 'N/A'}</span>
              {r.length ? <span>{Math.round(r.length / 1000)}s</span> : <span>N/A</span>}
              <span className="badge">pop. {r.popularity}</span>
            </li>
          ))}
        </ul>
      )}

      {tab === 'releases' && (
        <ul className="item-list release-list">
          {releases.map((r) => (
            <li key={r.mbid} className="release-item">
              {r.coverArtUrl ? (
                <img
                  src={r.coverArtUrl}
                  alt={`Pochette ${r.title}`}
                  className="cover-thumb"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="cover-placeholder">N/A</div>
              )}
              <div>
                <strong>{r.title}</strong>
                <div>
                  <span>{r.date ?? 'N/A'}</span>
                  <span>{r.releaseType ?? 'N/A'}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === 'collaborations' && (
        <ul className="item-list">
          {collaborations.map((c) => (
            <li key={c.mbid}>
              <Link to={`/artists/${c.mbid}`}>{c.name}</Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt">
        <Link to={`/graph?artist=${artist.mbid}`}>Voir le graphe de cet artiste</Link>
      </p>
    </div>
  );
}
