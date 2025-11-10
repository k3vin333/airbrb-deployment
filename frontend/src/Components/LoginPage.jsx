import AuthPage from './AuthPage';
import LoginForm from './Components/LoginForm';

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