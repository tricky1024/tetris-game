import { useState, useEffect } from "react";

const ROWS = 20;
const COLS = 10;

// Tetris shapes
const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  L: [[1, 0], [1, 0], [1, 1]],
  J: [[0, 1], [0, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
};

function randomShape() {
  const keys = Object.keys(SHAPES);
  return SHAPES[keys[Math.floor(Math.random() * keys.length)]];
}

export default function Tetris() {
  const [grid, setGrid] = useState(
    Array.from({ length: ROWS }, () => Array(COLS).fill(0))
  );

  const [shape, setShape] = useState(randomShape());
  const [nextShape, setNextShape] = useState(randomShape());
  const [pos, setPos] = useState({ x: 3, y: 0 });

  // Game state
  const [running, setRunning] = useState(false); // start paused
  const [gameOver, setGameOver] = useState(false);

  // Scoring system
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [linesCleared, setLinesCleared] = useState(0);
const [highScores, setHighScores] = useState([]);
const [playerName, setPlayerName] = useState("");

  // Draw the falling piece
function drawGrid() {
  const newGrid = grid.map((r) => [...r]);

  // Draw the ghost first (so the real piece overwrites it)
  const ghostY = getGhostPosition();
  shape.forEach((row, dy) => {
    row.forEach((cell, dx) => {
      if (cell) {
        const y = ghostY + dy;
        const x = pos.x + dx;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          // Use 3 to represent ghost block
          if (newGrid[y][x] === 0) newGrid[y][x] = 3;
        }
      }
    });
  });

  // Draw the active falling piece normally
  shape.forEach((row, dy) => {
    row.forEach((cell, dx) => {
      if (cell) {
        const y = pos.y + dy;
        const x = pos.x + dx;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          newGrid[y][x] = 2;
        }
      }
    });
  });

  return newGrid;
}

  // Collision detection
  function collides(offsetY = 1, offsetX = 0) {
    return shape.some((row, dy) =>
      row.some((cell, dx) => {
        if (!cell) return false;
        const newY = pos.y + dy + offsetY;
        const newX = pos.x + dx + offsetX;

        if (newY >= ROWS) return true;
        if (newX < 0 || newX >= COLS) return true;
        if (grid[newY][newX] === 1) return true;
        return false;
      })
    );
  }

  // Merge falling piece into grid
  function mergePiece() {
    const newGrid = grid.map((r) => [...r]);
    shape.forEach((row, dy) => {
      row.forEach((cell, dx) => {
        if (cell) newGrid[pos.y + dy][pos.x + dx] = 1;
      });
    });
    return newGrid;
  }

  // Clear completed rows + scoring + leveling
  function clearRows(g) {
    let cleared = 0;

    const newGrid = g.filter((row) => {
      if (row.every((c) => c === 1)) {
        cleared++;
        return false;
      }
      return true;
    });

    while (newGrid.length < ROWS) newGrid.unshift(Array(COLS).fill(0));

    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800][cleared];
      setScore((s) => s + points * level);

      const total = linesCleared + cleared;
      setLinesCleared(total);
      setLevel(Math.floor(total / 10) + 1);
    }
    return newGrid;
  }

  // Rotation logic
  function rotate(matrix) {
    return matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
  }

  function collidesWithRotate(rotatedShape, offsetX = 0) {
    return rotatedShape.some((row, dy) =>
      row.some((cell, dx) => {
        if (!cell) return false;
        const newY = pos.y + dy;
        const newX = pos.x + dx + offsetX;

        if (newY >= ROWS) return true;
        if (newX < 0 || newX >= COLS) return true;
        if (grid[newY][newX] === 1) return true;

        return false;
      })
    );
  }

function getGhostPosition() {
  let ghostY = pos.y;

  // Drop the piece until collision would happen
  while (
    !shape.some((row, dy) =>
      row.some((cell, dx) => {
        if (!cell) return false;
        const newY = ghostY + dy + 1;
        const newX = pos.x + dx;

        // Would collide?
        if (newY >= ROWS) return true;
        if (grid[newY][newX] === 1) return true;

        return false;
      })
    )
  ) {
    ghostY++;
  }

  return ghostY;
}

  // Rotation handler
  function tryRotate() {
    const rotated = rotate(shape);

    if (!collidesWithRotate(rotated)) {
      setShape(rotated);
      return;
    }
    if (!collidesWithRotate(rotated, 1)) {
      setPos((p) => ({ ...p, x: p.x + 1 }));
      setShape(rotated);
      return;
    }
    if (!collidesWithRotate(rotated, -1)) {
      setPos((p) => ({ ...p, x: p.x - 1 }));
      setShape(rotated);
      return;
    }
  }


useEffect(() => {
  const saved = JSON.parse(localStorage.getItem("tetris-highscores")) || [];
  setHighScores(saved);
}, []);


  // Game loop (gravity)
  useEffect(() => {
    if (!running) return;

    const speed = Math.max(100, 500 - (level - 1) * 50);

    const timer = setInterval(() => {
      if (!collides(1, 0)) {
        setPos((p) => ({ ...p, y: p.y + 1 }));
      } else {
        const merged = mergePiece();
        const cleared = clearRows(merged);
        setGrid(cleared);

        // spawn next piece
        const newShape = nextShape;
        setShape(newShape);
        setNextShape(randomShape());
        setPos({ x: 3, y: 0 });

        // GAME OVER
        const collisionOnSpawn = newShape.some((row, dy) =>
          row.some(
            (cell, dx) =>
              cell && cleared[dy][3 + dx] === 1
          )
        );
        if (collisionOnSpawn) {
  setRunning(false);
  setGameOver(true);

  // Ask for name
  let name = prompt("Game Over! Enter your name:", playerName || "Player");
  if (!name) name = "Player";

  // Save name into state
  setPlayerName(name);

  // Create score entry
  const entry = { name, score };

  // Load existing scores
  const saved = JSON.parse(localStorage.getItem("tetris-highscores")) || [];

  // Insert, sort, and trim
  const updated = [...saved, entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  // Save back to localStorage
  localStorage.setItem("tetris-highscores", JSON.stringify(updated));

  // Update UI list
  setHighScores(updated);
}
      }
    }, speed);

    return () => clearInterval(timer);
  }, [grid, pos, shape, running, level]);

  // Keyboard controls
  useEffect(() => {
    const handle = (e) => {
      if (!running) return;

      if (e.key === "ArrowLeft" && !collides(0, -1)) {
        setPos((p) => ({ ...p, x: p.x - 1 }));
      }
      if (e.key === "ArrowRight" && !collides(0, 1)) {
        setPos((p) => ({ ...p, x: p.x + 1 }));
      }
      if (e.key === "ArrowDown" && !collides(1, 0)) {
        setPos((p) => ({ ...p, y: p.y + 1 }));
      }
      if (e.key === "ArrowUp") {
        tryRotate();
      }
    };

    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [pos, shape, running]);

  // Render next-piece preview
  function renderPreview(shape) {
    const box = Array.from({ length: 4 }, () => Array(4).fill(0));
    shape.forEach((row, dy) => {
      row.forEach((cell, dx) => {
        if (cell) box[dy][dx] = 1;
      });
    });
    return box;
  }

  // Game controls
  function startGame() {
    setGrid(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
    setShape(randomShape());
    setNextShape(randomShape());
    setPos({ x: 3, y: 0 });
    setScore(0);
    setLevel(1);
    setLinesCleared(0);
    setGameOver(false);
    setRunning(true);
  }


return (
  <div className="min-h-screen w-full bg-gray-900 flex flex-col items-center justify-start py-10">

    {/* GAME CONTROLS */}
    <div className="flex gap-4 mb-6">
      {!running && !gameOver && (
      <button
  className="px-4 py-2 bg-green-600 text-white rounded-lg shadow"
  onClick={startGame}
>
  Start
</button>
      )}

      {running && (
        <button
          className="px-4 py-2 bg-yellow-500 text-white rounded-lg shadow"
          onClick={() => setRunning(false)}
        >
          Pause
        </button>
      )}

      {!running && !gameOver && (
        <button
          className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow"
          onClick={() => setRunning(true)}
        >
          Resume
        </button>
      )}

      {gameOver && (
        <button
          className="px-4 py-2 bg-red-600 text-white rounded-lg shadow"
          onClick={startGame}
        >
          Restart
        </button>
      )}
    </div>

    {/* MAIN GAME FRAME */}
   <div className="flex flex-row gap-8 bg-gray-900 p-6 rounded-xl shadow-2xl border border-gray-700 items-end">

  {/* NEXT PIECE PREVIEW — bottom aligned */}
  <div className="flex flex-col items-center mb-[2px]">
    <h2 className="text-yellow-300 text-xl font-bold mb-3 text-center">Next</h2>

    <div
      className="grid gap-0 border border-gray-600 bg-gray-800 p-2 rounded-lg shadow-inner"
      style={{ gridTemplateColumns: "repeat(4, 24px)" }}
    >
      {renderPreview(nextShape).flat().map((cell, i) => (
        <div
          key={i}
          className={
            "w-6 h-6 border border-gray-700 rounded-sm " +
            (cell ? "bg-green-500" : "bg-gray-900")
          }
        />
      ))}
    </div>
  </div>

  {/* MAIN GRID */}
  <div className="flex flex-col items-center">
    <div
      className="grid gap-0 border border-gray-700 bg-black p-1 rounded-lg shadow-lg"
      style={{ gridTemplateColumns: `repeat(${COLS}, 24px)` }}
    >
      {drawGrid().flat().map((cell, i) => (
        <div
          key={i}
          className={
            "w-6 h-6 border border-gray-800 rounded-sm " +
            (cell === 1
  ? "bg-blue-500"
  : cell === 2
  ? "bg-red-500"
  : cell === 3
  ? "bg-white/20"     // <<< ghost piece (semi-transparent)
  : "bg-gray-900")
          }
        />
      ))}
    </div>
  </div>

  {/* SCORE + LEVEL PANEL */}
  <div className="flex flex-col items-start mb-[2px]">
    <div className="bg-gray-800 p-4 rounded-lg shadow-inner border border-gray-700 w-36">
      <p className="text-yellow-300 font-bold text-lg">Score</p>
      <p className="text-white text-xl mb-4">{score}</p>

      <p className="text-yellow-300 font-bold text-lg">Level</p>
      <p className="text-white text-xl">{level}</p>
<hr className="border-gray-600 my-3" />

<p className="text-yellow-300 font-bold text-lg">High Scores</p>

<ol className="text-white text-left text-sm mt-2">
  {highScores.length === 0 && <li>No scores yet</li>}
  {highScores.map((entry, i) => (
    <li key={i}>
      {i + 1}. {entry.name}: {entry.score}
    </li>
  ))}
</ol>    </div>
  </div>

</div>
  </div>
);

}