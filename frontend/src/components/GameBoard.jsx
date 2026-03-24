import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../App';
import { games as gamesApi } from '../services/api';
import BingoCard from './BingoCard';
import PlayerList from './PlayerList';
import Chat from './Chat';

const SOCKET_URL =
  process.env.REACT_APP_SOCKET_URL ||
  process.env.REACT_APP_API_URL?.replace('/api', '') ||
  'http://localhost:3001';

const CONFETTI_COLORS = ['#f5c518', '#6a0dad', '#ff6b6b', '#28a745', '#ffffff', '#9b30d0'];

function ConfettiPiece({ style }) {
  return <div className="confetti-piece" style={style} />;
}

function WinOverlay() {
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    left: `${Math.random() * 100}%`,
    top: `-${Math.random() * 20 + 5}%`,
    background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    animationDelay: `${Math.random() * 2}s`,
    animationDuration: `${2 + Math.random() * 2}s`,
    transform: `rotate(${Math.random() * 360}deg)`,
    width: `${6 + Math.random() * 8}px`,
    height: `${6 + Math.random() * 8}px`,
    borderRadius: Math.random() > 0.5 ? '50%' : '2px',
  }));

  return (
    <div className="win-overlay">
      {pieces.map((style, i) => (
        <ConfettiPiece key={i} style={style} />
      ))}
    </div>
  );
}

export default function GameBoard() {
  const { gameId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const socketRef = useRef(null);

  const [gameState, setGameState] = useState(null);
  const [card, setCard] = useState(null);
  const [markedNumbers, setMarkedNumbers] = useState([]);
  const [calledNumbers, setCalledNumbers] = useState([]);
  const [players, setPlayers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [inviteCode, setInviteCode] = useState('');
  const [hostId, setHostId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [callLoading, setCallLoading] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [winnerInfo, setWinnerInfo] = useState(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [latestCalledNumber, setLatestCalledNumber] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);

  const isHost = user && hostId && String(user._id || user.id) === String(hostId);

  // ------------------------------------------------------------------
  // Load initial game state
  // ------------------------------------------------------------------
  const loadGame = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await gamesApi.getGame(gameId);
      const data = res.data;
      const game = data.game || data;

      setGameState(game);
      setCalledNumbers(game.calledNumbers || []);
      setHostId(game.hostId || game.room?.hostId);
      setInviteCode(game.room?.inviteCode || game.inviteCode || '');

      const myCard = (game.cards || []).find(
        (c) => String(c.userId || c.playerId) === String(user?._id || user?.id)
      );
      if (myCard) {
        setCard(myCard.numbers || myCard.card);
        setMarkedNumbers(myCard.markedNumbers || []);
      }

      const roomPlayers = game.room?.players || game.players || [];
      setPlayers(roomPlayers);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load game.');
    } finally {
      setLoading(false);
    }
  }, [gameId, user]);

  // ------------------------------------------------------------------
  // Socket.IO
  // ------------------------------------------------------------------
  useEffect(() => {
    loadGame();
  }, [loadGame]);

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.emit('game:join', { gameId });

    socket.on('game:number-called', ({ number, calledNumbers: updated }) => {
      setLatestCalledNumber(number);
      setCalledNumbers(updated || ((prev) => [...prev, number]));
      setTimeout(() => setLatestCalledNumber(null), 1000);
    });

    socket.on('game:player-marked', ({ userId, number }) => {
      if (String(userId) === String(user?._id || user?.id)) {
        setMarkedNumbers((prev) =>
          prev.includes(number) ? prev : [...prev, number]
        );
      }
    });

    socket.on('game:winner-declared', ({ winner, userId }) => {
      setWinnerInfo({ winner, userId });
      setShowWinModal(true);
    });

    socket.on('chat:message', (msg) => {
      setChatMessages((prev) => [...prev, msg]);
    });

    socket.on('player:status-changed', ({ userId: changedId, status }) => {
      setPlayers((prev) =>
        prev.map((p) =>
          String(p._id || p.id || p.userId) === String(changedId)
            ? { ...p, status, online: status === 'online' }
            : p
        )
      );
    });

    socket.on('game:state-update', (updatedGame) => {
      setGameState(updatedGame);
      setCalledNumbers(updatedGame.calledNumbers || []);
      setPlayers(updatedGame.room?.players || updatedGame.players || []);
    });

    socket.on('connect_error', () => {
      // Socket errors are non-fatal; game loaded via REST
    });

    return () => {
      socket.disconnect();
    };
  }, [token, gameId, user]);

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------
  async function handleCallNumber() {
    setCallLoading(true);
    try {
      const res = await gamesApi.callNumber(gameId);
      const { number, calledNumbers: updated } = res.data;
      setLatestCalledNumber(number);
      setCalledNumbers(updated || ((prev) => [...prev, number]));
      setTimeout(() => setLatestCalledNumber(null), 1000);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not call a number.');
    } finally {
      setCallLoading(false);
    }
  }

  function handleMarkNumber(number) {
    if (!calledNumbers.includes(number)) return;
    if (markedNumbers.includes(number)) return;
    setMarkedNumbers((prev) => [...prev, number]);
    socketRef.current?.emit('game:mark-number', { gameId, number });
  }

  async function handleClaimBingo() {
    setClaimLoading(true);
    try {
      socketRef.current?.emit('game:claim-bingo', { gameId });
    } catch {
      // handled by socket response
    } finally {
      setClaimLoading(false);
    }
  }

  function handleSendMessage(text) {
    if (!text.trim()) return;
    const msg = {
      username: user?.username || 'You',
      text: text.trim(),
      time: new Date().toISOString(),
      self: true,
    };
    setChatMessages((prev) => [...prev, msg]);
    socketRef.current?.emit('chat:message', { gameId, message: text.trim() });
  }

  function handleCopyCode() {
    if (!inviteCode) return;
    navigator.clipboard.writeText(inviteCode).then(() => {
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    });
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading game…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading-screen">
        <p className="alert alert-error">{error}</p>
        <button className="btn btn-secondary mt-2" onClick={() => navigate('/')}>
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  const isOver = gameState?.status === 'finished' || gameState?.status === 'ended';

  return (
    <>
      {showWinModal && winnerInfo && (
        <>
          <WinOverlay />
          <div className="modal-overlay" onClick={() => setShowWinModal(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              {String(winnerInfo.userId) === String(user?._id || user?.id) ? (
                <>
                  <div
                    className="modal-title bingo-win-text"
                    style={{ fontSize: '3rem' }}
                  >
                    🎉 BINGO!
                  </div>
                  <p className="modal-subtitle">
                    Congratulations, you won the game!
                  </p>
                </>
              ) : (
                <>
                  <div className="modal-title" style={{ fontSize: '2rem' }}>
                    🏆 We have a winner!
                  </div>
                  <p className="modal-subtitle">
                    <strong>{winnerInfo.winner || 'Someone'}</strong> called BINGO!
                  </p>
                </>
              )}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button
                  className="btn btn-gold"
                  onClick={() => setShowWinModal(false)}
                >
                  Keep Watching
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate('/')}
                >
                  Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="game-layout">
        {/* ── Main column ── */}
        <div className="game-main">
          {/* Header bar */}
          <div
            className="card"
            style={{ padding: '0.75rem 1rem', marginBottom: 0 }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => navigate('/')}
              >
                ← Home
              </button>

              {inviteCode && (
                <div
                  className="invite-code"
                  title="Click to copy"
                  style={{ cursor: 'pointer' }}
                  onClick={handleCopyCode}
                >
                  🔗 Invite Code: <code>{inviteCode}</code>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-gray-400)' }}>
                    {codeCopied ? '✓ Copied!' : '(click to copy)'}
                  </span>
                </div>
              )}

              {isOver && (
                <span
                  style={{
                    color: 'var(--color-accent)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                  }}
                >
                  🏁 Game Over
                </span>
              )}
            </div>
          </div>

          {/* Game controls */}
          {!isOver && (
            <div className="card" style={{ padding: '0.75rem 1rem', marginBottom: 0 }}>
              <div className="game-controls">
                {isHost && (
                  <button
                    className="btn btn-primary"
                    onClick={handleCallNumber}
                    disabled={callLoading}
                  >
                    {callLoading ? 'Calling…' : '🎲 Call Number'}
                  </button>
                )}
                <button
                  className="btn btn-success"
                  onClick={handleClaimBingo}
                  disabled={claimLoading || markedNumbers.length < 5}
                >
                  {claimLoading ? 'Claiming…' : '🎉 Claim Bingo!'}
                </button>
              </div>
            </div>
          )}

          {/* Bingo Card */}
          <div className="card" style={{ alignSelf: 'flex-start' }}>
            <p className="section-title mb-2">Your Card</p>
            {card ? (
              <BingoCard
                card={card}
                markedNumbers={markedNumbers}
                calledNumbers={calledNumbers}
                latestCalledNumber={latestCalledNumber}
                onMarkNumber={handleMarkNumber}
              />
            ) : (
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                No card assigned yet.
              </p>
            )}
          </div>

          {/* Called Numbers */}
          <div className="card">
            <p className="section-title mb-1">
              Called Numbers ({calledNumbers.length})
            </p>
            {calledNumbers.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                No numbers called yet.
              </p>
            ) : (
              <div className="called-numbers">
                {[...calledNumbers].reverse().map((n, i) => (
                  <span
                    key={`${n}-${i}`}
                    className={`called-number-badge${i === 0 ? ' latest' : ''}`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="game-sidebar">
          <div className="game-sidebar-panel">
            <div className="panel-header">👥 Players</div>
            <div style={{ padding: '0.6rem' }}>
              <PlayerList
                players={players}
                hostId={hostId}
                currentUserId={user?._id || user?.id}
              />
            </div>
          </div>

          <div className="game-sidebar-panel chat-panel">
            <div className="panel-header">💬 Chat</div>
            <Chat
              messages={chatMessages}
              onSendMessage={handleSendMessage}
              currentUsername={user?.username}
            />
          </div>
        </div>
      </div>
    </>
  );
}
