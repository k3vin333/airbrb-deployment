import AuthPage from '../pages/AuthPage';
import LoginForm from './components/LoginForm';

function LoginPage() {
  return (
    <AuthPage 
      title="Login" 
      form={<LoginForm />} 
      linkText="Don't have an account? Register" 
      linkTo="/register" 
    />
  );
}

export default LoginPage;