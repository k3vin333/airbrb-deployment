import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import configData from '../config.json';

export default function RegisterForm() {
  // State for each email and password
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const backendUrl = configData.backendUrl;

  // Handler function inside component so can access state
  const registerFormSubmit = (e) => {
    e.preventDefault();
    // Clear previous errors
    setError('');

    // Not sure if this is required
    if (name.trim() === "") {
      setError("Name has not been entered");
      return
    }

    if (password !== confirmPassword) {
      setError("Password is not the same");
      return
    };

    return fetch(`${backendUrl}/user/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password })
    })
      // (notes) response -> contains response.ok, response.status, response.json
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to register user');
          }
          return data;
        });
      })
      .then(data => {
        const authToken = data.token;
        login(authToken);
        navigate('/');
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
      });
  };

  return (
    <div className="RegisterForm">
      {error && <div className="error-message">{error}</div>}
      <form onSubmit={registerFormSubmit}>
        <label>
          Name
          <input
            type="text"
            name="Name"
            value={name}
            /* Update email state on change */
            onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input
            type="email"
            name="Email"
            value={email}
            /* Update email state on change */
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            name="Password"
            value={password}
            /* Update password state on change */
            onChange={(e) => setPassword(e.target.value)}/>
        </label>
        <label>
          Confirm Password
          <input
            type="password"
            name="confirmPassword"
            value={confirmPassword}
            /* Update password state on change */
            onChange={(e) => setConfirmPassword(e.target.value)}/>
        </label>
        <input type="submit" value="Submit" />
      </form>
    </div>
  );
}