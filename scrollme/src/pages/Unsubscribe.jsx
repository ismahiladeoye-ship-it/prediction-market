import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { ContactUsLink } from './legal/LegalLayout';
import { getErrorMessage } from '../api/client';
import { unsubscribeAPI } from '../services/newsletter/newsletterService';

const Main = styled.main`
  max-width: 560px;
  margin: 0 auto;
  padding: 64px 20px 24px;
  text-align: center;
  font-size: 16px;
  line-height: 1.6;
  h1 {
    margin-bottom: 16px;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: clamp(44px, 11vw, 72px);
    line-height: 1;
    text-transform: uppercase;
  }
  a {
    text-decoration: underline;
  }
`;

const Button = styled.button`
  height: 52px;
  margin: 24px 0 12px;
  padding: 0 32px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font-weight: 600;
  letter-spacing: 0.08em;
  cursor: pointer;
  &:disabled {
    opacity: 0.5;
    cursor: wait;
  }
`;

const ErrorText = styled.p`
  color: var(--error);
`;

// Where the "Unsubscribe" link in our marketing emails leads. It takes a press of
// the button, as some inboxes open every link in an email to check it.
const Unsubscribe = () => {
  const [params] = useSearchParams();
  const [state, setState] = useState({ busy: false, done: null, error: null });

  const unsubscribe = async () => {
    setState({ busy: true, done: null, error: null });
    try {
      const { message } = await unsubscribeAPI({ id: params.get('id') || '', key: params.get('key') || '' });
      setState({ busy: false, done: message, error: null });
    } catch (err) {
      setState({ busy: false, done: null, error: getErrorMessage(err) });
    }
  };

  return (
    <div>
      <Navbar />
      <Main>
        {state.done ? (
          <div role='status'>
            <h1>All done</h1>
            <p>{state.done}</p>
            <p>
              <Link to='/'>Back to the shop</Link>
            </p>
          </div>
        ) : (
          <>
            <h1>Unsubscribe</h1>
            <p>Stop our marketing emails? You&apos;ll still get emails about any orders you place.</p>
            <Button type='button' onClick={unsubscribe} disabled={state.busy}>
              {state.busy ? 'ONE MOMENT…' : 'UNSUBSCRIBE'}
            </Button>
            {state.error && (
              <ErrorText role='alert'>
                {state.error} If it still doesn&apos;t work, <ContactUsLink /> and we&apos;ll take you off the list.
              </ErrorText>
            )}
          </>
        )}
      </Main>
      <Footer />
    </div>
  );
};

export default Unsubscribe;
