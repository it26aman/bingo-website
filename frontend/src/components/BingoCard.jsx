import React, { useMemo } from 'react';

const COLUMNS = ['B', 'I', 'N', 'G', 'O'];
const FREE_SPACE_INDEX = 12; // center of 5x5

export default function BingoCard({
  card = [],
  markedNumbers = [],
  calledNumbers = [],
  latestCalledNumber = null,
  onMarkNumber,
}) {
  const cells = useMemo(() => {
    return card.map((num, idx) => {
      if (idx === FREE_SPACE_INDEX) {
        return { num: 0, isFree: true, idx };
      }
      return { num, isFree: false, idx };
    });
  }, [card]);

  function getCellClasses(cell) {
    let cls = 'bingo-cell';
    if (cell.isFree) return cls + ' free-space marked';
    if (markedNumbers.includes(cell.num)) cls += ' marked';
    if (cell.num === latestCalledNumber) cls += ' newly-called';
    if (calledNumbers.includes(cell.num) && !markedNumbers.includes(cell.num)) {
      cls += ' callable';
    }
    return cls;
  }

  function handleClick(cell) {
    if (cell.isFree) return;
    if (onMarkNumber) onMarkNumber(cell.num);
  }

  if (!card || card.length === 0) {
    return <p className="text-muted">Card not available.</p>;
  }

  return (
    <div className="bingo-card-wrapper">
      <div className="bingo-card">
        {/* Header row */}
        {COLUMNS.map((letter) => (
          <div key={letter} className="bingo-header-cell">
            {letter}
          </div>
        ))}

        {/* Number cells */}
        {cells.map((cell) => (
          <div
            key={cell.idx}
            className={getCellClasses(cell)}
            onClick={() => handleClick(cell)}
            style={{
              cursor:
                !cell.isFree && calledNumbers.includes(cell.num) && !markedNumbers.includes(cell.num)
                  ? 'pointer'
                  : 'default',
            }}
            title={
              !cell.isFree && calledNumbers.includes(cell.num) && !markedNumbers.includes(cell.num)
                ? 'Click to mark'
                : undefined
            }
          >
            {cell.isFree ? 'FREE' : cell.num}
          </div>
        ))}
      </div>

      <p
        className="text-muted"
        style={{ fontSize: '0.75rem', textAlign: 'center', marginTop: '0.4rem' }}
      >
        Click a called number to mark it
      </p>
    </div>
  );
}
