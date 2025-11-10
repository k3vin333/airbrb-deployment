import AuthPage from '../pages/AuthPage';
import RegisterForm from './components/RegisterForm';

function RegisterPage() {
  return (
    <AuthPage 
      title="Register" 
      form={<RegisterForm />} 
      linkText="Already have an account? Login" 
      linkTo="/login" 
    />
  );
}

export default RegisterPage;