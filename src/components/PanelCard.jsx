export default function PanelCard({ title, children }) {
  return (
    <div className="panel-card">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
