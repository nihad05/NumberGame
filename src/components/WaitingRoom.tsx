interface Props {
  code: string;
  onLeave: () => void;
}

export function WaitingRoom({ code, onLeave }: Props) {
  const share = async () => {
    const text = `Join my Number Duel! Room code: ${code}`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(code);
      }
    } catch {
      /* user dismissed the share sheet — nothing to do */
    }
  };

  return (
    <div className="card center">
      <h2 className="title">Room ready</h2>
      <p className="subtitle">Share this code with your friend.</p>
      <div className="room-code" onClick={share} title="Tap to share">
        {code}
      </div>
      <button className="btn btn-primary btn-block" onClick={share}>
        Share code
      </button>
      <p className="hint pulse">Waiting for player 2 to join…</p>
      <button className="btn btn-ghost" onClick={onLeave}>
        Leave
      </button>
    </div>
  );
}
