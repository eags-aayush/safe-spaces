import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import LoginPage from './components/Auth/LoginPage';
import ShopLayout from './components/Shop/ShopLayout';
import SakhiChat from './components/Chat/SakhiChat';
import HiddenCalendar from './components/Journal/HiddenCalendar';
import SafeRouteMap from './components/Map/SafeRouteMap';
import useVoiceTrigger from './hooks/useVoiceTrigger';
import { Heart, MessageCircle, Calendar as CalendarIcon, MapPin, LogOut } from 'lucide-react';

function AppContent() {
  // Initiating background voice listener for the secret phrase
  const { listening, error } = useVoiceTrigger("remind me to buy milk");
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if user is authenticated
  useEffect(() => {
    const token = localStorage.getItem('safe_spaces_token');
    setIsAuthenticated(!!token);
  }, []);

  // Listen for storage changes (e.g., login in another tab)
  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem('safe_spaces_token');
      setIsAuthenticated(!!token);
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Also check for token changes periodically for same-tab login
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('safe_spaces_token');
      setIsAuthenticated(!!token);
    };
    
    const interval = setInterval(checkAuth, 100);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('safe_spaces_token');
    setIsAuthenticated(false);
  };

  return (
    <>
      <div className="min-h-screen flex flex-col">
        {/* Navigation Bar - Always Visible */}
        <nav className="bg-white shadow-sm p-4 sticky top-0 z-50">
          <div className="max-w-4xl mx-auto flex justify-between items-center">
            <Link to="/" className="text-xl font-semibold tracking-wide flex items-center gap-2 text-shop-primary">
              <Heart className="w-6 h-6" fill="currentColor" />
              Lumina Lifestyle
            </Link>
            <div className="flex gap-4 items-center">
              {isAuthenticated ? (
                <>
                  <Link to="/chat" className="hover:text-shop-secondary transition-colors text-gray-700 p-2" title="Chat"><MessageCircle size={20} /></Link>
                  <Link to="/calendar" className="hover:text-shop-secondary transition-colors text-gray-700 p-2" title="Calendar"><CalendarIcon size={20} /></Link>
                  <Link to="/routes" className="hover:text-shop-secondary transition-colors text-gray-700 p-2" title="Routes"><MapPin size={20} /></Link>
                  <button 
                    onClick={handleLogout}
                    className="ml-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </>
              ) : (
                <Link 
                  to="/login" 
                  className="px-4 py-2 bg-shop-primary hover:bg-shop-primary/90 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Login / Signup
                </Link>
              )}
            </div>
          </div>
        </nav>

        <main className="flex-1 max-w-4xl w-full mx-auto p-4 py-8">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<ShopLayout />} />
            <Route path="/login" element={<LoginPage />} />
            
            {/* Protected Routes */}
            {isAuthenticated && (
              <>
                <Route path="/chat" element={<SakhiChat />} />
                <Route path="/calendar" element={<HiddenCalendar />} />
                <Route path="/routes" element={<SafeRouteMap />} />
              </>
            )}
          </Routes>
        </main>
      </div>
    </>
  );
}

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppContent />
    </Router>
  );
}

export default App;
