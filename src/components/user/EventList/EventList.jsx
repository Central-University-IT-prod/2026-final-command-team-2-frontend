import "./EventList.css";

export default function EventList({ events }) {
  return (
    <div className="event-list">
      {events.map((event) => (
        <div key={`${event.title}-${event.text}`} className={`event-item ${event.warning ? "warning" : ""}`}>
          <strong>{event.title}</strong>
          <p className="subcopy">{event.text}</p>
        </div>
      ))}
    </div>
  );
}
