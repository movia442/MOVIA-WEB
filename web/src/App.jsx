import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { hasProfileLevel, loadUser } from './lib/storage';
import { ErrorBoundary } from './components/ErrorBoundary';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import Menu from './pages/Menu';
import Exercises from './pages/Exercises';
import Workout from './pages/Workout';
import './App.css';

function ProtectedRoute({ children }) {
  const user = loadUser();
  if (!user?.email) {
    return <Navigate to="/auth" replace />;
  }
  return children;
}

function ProfileGuard({ children }) {
  if (!hasProfileLevel()) {
    return <Navigate to="/profile" replace />;
  }
  return children;
}

function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/inicio" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/menu"
            element={
              <ProtectedRoute>
                <ProfileGuard>
                  <Menu />
                </ProfileGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/exercises"
            element={
              <ProtectedRoute>
                <ProfileGuard>
                  <Exercises />
                </ProfileGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/workout/:exercise"
            element={
              <ProtectedRoute>
                <ProfileGuard>
                  <Workout />
                </ProfileGuard>
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
