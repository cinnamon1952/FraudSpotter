import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import LandingPage from './components/LandingPage.jsx';
import LoginPage from './components/LoginPage.jsx';
import SignupPage from './components/SignupPage.jsx';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import DashboardPage from './components/DashboardPage.jsx';
import TransactionsPage from './components/TransactionsPage.jsx';
import AnomaliesPage from './components/AnomaliesPage.jsx';
import ReportsPage from './components/ReportsPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import AboutPage from './components/AboutPage.jsx';
import { preferencesAPI, userUtils } from './utils/api.js';
import { Toaster } from './components/ui/sonner.jsx';

export default function App() {
  const [currentPage, setCurrentPage] = useState('landing');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(() => userUtils.getUserData());
  const [preferences, setPreferences] = useState(null);
  const { setTheme } = useTheme();

  // Check for existing authentication on mount
  useEffect(() => {
    const token = userUtils.getToken();
    if (token) {
      setIsAuthenticated(true);
      setCurrentPage('dashboard');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;

    const loadPreferences = async () => {
      try {
        const response = await preferencesAPI.get();
        if (!cancelled && response.success) {
          setPreferences(response.data);
          if (response.data?.theme) {
            setTheme(response.data.theme === 'auto' ? 'system' : response.data.theme);
          }
        }
      } catch (error) {
        console.error('Failed to fetch preferences', error);
      }
    };

    loadPreferences();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, setTheme]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    setCurrentPage('dashboard');
    setUser(userUtils.getUserData());
  };

  const handleSignup = () => {
    setIsAuthenticated(true);
    setCurrentPage('dashboard');
    setUser(userUtils.getUserData());
  };

  const handleLogout = () => {
    userUtils.clearUserData();
    setIsAuthenticated(false);
    setCurrentPage('landing');
    setUser(null);
    setPreferences(null);
    setTheme('dark');
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-foreground text-lg">Loading...</div>
      </div>
    );
  }

  const handleNavigate = (page) => {
    setCurrentPage(page);
  };

  // Render public pages (landing, login, signup)
  if (!isAuthenticated) {
    if (currentPage === 'login') {
      return <LoginPage onLogin={handleLogin} onNavigate={handleNavigate} />;
    }
    if (currentPage === 'signup') {
      return <SignupPage onSignup={handleSignup} onNavigate={handleNavigate} />;
    }
    return <LandingPage onNavigate={handleNavigate} />;
  }

  // Render main dashboard layout for authenticated users
  return (
    <>
      <div className="min-h-screen bg-background flex">
        <Sidebar 
          currentPage={currentPage} 
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
        <div className="flex-1 flex flex-col">
          <TopBar onNavigate={handleNavigate} onLogout={handleLogout} user={user} />
          <main className="flex-1 overflow-auto">
            {currentPage === 'dashboard' && <DashboardPage />}
            {currentPage === 'transactions' && <TransactionsPage />}
            {currentPage === 'anomalies' && <AnomaliesPage />}
            {currentPage === 'reports' && <ReportsPage />}
            {currentPage === 'settings' && (
              <SettingsPage
                user={user}
                preferences={preferences}
                onPreferencesUpdate={(updated) => {
                  setPreferences(updated);
                  if (updated?.theme) {
                    setTheme(updated.theme === 'auto' ? 'system' : updated.theme);
                  }
                }}
              />
            )}
            {currentPage === 'about' && <AboutPage />}
          </main>
        </div>
      </div>
      <Toaster position="top-right" />
    </>
  );
}

