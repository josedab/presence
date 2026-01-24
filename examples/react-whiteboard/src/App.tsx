import { useState, useRef, useCallback } from 'react';
import {
  RoomProvider,
  useOthers,
  useSelf,
  useCursors,
  useMap,
  ConnectionStatus,
} from '@presence/react';

// Types
type WhiteboardPresence = {
  name: string;
  color: string;
  tool: 'pen' | 'eraser' | 'rectangle' | 'ellipse' | 'text';
};

interface Point {
  x: number;
  y: number;
}

interface Shape {
  id: string;
  type: 'path' | 'rectangle' | 'ellipse' | 'text';
  points?: Point[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  text?: string;
  color: string;
  strokeWidth: number;
  createdBy: string;
}

// Generate random user data
function getRandomColor() {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  return colors[Math.floor(Math.random() * colors.length)] ?? '#FF6B6B';
}

function getRandomName() {
  const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
  return names[Math.floor(Math.random() * names.length)] ?? 'Anonymous';
}

function Cursors() {
  const { cursors } = useCursors<WhiteboardPresence>();

  return (
    <svg className="cursors-layer">
      {Array.from(cursors.entries()).map(([userId, cursor]) => {
        if (cursor.user?.isSelf) return null;
        const presence = cursor.user?.presence;
        const name = presence?.name || 'Anonymous';
        const color = presence?.color || '#888';

        return (
          <g key={userId} transform={`translate(${cursor.x}, ${cursor.y})`}>
            <path
              d="M0 0 L0 16 L4 12 L8 20 L10 19 L6 11 L12 11 Z"
              fill={color}
              stroke="white"
              strokeWidth="1"
            />
            <rect
              x="12"
              y="16"
              width={name.length * 7 + 8}
              height="18"
              rx="4"
              fill={color}
            />
            <text x="16" y="29" fill="white" fontSize="11" fontWeight="500">
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function CollaboratorAvatars() {
  const others = useOthers<WhiteboardPresence>();
  const self = useSelf<WhiteboardPresence>();

  return (
    <div className="collaborators">
      {self && (
        <div
          className="avatar"
          style={{ backgroundColor: self.presence.color }}
          title={`${self.presence.name} (you)`}
        >
          {self.presence.name.charAt(0).toUpperCase()}
        </div>
      )}
      {others.map((user) => (
        <div
          key={user.id}
          className="avatar"
          style={{ backgroundColor: user.presence.color }}
          title={user.presence.name}
        >
          {user.presence.name.charAt(0).toUpperCase()}
        </div>
      ))}
    </div>
  );
}

function Whiteboard() {
  const self = useSelf<WhiteboardPresence>();
  const { updateCursor } = useCursors<WhiteboardPresence>();
  const { map: shapes, set: setShape, delete: deleteShape } = useMap<Shape>('shapes');

  const svgRef = useRef<SVGSVGElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [tool, setTool] = useState<WhiteboardPresence['tool']>('pen');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(3);

  const getCoordinates = useCallback((e: React.MouseEvent<SVGSVGElement>): Point => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };

    const rect = svg.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const point = getCoordinates(e);
      updateCursor({ x: e.clientX, y: e.clientY });

      if (isDrawing && tool === 'pen') {
        setCurrentPath((prev) => [...prev, point]);
      }
    },
    [getCoordinates, isDrawing, tool, updateCursor]
  );

  const handlePointerDown = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const point = getCoordinates(e);

      if (tool === 'pen') {
        setIsDrawing(true);
        setCurrentPath([point]);
      } else if (tool === 'eraser') {
        // Find and delete shape at this point
        const shapesArray = Array.from(shapes?.entries() ?? []);
        for (const [id, shape] of shapesArray) {
          if (shape.type === 'path' && shape.points) {
            // Simple hit test for paths
            for (const p of shape.points) {
              if (Math.abs(p.x - point.x) < 10 && Math.abs(p.y - point.y) < 10) {
                deleteShape(id);
                break;
              }
            }
          }
        }
      }
    },
    [getCoordinates, tool, shapes, deleteShape]
  );

  const handlePointerUp = useCallback(() => {
    if (isDrawing && currentPath.length > 1 && self) {
      const shapeId = `shape-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newShape: Shape = {
        id: shapeId,
        type: 'path',
        points: currentPath,
        color: strokeColor,
        strokeWidth,
        createdBy: self.connectionId,
      };
      setShape(shapeId, newShape);
    }
    setIsDrawing(false);
    setCurrentPath([]);
  }, [isDrawing, currentPath, self, strokeColor, strokeWidth, setShape]);

  const handlePointerLeave = useCallback(() => {
    updateCursor(null);
    handlePointerUp();
  }, [updateCursor, handlePointerUp]);

  const clearBoard = useCallback(() => {
    const shapeIds = Array.from(shapes?.keys() ?? []);
    for (const id of shapeIds) {
      deleteShape(id);
    }
  }, [shapes, deleteShape]);

  const pathToD = (points: Point[]): string => {
    if (points.length < 2) return '';
    return points.reduce((acc, point, i) => {
      if (i === 0) return `M ${point.x} ${point.y}`;
      return `${acc} L ${point.x} ${point.y}`;
    }, '');
  };

  const shapesArray = Array.from(shapes?.entries() ?? []);

  return (
    <div className="whiteboard-container">
      <div className="toolbar">
        <div className="tool-group">
          <button
            className={tool === 'pen' ? 'active' : ''}
            onClick={() => setTool('pen')}
            title="Pen"
          >
            ✏️
          </button>
          <button
            className={tool === 'eraser' ? 'active' : ''}
            onClick={() => setTool('eraser')}
            title="Eraser"
          >
            🧹
          </button>
        </div>

        <div className="tool-group">
          <label>Color:</label>
          <input
            type="color"
            value={strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
          />
        </div>

        <div className="tool-group">
          <label>Width:</label>
          <input
            type="range"
            min="1"
            max="20"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
          />
          <span>{strokeWidth}px</span>
        </div>

        <div className="tool-group">
          <button onClick={clearBoard} className="danger">
            🗑️ Clear
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        className="canvas"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        {/* Render saved shapes */}
        {shapesArray.map(([id, shape]) => {
          if (shape.type === 'path' && shape.points) {
            return (
              <path
                key={id}
                d={pathToD(shape.points)}
                fill="none"
                stroke={shape.color}
                strokeWidth={shape.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          }
          return null;
        })}

        {/* Render current drawing */}
        {isDrawing && currentPath.length > 1 && (
          <path
            d={pathToD(currentPath)}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.7}
          />
        )}
      </svg>

      <Cursors />

      <div className="shape-count">
        {shapesArray.length} shape{shapesArray.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}

function WhiteboardRoom() {
  return (
    <div className="app">
      <header className="header">
        <h1>🎨 Collaborative Whiteboard</h1>
        <div className="header-right">
          <CollaboratorAvatars />
          <ConnectionStatus />
        </div>
      </header>
      <Whiteboard />
    </div>
  );
}

export default function App() {
  const [userName] = useState(getRandomName);
  const [userColor] = useState(getRandomColor);

  const initialPresence: WhiteboardPresence = {
    name: userName,
    color: userColor,
    tool: 'pen',
  };

  return (
    <RoomProvider<WhiteboardPresence>
      roomId="whiteboard-demo"
      initialPresence={initialPresence}
    >
      <WhiteboardRoom />
    </RoomProvider>
  );
}
