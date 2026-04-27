import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './Register.css';

const Register = ({ onSwitchToLogin }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    gamertag: ''
  });
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState(0);
  const { register } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'password') {
      calculateStrength(value);
    }
  };

  const calculateStrength = (pass) => {
    let strength = 0;
    if (pass.length >= 8) strength++;
    if (pass.match(/[a-z]/) && pass.match(/[A-Z]/)) strength++;
    if (pass.match(/[0-9]/)) strength++;
    if (pass.match(/[^a-zA-Z0-9]/)) strength++;
    setPasswordStrength(strength);
  };

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.username.trim()) newErrors.username = 'Username required';
    else if (formData.username.length < 3) newErrors.username = 'Min 3 characters';
    
    if (!formData.email.trim()) newErrors.email = 'Email required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email';
    
    if (!formData.gamertag.trim()) newErrors.gamertag = 'Gamertag required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.password) newErrors.password = 'Password required';
    else if (passwordStrength < 3) newErrors.password = 'Password too weak';
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const prevStep = () => {
    setStep(1);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;
    
    setIsLoading(true);
    
    const result = await register({
      username: formData.username,
      email: formData.email,
      password: formData.password,
    });
    
    if (!result.success) {
      setErrors({ submit: result.error });
    }
    
    setIsLoading(false);
  };

  const getStrengthText = () => {
    const texts = ['Very Weak', 'Weak', 'Medium', 'Strong', 'Very Strong'];
    return texts[passwordStrength];
  };

  const getStrengthColor = () => {
    const colors = ['#ff3366', '#ff6633', '#ffcc00', '#66ff33', '#00ffcc'];
    return colors[passwordStrength];
  };

  return (
    <div className="register-container">
      <div className="cyber-grid-reg"></div>
      <div className="floating-shapes">
        {[...Array(15)].map((_, i) => (
          <div key={i} className="shape" style={{ '--i': i, '--size': `${20 + Math.random() * 60}px`, '--duration': `${8 + Math.random() * 12}s`, '--delay': `${Math.random() * 5}s` }}></div>
        ))}
      </div>

      <div className="register-card">
        <div className="card-header">
          <div className="step-indicator">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>
              <span>1</span>
              <p>Identity</p>
            </div>
            <div className={`step-line ${step >= 2 ? 'filled' : ''}`}></div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>
              <span>2</span>
              <p>Security</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div className="form-step animate-step">
              <div className="step-title">
                <h2>CREATE YOUR LEGEND</h2>
                <p>Choose your warrior identity</p>
              </div>

              <div className="input-group-reg">
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                />
                <label>Username</label>
                <div className="input-border-reg"></div>
                {errors.username && <span className="error-text">{errors.username}</span>}
              </div>

              <div className="input-group-reg">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                <label>Email Address</label>
                <div className="input-border-reg"></div>
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="input-group-reg">
                <input
                  type="text"
                  name="gamertag"
                  value={formData.gamertag}
                  onChange={handleChange}
                  required
                />
                <label>Gamertag / Nickname</label>
                <div className="input-border-reg"></div>
                {errors.gamertag && <span className="error-text">{errors.gamertag}</span>}
              </div>

              <button type="button" className="next-btn" onClick={nextStep}>
                CONTINUE TO BATTLE <span>→</span>
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="form-step animate-step">
              <div className="step-title">
                <h2>SECURE YOUR REALM</h2>
                <p>Create a powerful password</p>
              </div>

              {errors.submit && <div className="error-message" style={{ marginBottom: '20px' }}>{errors.submit}</div>}

              <div className="input-group-reg">
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <label>Password</label>
                <div className="input-border-reg"></div>
                {formData.password && (
                  <div className="password-strength">
                    <div className="strength-bar">
                      <div className="strength-fill" style={{ width: `${(passwordStrength + 1) * 20}%`, background: getStrengthColor() }}></div>
                    </div>
                    <span className="strength-text" style={{ color: getStrengthColor() }}>{getStrengthText()}</span>
                  </div>
                )}
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>

              <div className="input-group-reg">
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
                <label>Confirm Password</label>
                <div className="input-border-reg"></div>
                {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
              </div>

              <div className="password-requirements">
                <p>Password must contain:</p>
                <ul>
                  <li className={formData.password.length >= 8 ? 'met' : ''}>✓ 8+ characters</li>
                  <li className={/[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password) ? 'met' : ''}>✓ Uppercase & lowercase</li>
                  <li className={/[0-9]/.test(formData.password) ? 'met' : ''}>✓ Number</li>
                  <li className={/[^a-zA-Z0-9]/.test(formData.password) ? 'met' : ''}>✓ Special character</li>
                </ul>
              </div>

              <div className="button-group">
                <button type="button" className="back-btn" onClick={prevStep}>
                  ← BACK
                </button>
                <button type="submit" className="register-submit" disabled={isLoading}>
                  {isLoading ? <div className="loader-reg"></div> : 'CREATE ACCOUNT'}
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="login-prompt">
          <p>Already have an account? <button onClick={onSwitchToLogin} className="switch-link">LOGIN HERE</button></p>
        </div>

        <div className="terms">
          <p>By registering, you agree to our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a></p>
        </div>
      </div>
    </div>
  );
};

export default Register;