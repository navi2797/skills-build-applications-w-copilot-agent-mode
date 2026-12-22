type Props = {
  title: string;
  description: string;
  children?: React.ReactNode;
  loading?: boolean;
  empty?: string;
  error?: string;
};

export function CapabilityCard({ title, description, children, loading, empty, error }: Props) {
  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {loading && <p role="status">Loading {title.toLowerCase()}...</p>}
        {empty && <p>{empty}</p>}
        {error && <p role="alert">Unable to load data: {error}</p>}
        {children}
      </div>
    </section>
  );
}
