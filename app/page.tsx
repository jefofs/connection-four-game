'use client';

import React, { useState, useEffect } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  runTransaction,
} from 'firebase/firestore';

declare const __firebase_config: string | undefined;
declare const __app_id: string | undefined;
declare const __initial_auth_token: string | undefined;

function getFirebaseConfig() {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
      return JSON.parse(__firebase_config);
    } catch {
      // cai para variáveis de ambiente
    }
  }

  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
  };
}

const firebaseConfig = getFirebaseConfig();
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' && __app_id ? __app_id : 'default-app-id';

const ROWS = 6;
const COLS = 7;

type Player = 'R' | 'Y' | null;
type WinnerState = 'R' | 'Y' | 'DRAW' | null;

interface ScoreboardData {
  R: number;
  Y: number;
  draws: number;
}

interface RoomState {
  code: string;
  board: Player[];
  turn: Exclude<Player, null>;
  winner: WinnerState;
  playerR: string;
  playerY: string | null;
  scores: ScoreboardData;
}

function createEmptyBoard(): Player[] {
  return Array(ROWS * COLS).fill(null);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function checkWinner(
  board: Player[],
  row: number,
  col: number,
  player: Exclude<Player, null>
): boolean {
  const directions: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (const [dRow, dCol] of directions) {
    let count = 1;

    let r = row + dRow;
    let c = col + dCol;
    while (
      r >= 0 &&
      r < ROWS &&
      c >= 0 &&
      c < COLS &&
      board[r * COLS + c] === player
    ) {
      count++;
      r += dRow;
      c += dCol;
    }

    r = row - dRow;
    c = col - dCol;
    while (
      r >= 0 &&
      r < ROWS &&
      c >= 0 &&
      c < COLS &&
      board[r * COLS + c] === player
    ) {
      count++;
      r -= dRow;
      c -= dCol;
    }

    if (count >= 4) return true;
  }

  return false;
}

function isBoardFull(board: Player[]): boolean {
  return board.every((cell) => cell !== null);
}

interface LobbyProps {
  error: string;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
}

const Lobby: React.FC<LobbyProps> = ({ error, onCreateRoom, onJoinRoom }) => {
  const [inputCode, setInputCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onJoinRoom(inputCode.trim().toUpperCase());
  };

  return (
    <div className="my-5 text-center">
      <div className="mb-4">
        <button
          type="button"
          onClick={onCreateRoom}
          className="px-4 py-2 text-base bg-gray-200 border border-gray-500 cursor-pointer hover:bg-gray-300"
        >
          Criar Nova Sala
        </button>
      </div>

      <p className="my-3 text-gray-600 text-sm">— ou —</p>

      <form onSubmit={handleSubmit} className="flex justify-center items-center gap-2">
        <input
          type="text"
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value.toUpperCase())}
          placeholder="Código"
          maxLength={6}
          className="w-32 px-2 py-2 text-base text-center uppercase border border-gray-500 bg-white"
        />
        <button
          type="submit"
          className="px-4 py-2 text-base bg-gray-200 border border-gray-500 cursor-pointer hover:bg-gray-300"
        >
          Entrar na Sala
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
};

interface ScoreboardProps {
  scores: ScoreboardData;
}

const Scoreboard: React.FC<ScoreboardProps> = ({ scores }) => {
  return (
    <div className="flex justify-around items-center border border-gray-400 bg-gray-50 p-2 mb-3 text-sm font-bold">
      <span className="text-red-700">Vermelho: {scores.R}</span>
      <span className="text-gray-700">Empates: {scores.draws}</span>
      <span className="text-yellow-700">Amarelo: {scores.Y}</span>
    </div>
  );
};

interface CellProps {
  value: Player;
  row: number;
  col: number;
  disabled: boolean;
  onClick: () => void;
}

const Cell: React.FC<CellProps> = ({ value, row, col, disabled, onClick }) => {
  let colorClass = 'bg-white';
  let colorName = 'vazio';
  if (value === 'R') {
    colorClass = 'bg-red-600';
    colorName = 'vermelho';
  }
  if (value === 'Y') {
    colorClass = 'bg-yellow-400';
    colorName = 'amarelo';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Linha ${row + 1}, coluna ${col + 1}, ${colorName}`}
      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-blue-950 ${colorClass} ${
        disabled ? 'cursor-default' : 'cursor-pointer'
      }`}
    />
  );
};

interface BoardProps {
  board: Player[];
  disabled: boolean;
  onColumnClick: (col: number) => void;
}

const Board: React.FC<BoardProps> = ({ board, disabled, onColumnClick }) => {
  return (
    <div className="inline-grid grid-cols-7 gap-1 sm:gap-1.5 bg-blue-700 border-4 border-blue-950 p-2 mb-3">
      {board.map((value, index) => {
        const row = Math.floor(index / COLS);
        const col = index % COLS;
        return (
          <Cell
            key={index}
            value={value}
            row={row}
            col={col}
            disabled={disabled}
            onClick={() => onColumnClick(col)}
          />
        );
      })}
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [myColor, setMyColor] = useState<Exclude<Player, null> | null>(null);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Erro ao autenticar:', err);
        setError('Erro ao conectar ao servidor.');
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !roomCode) return;

    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'lig4_rooms', roomCode);
    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setRoomState(snapshot.data() as RoomState);
          setError('');
        } else {
          setRoomState(null);
          setRoomCode(null);
          setMyColor(null);
          setError('A sala foi encerrada ou não existe mais.');
        }
      },
      (err) => {
        console.error('Erro ao sincronizar sala:', err);
        setError('Erro de conexão com a sala.');
      }
    );

    return () => unsubscribe();
  }, [user, roomCode]);

  const getRoomRef = (code: string) =>
    doc(db, 'artifacts', appId, 'public', 'data', 'lig4_rooms', code);

  const handleCreateRoom = async () => {
    console.log('clique criar sala', { hasUser: Boolean(user), uid: user?.uid });
    if (!user) {
      setError('Aguarde a conexão...');
      return;
    }
    setError('');
    const code = generateRoomCode();
    console.log('a gravar sala', code);

    const initialRoom: RoomState = {
      code,
      board: createEmptyBoard(),
      turn: 'R',
      winner: null,
      playerR: user.uid,
      playerY: null,
      scores: { R: 0, Y: 0, draws: 0 },
    };

    try {
      await setDoc(getRoomRef(code), initialRoom);
      console.log('sala criada', code);
      setRoomCode(code);
      setMyColor('R');
    } catch (err) {
      console.error('Erro ao criar sala:', err);
      setError('Não foi possível criar a sala.');
    }
  };

  const handleJoinRoom = async (code: string) => {
    if (!user) {
      setError('Aguarde a conexão...');
      return;
    }
    if (!code) {
      setError('Digite o código da sala.');
      return;
    }
    setError('');

    try {
      const roomRef = getRoomRef(code);
      const snap = await getDoc(roomRef);
      if (!snap.exists()) {
        setError('Sala não encontrada!');
        return;
      }

      const assignedColor = await runTransaction(db, async (tx) => {
        const freshSnap = await tx.get(roomRef);
        if (!freshSnap.exists()) {
          throw new Error('NOT_FOUND');
        }
        const data = freshSnap.data() as RoomState;

        if (data.playerR === user.uid) {
          return 'R' as const;
        }
        if (data.playerY === user.uid) {
          return 'Y' as const;
        }
        if (!data.playerY) {
          tx.update(roomRef, { playerY: user.uid });
          return 'Y' as const;
        }
        throw new Error('FULL');
      });

      setRoomCode(code);
      setMyColor(assignedColor);
    } catch (err) {
      if (err instanceof Error && err.message === 'FULL') {
        setError('Esta sala já está cheia!');
        return;
      }
      console.error('Erro ao entrar na sala:', err);
      setError('Erro ao tentar entrar na sala.');
    }
  };

  const handleColumnClick = async (col: number) => {
    if (!user || !roomCode || !roomState || !myColor) return;
    if (!roomState.playerY) return;
    if (roomState.winner !== null) return;
    if (roomState.turn !== myColor) return;

    const roomRef = getRoomRef(roomCode);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;

        const data = snap.data() as RoomState;
        const isParticipant = data.playerR === user.uid || data.playerY === user.uid;
        if (!isParticipant || !data.playerY || data.winner !== null || data.turn !== myColor) {
          return;
        }

        const nextBoard = [...data.board];
        let targetRow = -1;
        for (let row = ROWS - 1; row >= 0; row--) {
          if (nextBoard[row * COLS + col] === null) {
            targetRow = row;
            break;
          }
        }

        if (targetRow === -1) return;

        nextBoard[targetRow * COLS + col] = myColor;

        let nextWinner: WinnerState = null;
        const nextScores: ScoreboardData = { ...data.scores };

        if (checkWinner(nextBoard, targetRow, col, myColor)) {
          nextWinner = myColor;
          nextScores[myColor] += 1;
        } else if (isBoardFull(nextBoard)) {
          nextWinner = 'DRAW';
          nextScores.draws += 1;
        }

        const nextTurn: Exclude<Player, null> = myColor === 'R' ? 'Y' : 'R';

        tx.update(roomRef, {
          board: nextBoard,
          turn: nextTurn,
          winner: nextWinner,
          scores: nextScores,
        });
      });
    } catch (err) {
      console.error('Erro ao salvar jogada:', err);
    }
  };

  const handleNewGame = async () => {
    if (!roomCode || !user) return;
    try {
      await updateDoc(getRoomRef(roomCode), {
        board: createEmptyBoard(),
        turn: 'R',
        winner: null,
      });
    } catch (err) {
      console.error('Erro ao reiniciar partida:', err);
    }
  };

  const handleResetScores = async () => {
    if (!roomCode || !user) return;
    try {
      await updateDoc(getRoomRef(roomCode), {
        scores: { R: 0, Y: 0, draws: 0 },
      });
    } catch (err) {
      console.error('Erro ao zerar placar:', err);
    }
  };

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(roomCode);
      } else {
        const temp = document.createElement('input');
        temp.value = roomCode;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error('Erro ao copiar código:', err);
    }
  };

  const handleLeaveRoom = () => {
    setRoomCode(null);
    setMyColor(null);
    setRoomState(null);
    setError('');
  };

  const renderStatus = () => {
    if (!roomState) return { text: 'Carregando...', color: 'text-gray-800' };
    if (!roomState.playerY) {
      return { text: 'Aguardando o Jogador 2 entrar...', color: 'text-gray-800' };
    }
    if (roomState.winner === 'R') {
      return { text: 'Jogador Vermelho venceu!', color: 'text-red-700' };
    }
    if (roomState.winner === 'Y') {
      return { text: 'Jogador Amarelo venceu!', color: 'text-yellow-700' };
    }
    if (roomState.winner === 'DRAW') {
      return { text: 'Empate!', color: 'text-gray-800' };
    }
    if (roomState.turn === myColor) {
      return {
        text: 'É a sua vez!',
        color: myColor === 'R' ? 'text-red-700' : 'text-yellow-700',
      };
    }
    return {
      text:
        roomState.turn === 'R'
          ? 'Vez do Jogador Vermelho'
          : 'Vez do Jogador Amarelo',
      color: roomState.turn === 'R' ? 'text-red-700' : 'text-yellow-700',
    };
  };

  const status = renderStatus();
  const isBoardDisabled =
    !roomState ||
    !roomState.playerY ||
    roomState.winner !== null ||
    roomState.turn !== myColor;

  return (
    <div
      className="min-h-screen bg-gray-100 text-gray-900 p-4"
      style={{ fontFamily: 'Arial, sans-serif' }}
    >
      <div className="max-w-lg mx-auto bg-white border-2 border-gray-300 p-4 text-center">
        <h1 className="text-2xl font-bold mb-1">Lig 4</h1>
        <p className="text-sm text-gray-600 mb-4">Jogo para 2 pessoas online</p>

        {!roomCode ? (
          <Lobby
            error={error}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
          />
        ) : (
          <div>
            <div className="bg-gray-100 border border-gray-300 p-2 mb-3 text-sm flex flex-wrap justify-center items-center gap-2">
              <span>
                Sala: <strong>{roomCode}</strong>
              </span>
              <span>|</span>
              <span>
                Você é:{' '}
                <strong
                  className={myColor === 'R' ? 'text-red-700' : 'text-yellow-700'}
                >
                  {myColor === 'R' ? 'Vermelho' : 'Amarelo'}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2 py-0.5 text-xs bg-gray-200 border border-gray-500 cursor-pointer hover:bg-gray-300"
              >
                {copied ? 'Copiado!' : 'Copiar Código'}
              </button>
            </div>

            {roomState && <Scoreboard scores={roomState.scores} />}

            <div className={`text-lg font-bold my-3 min-h-[28px] ${status.color}`}>
              {status.text}
            </div>

            {roomState && (
              <Board
                board={roomState.board}
                disabled={isBoardDisabled}
                onColumnClick={handleColumnClick}
              />
            )}

            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={handleNewGame}
                className="px-3 py-1.5 text-sm bg-gray-200 border border-gray-500 cursor-pointer hover:bg-gray-300"
              >
                Nova Partida
              </button>
              <button
                type="button"
                onClick={handleResetScores}
                className="px-3 py-1.5 text-sm bg-gray-200 border border-gray-500 cursor-pointer hover:bg-gray-300"
              >
                Zerar Placar
              </button>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="px-3 py-1.5 text-sm bg-gray-200 border border-gray-500 cursor-pointer hover:bg-gray-300"
              >
                Sair
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}