import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { Home } from './pages/Home';
import { Search } from './pages/Search';
import { Artists } from './pages/Artists';
import { ArtistDetail } from './pages/ArtistDetail';
import { Recordings } from './pages/Recordings';
import { Graph } from './pages/Graph';
import { Stats } from './pages/Stats';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header className="header">
          <NavLink to="/" className="logo">
            MusicGraph
          </NavLink>
          <nav className="nav">
            <NavLink to="/search">Recherche</NavLink>
            <NavLink to="/artists">Artistes</NavLink>
            <NavLink to="/recordings">Morceaux</NavLink>
            <NavLink to="/graph">Graphe</NavLink>
            <NavLink to="/stats">Statistiques</NavLink>
          </nav>
        </header>
        <main className="main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/artists" element={<Artists />} />
            <Route path="/artists/:id" element={<ArtistDetail />} />
            <Route path="/recordings" element={<Recordings />} />
            <Route path="/graph" element={<Graph />} />
            <Route path="/stats" element={<Stats />} />
          </Routes>
        </main>
        <footer className="footer">
          MusicGraph — MusicBrainz + Neo4j
        </footer>
      </div>
    </BrowserRouter>
  );
}
