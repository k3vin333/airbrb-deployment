import AuthPage from './AuthPage';
import RegisterForm from './Components/RegisterForm';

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