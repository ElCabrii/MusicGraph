import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  api,
  type Artist,
  type CollaborationPair,
  type StatsOverview,
  type TopRecording,
} from '../api/client';

export function Stats() {
  const [overview, setOverview] = useState<StatsOverview | null>(null);
  const [topArtists, setTopArtists] = useState<Artist[]>([]);
  const [topCollabs, setTopCollabs] = useState<CollaborationPair[]>([]);
  const [topGenres, setTopGenres] = useState<Array<{ name: string; count: number }>>([]);
  const [topRecordings, setTopRecordings] = useState<TopRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.getStatsOverview(),
      api.getTopArtists(),
      api.getTopCollaborations(),
      api.getTopGenres(),
      api.getTopRecordings(),
    ])
      .then(([ov, artists, collabs, genres, recordings]) => {
        setOverview(ov);
        setTopArtists(artists);
        setTopCollabs(collabs);
        setTopGenres(genres);
        setTopRecordings(recordings);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Chargement...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h1>Statistiques</h1>

      {overview && (
        <section className="stats-grid">
          {Object.entries(overview).map(([key, value]) => (
            <div key={key} className="stat-card">
              <span className="stat-value">{value}</span>
              <span className="stat-label">{key}</span>
            </div>
          ))}
        </section>
      )}

      <div className="stats-sections">
        <section>
          <h2>Top artistes connectés</h2>
          <ol>
            {topArtists.map((a) => (
              <li key={a.mbid}>
                <Link to={`/artists/${a.mbid}`}>{a.name}</Link>
                <span className="badge">pop. {a.popularity}</span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2>Top collaborations</h2>
          <ol>
            {topCollabs.map((c) => (
              <li key={`${c.artist1.mbid}-${c.artist2.mbid}`}>
                <Link to={`/artists/${c.artist1.mbid}`}>{c.artist1.name}</Link>
                {' & '}
                <Link to={`/artists/${c.artist2.mbid}`}>{c.artist2.name}</Link>
                <span className="badge">{c.count} morceaux</span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2>Top genres</h2>
          <ol>
            {topGenres.map((g) => (
              <li key={g.name}>
                {g.name} <span className="badge">{g.count}</span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2>Top morceaux (ponts)</h2>
          <ol>
            {topRecordings.map((r) => (
              <li key={r.mbid}>
                {r.title} <span className="badge">{r.artistCount} artistes</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
