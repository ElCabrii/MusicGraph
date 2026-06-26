import { useEffect, useState } from 'react';
import { api, type Recording } from '../api/client';

function formatDuration(ms: number | null): string {
  if (!ms) return 'N/A';
  const seconds = Math.round(ms / 1000);
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function Recordings() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getRecordings()
      .then(setRecordings)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Chargement...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h1>Morceaux</h1>
      {recordings.length === 0 ? (
        <p className="empty">Aucun morceau importé.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Date</th>
              <th>Durée</th>
              <th>Popularité</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {recordings.map((r) => (
              <tr key={r.mbid}>
                <td>{r.title}</td>
                <td>{r.firstReleaseDate ?? 'N/A'}</td>
                <td>{formatDuration(r.length)}</td>
                <td>{r.popularity}</td>
                <td>{r.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
