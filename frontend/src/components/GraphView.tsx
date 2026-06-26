import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ForceGraph2D from 'react-force-graph-2d';
import type { GraphData } from '../api/client';

interface GraphViewProps {
  data: GraphData;
  height?: number;
}

const NODE_COLORS: Record<string, string> = {
  Artist: '#6366f1',
  Recording: '#22c55e',
  Release: '#f59e0b',
};

export function GraphView({ data, height = 500 }: GraphViewProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height });

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [height]);

  const handleNodeClick = useCallback(
    (node: { id?: string | number; type?: string }) => {
      if (node.type === 'Artist' && node.id) {
        navigate(`/artists/${node.id}`);
      }
    },
    [navigate],
  );

  if (data.nodes.length === 0) {
    return <p className="empty">Aucune donnée à afficher. Importez des artistes d'abord.</p>;
  }

  return (
    <div ref={containerRef} className="graph-container">
      <ForceGraph2D
        graphData={{
          nodes: data.nodes.map((n) => ({ ...n })),
          links: data.links.map((l) => ({ ...l })),
        }}
        width={dimensions.width}
        height={dimensions.height}
        nodeLabel="label"
        nodeColor={(node) => NODE_COLORS[(node as { type?: string }).type ?? ''] ?? '#94a3b8'}
        linkLabel="type"
        onNodeClick={handleNodeClick}
      />
    </div>
  );
}
