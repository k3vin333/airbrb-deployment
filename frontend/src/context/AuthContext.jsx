import React, { useState, useEffect, useContext } from 'react'

const AuthContext = React.createContext()

export function AuthProvider(props) {
  const [token, setToken] = useState(null)

  // Restore token from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('authToken');
    if (storedToken) {
      setToken(storedToken);
    }
  }, []);

  // Login function - updates state and localStorage
  const login = (newToken) => {
    setToken(newToken);
    localStorage.setItem('authToken', newToken);
  };

  // Logout function - clears state and localStorage
  const logout = () => {
    setToken(null);
    localStorage.removeItem('authToken');
  };

  const value = {
    token,
    isLoggedIn: !!token,
    login,
    logout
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
































