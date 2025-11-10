import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';




function App() {
  
  return (
    <BrowserRouter>
    <p>Hi</p>
      <Routes>
        <Route path="/" element={<HomePage />}> </Route>
        <Route path="/login" element={<LoginForm />}> </Route>
        <Route path="/register" element={<RegisterForm />}> </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App
