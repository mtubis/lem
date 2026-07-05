export default function FullPageLoader() {
  return (
    <div className="loader-page" data-cy="loader">
      <div className="spinner" />
      <p>Loading…</p>
    </div>
  );
}