import styled from 'styled-components';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi2';
import { getHomeContentAPI } from '../../services/site/siteService';
import { starterHero, toHero } from '../../utils/heroSlides';

const Wrap = styled.section`
  padding: 16px;
  @media (min-width: 900px) {
    padding: 24px 32px;
  }
`;

const Card = styled.div`
  position: relative;
  overflow: hidden;
  border-radius: var(--radius);
  height: clamp(340px, 50vh, 420px);
  background: #1a1a1a;
  @media (min-width: 900px) {
    height: clamp(340px, 52vh, 420px);
  }
  color: white;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.18);
`;

const Slide = styled.div`
  position: absolute;
  inset: 0;
  opacity: ${({ $active }) => ($active ? 1 : 0)};
  transition: opacity 0.8s ease;
  background-image: linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.25) 45%, rgba(0, 0, 0, 0.6) 100%),
    url(${({ $img }) => JSON.stringify($img)});
  background-size: cover;
  background-position: ${({ $position }) => $position || 'center'};
  filter: ${({ $mono }) => ($mono ? 'grayscale(1) contrast(1.08)' : 'none')};
`;

const Content = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  top: 14%;
  padding: 0 28px;
  max-width: 900px;
  @media (min-width: 900px) {
    top: 50%;
    transform: translateY(-58%);
    padding: 0 64px;
  }
`;

const Title = styled.h1`
  font-family: var(--font-display);
  font-weight: 400;
  text-transform: uppercase;
  font-size: clamp(38px, 8.5vw, 64px);
  line-height: 0.92;
  letter-spacing: 0.01em;
`;

const Subtitle = styled.p`
  margin: 12px 0 18px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: clamp(12px, 3.2vw, 15px);
`;

const Cta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 110px;
  height: 46px;
  padding: 0 26px;
  border-radius: 14px;
  background: white;
  color: #0d0d0d;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  transition: transform 0.2s ease;
  &:hover {
    transform: translateY(-2px);
  }
`;

const Controls = styled.div`
  position: absolute;
  bottom: 18px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  gap: 18px;
`;

const Control = styled.button`
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: none;
  background: white;
  color: #0d0d0d;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.2);
`;

// Rounded, dark hero card (made smaller at the owner's request, Dec 2026) that cross-fades between the cover images set in
// Admin → Home page (or the starter ones).
const Hero = () => {
  const [hero, setHero] = useState(null);
  const slides = hero?.slides || [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let current = true;
    getHomeContentAPI()
      .then((content) => current && setHero(toHero(content)))
      .catch(() => current && setHero(starterHero()));
    return () => {
      current = false;
    };
  }, []);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduced || slides.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const go = (step) => setIndex((i) => (i + step + slides.length) % slides.length);
  const slide = slides[index];

  // Same size while loading, so the page does not jump.
  if (!slide) {
    return (
      <Wrap aria-label='Featured'>
        <Card aria-busy='true' />
      </Wrap>
    );
  }

  return (
    <Wrap aria-roledescription='carousel' aria-label='Featured'>
      <Card
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {slides.map((s, i) => (
          <Slide key={`${i}-${s.image}`} $img={s.image} $position={s.position} $mono={hero.mono} $active={i === index} aria-hidden='true' />
        ))}
        <Content aria-live='polite'>
          <Title>{slide.title}</Title>
          <Subtitle>{slide.subtitle}</Subtitle>
          <Cta to={slide.link}>{slide.cta}</Cta>
        </Content>
        {slides.length > 1 && (
          <Controls>
            <Control type='button' aria-label='Previous slide' onClick={() => go(-1)}>
              <HiOutlineChevronLeft size={20} />
            </Control>
            <Control type='button' aria-label='Next slide' onClick={() => go(1)}>
              <HiOutlineChevronRight size={20} />
            </Control>
          </Controls>
        )}
      </Card>
    </Wrap>
  );
};

export default Hero;
