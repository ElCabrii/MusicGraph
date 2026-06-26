import { useEffect, useState } from 'react';
import { ArtistCard } from '../components/ArtistCard';
import { api, type Artist } from '../api/client';

export function Artists() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getArtists()
      .then(setArtists)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Chargement...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h1>Artistes importés</h1>
      {artists.length === 0 ? (
        <p className="empty">
          Aucun artiste importé. Utilisez la <a href="/search">recherche</a> pour en ajouter.
        </p>
      ) : (
        <div className="card-list">
          {artists.map((artist) => (
            <ArtistCard key={artist.mbid} artist={artist} />
          ))}
        </div>
      )}
    </div>
  );
}
