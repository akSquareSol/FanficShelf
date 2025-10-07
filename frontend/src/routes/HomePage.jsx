export default function HomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome to FanficShelf</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">Search, manage, and import your fanfics.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded border">Quick Search (coming soon)</div>
        <div className="p-4 rounded border">Featured / Recommended (coming soon)</div>
        <div className="p-4 rounded border">Recent Imports / Stats (coming soon)</div>
      </div>
    </div>
  );
}


