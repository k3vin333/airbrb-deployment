import React, { useState, useEffect, useContext } from 'react'

const AuthContext = React.createContext()

export function AuthProvider(props) {
  const [token, setToken] = useState(null);
  const [email, setEmail] = useState(null);

  // Restore token from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('authToken');
    if (storedToken) {
      setToken(storedToken);
      decodeJwtToken(storedToken);
    }
  }, []);

  // Login function - updates state and localStorage
  const login = (newToken) => {
    setToken(newToken);
    decodeJwtToken(newToken);
    localStorage.setItem('authToken', newToken);
  };

  // Logout function - clears state and localStorage
  const logout = () => {
    setToken(null);
    setEmail(null);
    localStorage.removeItem('authToken');
  };

  // Check first if token is null, if not null decode and setEmail to decode
  // email
  const decodeJwtToken = (token) => {
    try {
      if (!token) {
        throw new Error('Token is null');
      }
      const payload = token.split('.')[1];
      const decoded = JSON.parse(atob(payload));
  
      setEmail(decoded.email);
    } catch (error) {
      console.error("Error in decoding jwt token", error);
    }

  }

  // Export functions by adding it to the value object
  const value = {
    token,
    email,
    isLoggedIn: !!token,
    login,
    logout,
    decodeJwtToken
  };

  return (
    <AuthContext.Provider value={value}>
      {props.children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}