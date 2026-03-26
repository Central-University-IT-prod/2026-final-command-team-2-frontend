import "./ScreenNav.css";

export default function ScreenNav({ screens, activeScreen, onChange }) {
  return (
    <nav className="screen-nav">
      {screens.map((screen) => (
        <button
          key={screen.id}
          className={`nav-chip ${activeScreen === screen.id ? "active" : ""}`}
          onClick={() => onChange(screen.id)}
        >
          {screen.label}
        </button>
      ))}
    </nav>
  );
}
