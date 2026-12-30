import styled from 'styled-components';
import { Link, useLocation } from 'react-router-dom';

const Text = styled.p`
  width: 100%;
  text-align: center;
  font-size: 15px;
  color: var(--muted);
  a {
    color: var(--accent);
    text-decoration: underline;
  }
`;

// Under an empty bag, for visitors who are signed out: what they saved to an
// account shows only once they sign in.
const SignInToSeeBag = () => {
  const location = useLocation();
  return (
    <Text>
      Have an account?{' '}
      <Link to='/login' state={{ from: location }}>
        Sign in
      </Link>{' '}
      to see what you saved.
    </Text>
  );
};

export default SignInToSeeBag;
