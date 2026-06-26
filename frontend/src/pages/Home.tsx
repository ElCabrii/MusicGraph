import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, type StatsOverview } from '../api/client';

export function Home() {
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getStatsOverview()
      .then(setStats)
      .catch((err) => setError((err as Error).message));
  }, []);

  return (
    <div>
      <section className="hero">
        <h1>MusicGraph</h1>
        <p>
          Explorez les collaborations musicales à partir de données MusicBrainz,
          stockées et analysées dans un graphe Neo4j.
        </p>
        <div className="hero-actions">
          <Link to="/search" className="btn btn-primary">Rechercher un artiste</Link>
          <Link to="/graph" className="btn btn-secondary">Voir le graphe</Link>
        </div>
      </section>

      {error && <p className="error">{error}</p>}

      {stats && (
        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{stats.artists}</span>
            <span className="stat-label">Artistes</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.recordings}</span>
            <span className="stat-label">Morceaux</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.releases}</span>
            <span className="stat-label">Releases</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.collaborationRelations}</span>
            <span className="stat-label">Collaborations</span>
          </div>
        </section>
      )}
    </div>
  );
}
