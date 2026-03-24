import React from 'react';

export default function PlayerList({ players = [], hostId, currentUserId }) {
  if (players.length === 0) {
    return (
      <p className="text-muted" style={{ fontSize: '0.85rem', padding: '0.4rem' }}>
        No players yet.
      </p>
    );
  }

  return (
    <div className="player-list">
      {players.map((player) => {
        const playerId = String(player._id || player.id || player.userId || '');
        const isCurrentUser = playerId === String(currentUserId || '');
        const isHost = playerId === String(hostId || '');
        const isOnline = player.status === 'online' || player.online !== false;
        const name = player.username || player.name || 'Unknown';

        return (
          <div
            key={playerId || player.username}
            className={`player-item${isCurrentUser ? ' current-user' : ''}`}
          >
            <span className={`player-dot ${isOnline ? 'online' : 'offline'}`} />
            <span className={`player-name${isCurrentUser ? ' current' : ''}`}>
              {name}
            </span>
            {isHost && <span className="badge badge-host">Host</span>}
            {isCurrentUser && <span className="badge badge-you">You</span>}
          </div>
        );
      })}
    </div>
  );
}
