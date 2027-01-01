import { useEffect, useRef, useState } from 'react';
import { Modal, ModalCloseButton, ModalContent, ModalHeader } from '@chakra-ui/react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useShopDetails } from '../context/ShopDetails';
import useJoinList from '../hooks/useJoinList';
import { lastDay, limitNote, markOfferSeen, offerSeen, offerTerms, OPEN_OFFER } from '../utils/welcomeOffer';

// Seconds on the shop, with its tab in view, before the offer opens.
export const SHOW_AFTER = 40;
const PHOTO = '/hero/outerwear-owner.webp';
// Pages where people are ordering, signing in, writing to us or reading the small print.
const QUIET_PAGES =
  /^\/(admin|cart|checkout|orders|account|login|register|forgot-password|verify-email|contact-us|unsubscribe|privacy|terms|returns|delivery)(\/|$)/;

const WIDE = '@media (min-width: 900px)';

// On a phone the photo takes whatever height the words leave.
const Layout = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  ${WIDE} {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
`;

const Photo = styled.img`
  flex: 1 0 28vh;
  width: 100%;
  min-height: 0;
  object-fit: cover;
  object-position: 50% 8%;
  mask-image: linear-gradient(#000 70%, transparent);
  @media (max-height: 600px) {
    display: none;
  }
  ${WIDE} {
    display: block;
    height: 100vh;
    mask-image: none;
  }
`;

const Panel = styled.div`
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  padding: 8px 24px 28px;
  text-align: center;
  @media (max-height: 600px) {
    padding-top: 56px; /* clear of the cross */
  }
  ${WIDE} {
    align-self: center;
    padding: 40px 24px;
  }
`;

const Title = styled.h2`
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 34px;
  line-height: 1;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  strong {
    display: block;
    font-weight: 400;
    font-size: clamp(84px, 27vw, 132px);
    line-height: 0.9;
  }
  &.joined {
    font-size: 60px;
  }
`;

const Intro = styled.p`
  margin: 14px 0 20px;
  font-size: 16px;
  line-height: 1.5;
  text-wrap: balance;
`;

const Fields = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
  input {
    height: 54px;
    padding: 0 18px;
    border: 1px solid var(--field);
    border-radius: 10px;
    font-size: 17px;
  }
`;

const Main = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 54px;
  border: none;
  border-radius: 10px;
  background: var(--ink);
  color: var(--paper);
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  &:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`;

const Quiet = styled.button`
  height: 44px;
  margin-top: 4px;
  padding: 0 16px;
  border: none;
  background: none;
  color: var(--ink);
  font-size: 15px;
  text-decoration: underline;
  cursor: pointer;
`;

const ErrorText = styled.p`
  color: var(--error);
  font-size: 14px;
`;

const Small = styled.p`
  margin-top: 8px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
  a {
    text-decoration: underline;
  }
`;

const Code = styled.p`
  margin: 20px 0;
  padding: 18px 12px;
  border: 2px dashed var(--ink);
  border-radius: 12px;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0.08em;
  user-select: all;
`;

// Never over another panel, or while someone is typing.
const goodMoment = () => !document.querySelector('[role="dialog"]') && !document.activeElement?.matches('input, textarea, select');

// Money off select items for joining the mailing list. Opens over the whole screen
// once on each device, for visitors who aren't signed in, and whenever openOffer()
// asks for it. Closes with the cross, "No thanks", Escape or the Back button. The
// same offer stays in the footer. Its terms and products are set in Admin → Mailing
// list.
const WelcomeOffer = () => {
  const { name, welcomeOffer: offer } = useShopDetails();
  const { isAuthenticated, authChecked } = useSelector((state) => state.user);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [seenBefore] = useState(offerSeen);
  const [email, setEmail] = useState('');
  const { busy, error, joined, join } = useJoinList('popup');
  const seconds = useRef(0);
  const title = useRef(null);

  const waiting = Boolean(offer) && authChecked && !isAuthenticated && !seenBefore;
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      seconds.current += 1;
      // Fetched just before it is needed, so the screen doesn't open half empty.
      if (seconds.current === SHOW_AFTER - 5) new Image().src = PHOTO;
      if (seconds.current < SHOW_AFTER || QUIET_PAGES.test(pathname) || offerSeen() || !goodMoment()) return;
      markOfferSeen();
      setOpen(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [waiting, pathname]);

  const close = () => setOpen(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const show = () => {
      markOfferSeen();
      setOpen(true);
    };
    window.addEventListener(OPEN_OFFER, show);
    return () => window.removeEventListener(OPEN_OFFER, show);
  }, []);
  // Takes screen readers to the code once there is one.
  useEffect(() => {
    if (joined) title.current?.focus();
  }, [joined]);

  const submit = (e) => {
    e.preventDefault();
    join(email);
  };

  if (!offer) return null;
  const discount = joined?.discount;

  return (
    <Modal isOpen={open} onClose={close} size='full' motionPreset='none' initialFocusRef={title}>
      <ModalContent bg='var(--paper)'>
        <ModalCloseButton zIndex={1} boxSize='44px' borderRadius='full' bg='rgba(0, 0, 0, 0.65)' color='#fff' aria-label='Close' />
        <Layout>
          <Photo src={PHOTO} alt='' />
          <Panel>
            <ModalHeader ref={title} tabIndex={-1} p={0} outline='none'>
              {joined ? (
                <Title className='joined'>You&apos;re in</Title>
              ) : (
                <Title>
                  <strong>{offer.percent}% off</strong> select items
                </Title>
              )}
            </ModalHeader>
            {!joined && (
              <>
                <Intro>Join our mailing list to get your code.</Intro>
                <Fields onSubmit={submit}>
                  <input
                    type='email'
                    placeholder='Email'
                    aria-label='Email'
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete='email'
                    maxLength={254}
                  />
                  {error && <ErrorText role='alert'>{error}</ErrorText>}
                  <Main type='submit' disabled={busy}>
                    {busy ? 'Getting your code…' : `Get my ${offer.percent}% off`}
                  </Main>
                </Fields>
                <Quiet type='button' onClick={close}>
                  No thanks
                </Quiet>
                <Small>
                  By signing up you agree to get marketing emails from {name}. You can unsubscribe at any time: see our{' '}
                  <Link to='/privacy' target='_blank'>
                    Privacy policy
                  </Link>
                  . {offerTerms(offer)}:{' '}
                  <Link to='/offer' target='_blank'>
                    see the items
                  </Link>
                  .
                </Small>
              </>
            )}
            {joined && (
              <>
                {discount ? (
                  <>
                    <Intro>
                      Here&apos;s your code for {discount.percent}% off select items{limitNote(discount)}:
                    </Intro>
                    <Code>{discount.code}</Code>
                    <Intro>
                      It&apos;s already on your bag, so the money comes off when you add one of them. Use it by{' '}
                      {lastDay(discount.expiresAt)}.{' '}
                      {discount.emailed ? "We've emailed it to you too." : 'Make a note of it to use it on another device.'}
                    </Intro>
                  </>
                ) : (
                  <Intro>{joined.message}</Intro>
                )}
                {discount && (
                  <Main as={Link} to='/offer' onClick={close}>
                    See the items
                  </Main>
                )}
                <Quiet type='button' onClick={close}>
                  Keep shopping
                </Quiet>
              </>
            )}
          </Panel>
        </Layout>
      </ModalContent>
    </Modal>
  );
};

export default WelcomeOffer;
