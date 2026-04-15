import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { LogOut, PlusCircle, Home, User as UserIcon, Moon, Sun, User } from 'lucide-react';
import { useState, useEffect } from 'react';
import { TitleCard } from './components/TitleCard';
import { AccountModal } from './components/AccountModal';

// Pages (to be implemented)
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PostPage from './pages/PostPage';
import CreatePostPage from './pages/CreatePostPage';
import EditPostPage from './pages/EditPostPage';
import MyStoriesPage from './pages/MyStoriesPage';
import AllStoriesPage from './pages/AllStoriesPage';

function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold tracking-tighter hover:opacity-80 transition-opacity uppercase">
          BLOG <span className="text-primary">PLATFORM</span>
        </Link>
        
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setIsDark(!isDark)}>
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          <Link to="/">
            <Button variant="ghost" className="hidden sm:flex items-center gap-2">
              <Home className="h-4 w-4" /> Home
            </Button>
          </Link>

          <Link to="/all-stories">
            <Button variant="ghost" className="hidden sm:flex items-center gap-2">
              <PlusCircle className="h-4 w-4 rotate-45" /> Archive
            </Button>
          </Link>

          {isAuthenticated ? (
            <>
              <Link to="/my-stories">
                <Button variant="ghost" className="hidden sm:flex items-center gap-2">
                  <UserIcon className="h-4 w-4" /> My Stories
                </Button>
              </Link>
              <Link to="/create">
                <Button variant="default" className="flex items-center gap-2">
                  <PlusCircle className="h-4 w-4" /> Create
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium hidden md:inline-block">
                  {user?.username}
                </span>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="rounded-full border-2 border-primary/20 hover:border-primary/50 transition-all"
                  onClick={() => setIsAccountOpen(true)}
                >
                  <User className="h-5 w-5" />
                </Button>
              </div>
              <AccountModal isOpen={isAccountOpen} onClose={() => setIsAccountOpen(false)} />
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost">Login</Button>
              </Link>
              <Link to="/register">
                <Button>Sign Up</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    const hasSeenSplash = sessionStorage.getItem('hasSeenSplash');
    if (!hasSeenSplash) {
      setShowSplash(true);
      sessionStorage.setItem('hasSeenSplash', 'true');
    }
  }, []);

  return (
    <AuthProvider>
      {showSplash && <TitleCard onComplete={() => setShowSplash(false)} />}
      <Router>
        <div className="min-h-screen bg-background text-foreground font-sans antialiased">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/posts/:id" element={<PostPage />} />
              <Route path="/create" element={<CreatePostPage />} />
              <Route path="/edit/:id" element={<EditPostPage />} />
              <Route path="/my-stories" element={<MyStoriesPage />} />
              <Route path="/all-stories" element={<AllStoriesPage />} />
            </Routes>
          </main>
          <Toaster position="top-center" />
        </div>
      </Router>
    </AuthProvider>
  );
}
