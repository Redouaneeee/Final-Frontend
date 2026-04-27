import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const Login = ({ onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [glowPosition, setGlowPosition] = useState({ x: 0, y: 0 });
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const result = await login(email, password);
    
    if (!result.success) {
      setError(result.error);
    }
    
    setIsLoading(false);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setGlowPosition({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div className="login-container">
      <div className="cyber-grid"></div>
      <div className="glowing-orb"></div>
      <div className="particles">
        {[...Array(30)].map((_, i) => (
          <div key={i} className="particle" style={{ '--i': i, '--duration': `${15 + Math.random() * 20}s`, '--delay': `${Math.random() * 5}s` }}></div>
        ))}
      </div>

      <div className="login-card" onMouseMove={handleMouseMove}>
        <div className="card-glow" style={{ '--x': `${glowPosition.x}%`, '--y': `${glowPosition.y}%` }}></div>

        <div className="logo-section">
          <div className="gaming-logo">
            <svg viewBox="0 0 100 100" className="logo-svg">
              <defs>
                <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ff3366" />
                  <stop offset="50%" stopColor="#ff6b3d" />
                  <stop offset="100%" stopColor="#ffd700" />
                </linearGradient>
              </defs>
              <path d="M50 10 L65 30 L85 30 L90 50 L75 70 L50 90 L25 70 L10 50 L15 30 L35 30 Z" fill="none" stroke="url(#grad)" strokeWidth="3" />
              <circle cx="50" cy="50" r="12" fill="url(#grad)" />
            </svg>
          </div>
          <h1 className="game-title">NEXUS<span>ARENA</span></h1>
          <p className="tagline">ENTER THE BATTLEFIELD</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="off"
            />
            <label htmlFor="email">Email Address</label>
            <div className="input-border"></div>
            <div className="input-icon">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" fill="currentColor"/>
              </svg>
            </div>
          </div>

          <div className="input-group">
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <label htmlFor="password">Password</label>
            <div className="input-border"></div>
            <div className="input-icon">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" fill="currentColor"/>
              </svg>
            </div>
          </div>

          <div className="form-options">
            <label className="checkbox-label">
              <input type="checkbox" />
              <span className="checkbox-custom"></span>
              Remember me
            </label>
            <a href="#" className="forgot-link">Forgot Password?</a>
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn" disabled={isLoading}>
            {isLoading ? (
              <div className="loader"></div>
            ) : (
              <>
                <span>LOGIN</span>
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" fill="currentColor"/>
                </svg>
              </>
            )}
          </button>
        </form>

        <div className="register-prompt">
          <p>New to the Arena? <button onClick={onSwitchToRegister} className="switch-btn">CREATE ACCOUNT</button></p>
        </div>

        <div className="social-login">
          <div className="social-divider">
            <span>OR LOGIN WITH</span>
          </div>
          <div className="social-icons">
            <button className="social-btn discord">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" fill="currentColor"/>
              </svg>
            </button>
            <button className="social-btn steam">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path d="M11.5 1.5C6.5 1.5 2.5 5.5 2.5 10.5c0 1.9.6 3.7 1.6 5.1l-1.1 3.9 4.1-1.1c1.3.8 2.8 1.3 4.4 1.3 5 0 9-4 9-9s-4-9-9-9zm0 16c-1.4 0-2.7-.4-3.8-1.1l3.4-3.4c.3 0 .6.1.9.1 1.8 0 3.2-1.4 3.2-3.2s-1.4-3.2-3.2-3.2-3.2 1.4-3.2 3.2c0 .3 0 .6.1.9l-3.4 3.4c-.7-1.1-1.1-2.4-1.1-3.8 0-4.4 3.6-8 8-8s8 3.6 8 8-3.6 8-8 8z" fill="currentColor"/>
              </svg>
            </button>
            <button className="social-btn epic">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" fill="none" stroke="currentColor" strokeWidth="2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;