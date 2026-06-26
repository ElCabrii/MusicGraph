import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GraphView } from '../components/GraphView';
import { api, type Artist, type GraphData } from '../api/client';

type GraphMode = 'full' | 'collaborations' | 'artist' | 'path';

export function Graph() {
  const [searchParams] = useSearchParams();
  const artistId = searchParams.get('artist');
  const [mode, setMode] = useState<GraphMode>(artistId ? 'artist' : 'full');
  const [data, setData] = useState<GraphData>({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [pathFrom, setPathFrom] = useState('');
  const [pathTo, setPathTo] = useState('');
  const [pathInfo, setPathInfo] = useState<string | null>(null);

  useEffect(() => {
    api.getArtists().then(setArtists).catch(() => setArtists([]));
  }, []);

  useEffect(() => {
    if (mode === 'path') {
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setPathInfo(null);

    const fetcher =
      mode === 'collaborations'
        ? api.getCollaborationGraph
        : mode === 'artist' && artistId
          ? () => api.getArtistGraph(artistId)
          : () => api.getGraph();

    fetcher()
      .then(setData)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [mode, artistId]);

  const handleFindPath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pathFrom || !pathTo) return;

    setLoading(true);
    setError(null);
    setPathInfo(null);

    try {
      const result = await api.getShortestPath(pathFrom, pathTo);
      setData({ nodes: result.nodes, links: result.links });
      setPathInfo(`Chemin trouvé : ${result.length} relation(s)`);
      setMode('path');
    } catch (err) {
      setError((err as Error).message);
      setData({ nodes: [], links: [] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Visualisation du graphe</h1>

      <section className="path-finder">
        <h2>Chemin entre deux artistes</h2>
        <form onSubmit={handleFindPath} className="path-form">
          <select value={pathFrom} onChange={(e) => setPathFrom(e.target.value)} className="search-input">
            <option value="">Artiste source</option>
            {artists.map((a) => (
              <option key={a.mbid} value={a.mbid}>
                {a.name}
              </option>
            ))}
          </select>
          <select value={pathTo} onChange={(e) => setPathTo(e.target.value)} className="search-input">
            <option value="">Artiste cible</option>
            {artists.map((a) => (
              <option key={a.mbid} value={a.mbid}>
                {a.name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary" disabled={!pathFrom || !pathTo || loading}>
            Trouver le chemin
          </button>
        </form>
        {pathInfo && <p className="success">{pathInfo}</p>}
      </section>

      <div className="tabs">
        <button
          type="button"
          className={mode === 'full' ? 'tab active' : 'tab'}
          onClick={() => setMode('full')}
        >
          Graphe complet
        </button>
        <button
          type="button"
          className={mode === 'collaborations' ? 'tab active' : 'tab'}
          onClick={() => setMode('collaborations')}
        >
          Collaborations
        </button>
        {artistId && (
          <button
            type="button"
            className={mode === 'artist' ? 'tab active' : 'tab'}
            onClick={() => setMode('artist')}
          >
            Artiste sélectionné
          </button>
        )}
        {pathInfo && (
          <button
            type="button"
            className={mode === 'path' ? 'tab active' : 'tab'}
            onClick={() => setMode('path')}
          >
            Chemin trouvé
          </button>
        )}
      </div>

      {loading && <p>Chargement du graphe...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && <GraphView data={data} height={600} />}
    </div>
  );
}
