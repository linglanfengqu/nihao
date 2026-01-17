'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const CELL_SIZE = 30;

type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

type Tetromino = {
  shape: number[][];
  color: string;
};

const TETROMINOES: Record<TetrominoType, Tetromino> = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#00f0f0',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#f0f000',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#a000f0',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#00f000',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#f00000',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#0000f0',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#f0a000',
  },
};

type Position = {
  x: number;
  y: number;
};

type GamePiece = {
  shape: number[][];
  color: string;
  position: Position;
};

function createEmptyBoard(): (string | null)[][] {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => null)
  );
}

function getRandomTetromino(): Tetromino {
  const types: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const randomType = types[Math.floor(Math.random() * types.length)];
  return TETROMINOES[randomType];
}

export default function Tetris() {
  const [board, setBoard] = useState(createEmptyBoard());
  const [currentPiece, setCurrentPiece] = useState<GamePiece | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const dropIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const spawnPiece = useCallback(() => {
    const tetromino = getRandomTetromino();
    const newPiece: GamePiece = {
      shape: tetromino.shape,
      color: tetromino.color,
      position: {
        x: Math.floor(BOARD_WIDTH / 2) - Math.floor(tetromino.shape[0].length / 2),
        y: 0,
      },
    };

    if (checkCollision(newPiece, board)) {
      setGameOver(true);
      return null;
    }

    return newPiece;
  }, []);

  const checkCollision = (piece: GamePiece, currentBoard: (string | null)[][]): boolean => {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const newX = piece.position.x + x;
          const newY = piece.position.y + y;

          if (
            newX < 0 ||
            newX >= BOARD_WIDTH ||
            newY >= BOARD_HEIGHT ||
            (newY >= 0 && currentBoard[newY][newX])
          ) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const mergePieceToBoard = useCallback((piece: GamePiece, currentBoard: (string | null)[][]) => {
    const newBoard = currentBoard.map(row => [...row]);
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const boardY = piece.position.y + y;
          const boardX = piece.position.x + x;
          if (boardY >= 0) {
            newBoard[boardY][boardX] = piece.color;
          }
        }
      }
    }
    return newBoard;
  }, []);

  const clearLines = useCallback((currentBoard: (string | null)[][]) => {
    let linesCleared = 0;
    const newBoard = currentBoard.filter(row => {
      if (row.every(cell => cell !== null)) {
        linesCleared++;
        return false;
      }
      return true;
    });

    while (newBoard.length < BOARD_HEIGHT) {
      newBoard.unshift(Array.from({ length: BOARD_WIDTH }, () => null));
    }

    if (linesCleared > 0) {
      const points = [0, 100, 300, 500, 800];
      setScore(prev => prev + points[linesCleared]);
    }

    return newBoard;
  }, []);

  const movePiece = useCallback((deltaX: number, deltaY: number) => {
    if (!currentPiece || gameOver || isPaused) return false;

    const newPiece = {
      ...currentPiece,
      position: {
        x: currentPiece.position.x + deltaX,
        y: currentPiece.position.y + deltaY,
      },
    };

    if (!checkCollision(newPiece, board)) {
      setCurrentPiece(newPiece);
      return true;
    }

    return false;
  }, [currentPiece, board, gameOver, isPaused]);

  const rotatePiece = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    const rotated = currentPiece.shape[0].map((_, index) =>
      currentPiece.shape.map(row => row[index]).reverse()
    );

    const newPiece = {
      ...currentPiece,
      shape: rotated,
    };

    if (!checkCollision(newPiece, board)) {
      setCurrentPiece(newPiece);
    }
  }, [currentPiece, board, gameOver, isPaused]);

  const dropPiece = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    if (!movePiece(0, 1)) {
      const newBoard = mergePieceToBoard(currentPiece, board);
      const clearedBoard = clearLines(newBoard);
      setBoard(clearedBoard);
      
      const nextPiece = spawnPiece();
      setCurrentPiece(nextPiece);
    }
  }, [currentPiece, board, gameOver, isPaused, movePiece, mergePieceToBoard, clearLines, spawnPiece]);

  const hardDrop = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    let piece = currentPiece;
    while (true) {
      const newPiece = {
        ...piece,
        position: { ...piece.position, y: piece.position.y + 1 },
      };
      if (checkCollision(newPiece, board)) {
        break;
      }
      piece = newPiece;
    }

    const newBoard = mergePieceToBoard(piece, board);
    const clearedBoard = clearLines(newBoard);
    setBoard(clearedBoard);
    
    const nextPiece = spawnPiece();
    setCurrentPiece(nextPiece);
  }, [currentPiece, board, gameOver, isPaused, mergePieceToBoard, clearLines, spawnPiece]);

  const startGame = useCallback(() => {
    setBoard(createEmptyBoard());
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setGameStarted(true);
    const piece = spawnPiece();
    setCurrentPiece(piece);
  }, [spawnPiece]);

  const togglePause = useCallback(() => {
    if (!gameOver && gameStarted) {
      setIsPaused(prev => !prev);
    }
  }, [gameOver, gameStarted]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!gameStarted) return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          movePiece(-1, 0);
          break;
        case 'ArrowRight':
          e.preventDefault();
          movePiece(1, 0);
          break;
        case 'ArrowDown':
          e.preventDefault();
          movePiece(0, 1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          rotatePiece();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'P':
          e.preventDefault();
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [movePiece, rotatePiece, hardDrop, togglePause, gameStarted]);

  useEffect(() => {
    if (gameStarted && !gameOver && !isPaused) {
      dropIntervalRef.current = setInterval(() => {
        dropPiece();
      }, 1000);
    }

    return () => {
      if (dropIntervalRef.current) {
        clearInterval(dropIntervalRef.current);
      }
    };
  }, [dropPiece, gameOver, isPaused, gameStarted]);

  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);

    if (currentPiece) {
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            const boardY = currentPiece.position.y + y;
            const boardX = currentPiece.position.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              displayBoard[boardY][boardX] = currentPiece.color;
            }
          }
        }
      }
    }

    return displayBoard.map((row, y) => (
      <div key={y} className="flex">
        {row.map((cell, x) => (
          <div
            key={x}
            className="border border-gray-700"
            style={{
              width: CELL_SIZE,
              height: CELL_SIZE,
              backgroundColor: cell || '#1a1a1a',
            }}
          />
        ))}
      </div>
    ));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 p-8">
      <div className="flex flex-col items-center gap-6">
        <h1 className="text-4xl font-bold text-white">俄罗斯方块 (Tetris)</h1>
        
        <div className="flex gap-8">
          <div className="flex flex-col gap-4">
            <div className="border-4 border-gray-600 bg-black">
              {renderBoard()}
            </div>
            
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-2">
                Controls: ← → ↓ ↑(rotate) Space(drop) P(pause)
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 text-white">
            <div className="bg-gray-800 p-6 rounded-lg min-w-[200px]">
              <div className="text-xl font-bold mb-2">Score</div>
              <div className="text-3xl">{score}</div>
            </div>

            <div className="flex flex-col gap-2">
              {!gameStarted ? (
                <button
                  onClick={startGame}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition"
                >
                  Start Game
                </button>
              ) : (
                <>
                  <button
                    onClick={togglePause}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition"
                  >
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    onClick={startGame}
                    className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 px-6 rounded-lg transition"
                  >
                    Restart
                  </button>
                </>
              )}
            </div>

            {gameOver && (
              <div className="bg-red-600 p-4 rounded-lg text-center font-bold">
                Game Over!
              </div>
            )}

            {isPaused && !gameOver && (
              <div className="bg-yellow-600 p-4 rounded-lg text-center font-bold">
                Paused
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
