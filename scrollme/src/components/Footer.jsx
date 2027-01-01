import styled, { keyframes } from 'styled-components';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaApplePay, FaCcAmex, FaCcMastercard, FaCcVisa, FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa';
import { SiKlarna } from 'react-icons/si';
import { storeConfig } from '../data';
import { departmentLink, departments } from '../utils/taxonomy';
import { useShopDetails } from '../context/ShopDetails';
import useJoinList from '../hooks/useJoinList';
import { countingEnabled, openCookieSettings } from '../utils/analytics';
import { limitNote } from '../utils/welcomeOffer';

const scroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
`;

const DESKTOP = '@media (min-width: 900px)';

const FooterEl = styled.footer`
  margin-top: 72px;
  background: var(--paper);
  border-top: 1px solid var(--line);
  text-align: center;
`;

const Top = styled.div`
  ${DESKTOP} {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 48px;
    padding: 40px 32px 0;
  }
`;

const BrandBlock = styled.div`
  min-width: 0;
`;

const Marquee = styled.div`
  overflow: hidden;
  padding: 36px 0 10px;
  -webkit-mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
  mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
  ${DESKTOP} {
    padding-top: 0;
  }
`;

const Track = styled.div`
  display: flex;
  width: max-content;
  animation: ${scroll} 28s linear infinite;
  span {
    display: inline-flex;
    align-items: center;
    gap: 36px;
    padding-right: 36px;
    font-family: var(--font-display);
    font-size: clamp(64px, 16vw, 140px);
    line-height: 1;
    white-space: nowrap;
    ${DESKTOP} {
      font-size: 96px;
    }
  }
  i {
    display: inline-block;
    width: 0.3em;
    height: 0.3em;
    background: var(--ink);
    transform: rotate(45deg);
    border-radius: 3px;
  }
`;

const Location = styled.p`
  margin: 18px 0 40px;
  font-size: 17px;
  letter-spacing: 0.04em;
  ${DESKTOP} {
    margin-bottom: 0;
    font-size: 15px;
  }
`;

const Signup = styled.form`
  max-width: 560px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  h2 {
    font-family: var(--font-display);
    font-weight: 400;
    font-size: clamp(24px, 6vw, 32px);
    line-height: 1.15;
    letter-spacing: 0.02em;
    margin-bottom: 14px;
  }
  input {
    min-width: 0;
    height: 56px;
    padding: 0 20px;
    border-radius: 10px;
    border: 1px solid var(--field);
    background: var(--surface);
    color: var(--ink);
    font-size: 17px;
  }
  input::placeholder {
    color: var(--muted);
  }
  button {
    height: 56px;
    padding: 0 22px;
    border-radius: 10px;
    border: 1.5px solid var(--ink);
    background: var(--ink);
    color: var(--paper);
    font-size: 17px;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover {
    opacity: 0.88;
  }
  ${DESKTOP} {
    padding: 0;
    h2 {
      font-size: 20px;
      letter-spacing: 0.04em;
      margin-bottom: 4px;
    }
  }
`;

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  ${DESKTOP} {
    flex-direction: row;
    gap: 10px;
    input {
      flex: 1;
      height: 48px;
      font-size: 15px;
    }
    button {
      height: 48px;
      font-size: 15px;
    }
  }
`;

const Notice = styled.p`
  font-size: 14px;
  color: ${({ $error }) => ($error ? 'var(--sale)' : 'var(--ink)')};
  strong {
    white-space: nowrap;
  }
`;

const SmallPrint = styled.p`
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
  a {
    text-decoration: underline;
  }
`;

const Socials = styled.div`
  display: flex;
  justify-content: center;
  gap: 34px;
  margin: 40px 0 8px;
  a {
    color: var(--ink);
  }
  ${DESKTOP} {
    margin-top: 24px;
  }
`;

const Bottom = styled.div`
  margin-top: 48px;
  padding: 22px 24px 28px;
  border-top: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  font-size: 13px;
  color: var(--muted);
  ${DESKTOP} {
    flex-direction: row;
    justify-content: space-between;
    padding: 22px 32px 28px;
  }
`;

const Links = styled.nav`
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 20px;
    list-style: none;
  }
  a,
  button {
    color: var(--ink);
  }
  button {
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    cursor: pointer;
  }
  a:hover,
  button:hover {
    text-decoration: underline;
  }
`;

const Payments = styled.div`
  display: flex;
  gap: 10px;
  color: var(--ink);
`;

const SOCIAL_ICONS = [
  ['instagram', 'Instagram', FaInstagram],
  ['whatsapp', 'WhatsApp', FaWhatsapp],
  ['tiktok', 'TikTok', FaTiktok],
];

const Footer = () => {
  const [email, setEmail] = useState('');
  const { busy, error, joined, join } = useJoinList('footer');
  const shop = useShopDetails();
  const offer = shop.welcomeOffer;
  const brand = shop.name.toUpperCase();
  const socials = SOCIAL_ICONS.filter(([key]) => shop.socials[key]);

  const subscribe = async (e) => {
    e.preventDefault();
    if (await join(email)) setEmail('');
  };

  return (
    <FooterEl>
      <Top>
        <BrandBlock>
          <Marquee aria-hidden='true'>
            <Track>
              {[0, 1].map((half) => (
                <span key={half}>
                  {[0, 1, 2].map((n) => (
                    <span key={n}>
                      {brand} <i />
                    </span>
                  ))}
                </span>
              ))}
            </Track>
          </Marquee>
          {storeConfig.location && <Location>{storeConfig.location}</Location>}
        </BrandBlock>

        <div>
          <Signup onSubmit={subscribe} aria-labelledby='newsletter-title'>
            <h2 id='newsletter-title'>
              {offer ? `Sign up for ${offer.percent}% off your first order` : 'Sign up for new drops and restocks'}
            </h2>
            <Fields>
              <input
                type='email'
                placeholder='Email'
                aria-label='Email'
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete='email'
              />
              <button type='submit' disabled={busy}>
                {busy ? 'Subscribing…' : 'Subscribe'}
              </button>
            </Fields>
            {error && (
              <Notice role='status' $error>
                {error}
              </Notice>
            )}
            {joined && (
              <Notice role='status'>
                {joined.message}
                {joined.discount && (
                  <>
                    {' '}
                    Your code is <strong>{joined.discount.code}</strong>. It&apos;s already on your bag
                    {joined.discount.emailed && ", and we've emailed it to you"}.
                  </>
                )}
              </Notice>
            )}
            {offer && !joined && (
              <SmallPrint>
                Hear about new drops and restocks first. One code each{limitNote(offer)}, for {offer.days}{' '}
                {offer.days === 1 ? 'day' : 'days'}. Unsubscribe at any time: see our <Link to='/privacy'>Privacy policy</Link>.
              </SmallPrint>
            )}
          </Signup>

          {socials.length > 0 && (
            <Socials>
              {socials.map(([key, label, Icon]) => (
                <a key={key} href={shop.socials[key]} target='_blank' rel='noopener noreferrer' aria-label={label}>
                  <Icon size={30} />
                </a>
              ))}
            </Socials>
          )}
        </div>
      </Top>

      <Bottom>
        <p>
          © {new Date().getFullYear()} {shop.legalName || shop.name}
        </p>
        <Links aria-label='Footer'>
          <ul>
            <li>
              <Link to='/products'>Shop all</Link>
            </li>
            {departments.map((d) => (
              <li key={d.slug}>
                <Link to={departmentLink(d.slug)}>{d.title}</Link>
              </li>
            ))}
            <li>
              <Link to='/about'>About us</Link>
            </li>
            <li>
              <Link to='/contact-us'>Contact</Link>
            </li>
            <li>
              <Link to='/account'>Orders</Link>
            </li>
            <li>
              <Link to='/wishlist'>Wishlist</Link>
            </li>
            <li>
              <a href='/#faq'>FAQ</a>
            </li>
            <li>
              <Link to='/delivery'>Delivery</Link>
            </li>
            <li>
              <Link to='/returns'>Returns</Link>
            </li>
            <li>
              <Link to='/terms'>Terms</Link>
            </li>
            <li>
              <Link to='/privacy'>Privacy</Link>
            </li>
            {countingEnabled() && (
              <li>
                <button type='button' onClick={openCookieSettings}>
                  Cookie settings
                </button>
              </li>
            )}
            {shop.email && (
              <li>
                <a href={`mailto:${shop.email}`}>{shop.email}</a>
              </li>
            )}
          </ul>
        </Links>
        {/* Only the methods switched on for checkout (PAYMENT_METHODS: card, Apple Pay, Klarna). */}
        <Payments aria-label='Accepted payment methods: Visa, Mastercard, American Express, Apple Pay, Klarna'>
          <FaCcVisa size={28} />
          <FaCcMastercard size={28} />
          <FaCcAmex size={28} />
          <FaApplePay size={32} />
          <SiKlarna size={22} />
        </Payments>
      </Bottom>
    </FooterEl>
  );
};

export default Footer;
