import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import AuthPage from './pages/AuthPage';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />}> </Route>
          <Route path="/login" element={<AuthPage title="Login" form={<LoginForm />} linkText="Don't have an account? Register" linkTo="/register" />} />
          <Route path="/register" element={<AuthPage title="Register" form={<RegisterForm />} linkText="Already registered? Login" linkTo="/login" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
