import { Outlet, NavLink } from 'react-router-dom';

export default function RootLayout() {
  const link = 'px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800';
  const active = 'bg-gray-200 dark:bg-gray-800';
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-white/60 dark:bg-gray-950/60 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-center justify-between h-14">
            <div className="font-bold">FanficShelf</div>
            <nav className="flex gap-1 text-sm">
              <NavLink to="/" end className={({isActive})=>`${link} ${isActive?active:''}`}>Home</NavLink>
              <NavLink to="/library" className={({isActive})=>`${link} ${isActive?active:''}`}>Library</NavLink>
              <NavLink to="/upload" className={({isActive})=>`${link} ${isActive?active:''}`}>Upload</NavLink>
              <NavLink to="/recommendation" className={({isActive})=>`${link} ${isActive?active:''}`}>Recommendation</NavLink>
              <NavLink to="/contact" className={({isActive})=>`${link} ${isActive?active:''}`}>Contact</NavLink>
              <NavLink to="/about" className={({isActive})=>`${link} ${isActive?active:''}`}>About</NavLink>
              <NavLink to="/reports" className={({isActive})=>`${link} ${isActive?active:''}`}>Reports</NavLink>
            </nav>
          </div>
        </div>
      </header>
      <main className="flex-1 mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
      <footer className="text-center text-xs text-gray-500 py-6">© {new Date().getFullYear()} FanficShelf</footer>
    </div>
  );
}


