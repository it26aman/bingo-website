import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { games, rooms, auth as authApi } from '../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [newGameLoading, setNewGameLoading] = useState(false);
  const [stats, setStats] = useState({ gamesPlayed: 0, gamesWon: 0 });
  const [serverError, setServerError] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      const res = await authApi.getProfile();
      const profile = res.data.user || res.data;
      setStats({
        gamesPlayed: profile.gamesPlayed ?? 0,
        gamesWon: profile.gamesWon ?? 0,
      });
    } catch {
      // Profile stats are non-critical; ignore errors
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleNewGame() {
    setServerError('');
    setNewGameLoading(true);
    try {
      const roomRes = await rooms.create({ name: `${user?.username || 'Player'}'s Room` });
      const roomId = roomRes.data.room?._id || roomRes.data._id;
      const gameRes = await games.create({ roomId });
      const gameId = gameRes.data.game?._id || gameRes.data._id;
      navigate(`/game/${gameId}`);
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Failed to create game. Please try again.'
      );
    } finally {
      setNewGameLoading(false);
    }
  }

  async function handleJoinGame(e) {
    e.preventDefault();
    setJoinError('');

    const code = inviteCode.trim().toUpperCase();
    if (!code) {
      setJoinError('Please enter an invitation code.');
      return;
    }

    setJoinLoading(true);
    try {
      const res = await rooms.join(code);
      const room = res.data.room || res.data;
      const gameId = room.currentGame || room.gameId;
      if (gameId) {
        navigate(`/game/${gameId}`);
      } else {
        setJoinError('No active game found for that code.');
      }
    } catch (err) {
      setJoinError(
        err.response?.data?.message || 'Could not join game. Check your code.'
      );
    } finally {
      setJoinLoading(false);
    }
  }

  function handleLogout() {
    authApi.logout().catch(() => {});
    logout();
    navigate('/login');
  }

  return (
    <div className="page-wrapper">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span>🎱</span> BINGO
        </div>
        <div className="navbar-actions">
          {user && (
            <span className="navbar-user">
              Hi, <strong>{user.username}</strong>
            </span>
          )}
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      <div className="page-content">
        {/* Hero */}
        <div className="dashboard-hero">
          <h1>Welcome back, {user?.username || 'Player'}! 🎉</h1>
          <p>Ready to shout BINGO? Start a new game or join one with a code.</p>
        </div>

        {serverError && <div className="alert alert-error mb-2">{serverError}</div>}

        <div className="dashboard-grid">
          {/* New Game */}
          <div className="card card-gold">
            <p className="section-title">🚀 New Game</p>
            <p className="text-muted mb-2" style={{ fontSize: '0.9rem' }}>
              Create a private room and invite your friends using a code.
            </p>
            <button
              className="btn btn-gold btn-full btn-lg"
              onClick={handleNewGame}
              disabled={newGameLoading}
            >
              {newGameLoading ? 'Creating…' : '🎲 Start New Game'}
            </button>
          </div>

          {/* Join Game */}
          <div className="card">
            <p className="section-title">🔗 Join a Game</p>
            <form onSubmit={handleJoinGame}>
              <div className="form-group">
                <label className="form-label" htmlFor="inviteCode">
                  Invitation Code
                </label>
                <input
                  id="inviteCode"
                  type="text"
                  className="form-input"
                  placeholder="e.g. ABC123"
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value);
                    setJoinError('');
                  }}
                  maxLength={10}
                  style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}
                />
                {joinError && <p className="form-error">{joinError}</p>}
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={joinLoading}
              >
                {joinLoading ? 'Joining…' : '➡️ Join Game'}
              </button>
            </form>
          </div>

          {/* Stats */}
          <div className="card">
            <p className="section-title">📊 Your Stats</p>
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-value">{stats.gamesPlayed}</div>
                <div className="stat-label">Games Played</div>
              </div>
              <div className="stat-item">
                <div className="stat-value text-gold">{stats.gamesWon}</div>
                <div className="stat-label">Games Won</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">
                  {stats.gamesPlayed > 0
                    ? `${Math.round((stats.gamesWon / stats.gamesPlayed) * 100)}%`
                    : '—'}
                </div>
                <div className="stat-label">Win Rate</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">
                  {stats.gamesPlayed - stats.gamesWon}
                </div>
                <div className="stat-label">Losses</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
