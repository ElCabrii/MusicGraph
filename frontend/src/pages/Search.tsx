import { useState } from 'react';
import { ArtistCard } from '../components/ArtistCard';
import { api, type SearchArtist } from '../api/client';

export function Search() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchArtist[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const data = await api.searchArtists(query.trim());
      setResults(data);
    } catch (err) {
      setError((err as Error).message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (mbid: string) => {
    setImporting(mbid);
    setError(null);
    setMessage(null);
    try {
      const result = await api.importArtist(mbid);
      setMessage(
        `Import réussi : ${result.recordingsImported} morceaux, ${result.releasesImported} releases, ${result.collaborationsDetected} collaborations, ${result.recordingReleaseLinks} liens morceau-release.`,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setImporting(null);
    }
  };

  return (
    <div>
      <h1>Recherche d'artistes</h1>
      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Daft Punk, Beyoncé, Stromae..."
          className="search-input"
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Recherche...' : 'Rechercher'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <div className="card-list">
        {results.map((artist) => (
          <ArtistCard
            key={artist.mbid}
            artist={artist}
            showImport
            onImport={handleImport}
            importing={importing === artist.mbid}
          />
        ))}
      </div>
    </div>
  );
}
