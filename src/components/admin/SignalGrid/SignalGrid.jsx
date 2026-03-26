import "./SignalGrid.css";

export default function SignalGrid({ signals }) {
  return (
    <div className="explain-grid">
      {signals.map((signal) => (
        <div key={signal.label} className="signal-card">
          <span className="tiny">{signal.label}</span>
          <strong>{signal.value}</strong>
          <p className="subcopy">{signal.note}</p>
        </div>
      ))}
    </div>
  );
}
