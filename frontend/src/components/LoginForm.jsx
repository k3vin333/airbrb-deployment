import AuthPage from '../pages/AuthPage';

const SubmitForm = () => {

}

export default function LoginForm() {
  return (
    <form>
      <label>
        Email
        <input type="email" name="Email" />
      </label>
      <label>
        Password
        <input type="password" name="Password" />
      </label>
      <input type="submit" value="Submit" />
    </form>
  );
}