import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { Spinner } from '@chakra-ui/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductTile from '../components/ProductTile';
import { Grid, Intro, Title } from '../components/ProductGallery';
import { useShopDetails } from '../context/ShopDetails';
import { offerTerms, openOffer } from '../utils/welcomeOffer';

const Main = styled.main`
  min-height: 60vh;
  padding-bottom: 48px;
`;

const Action = styled.div`
  padding: 12px 16px 28px;
  text-align: center;
  font-size: 14px;
  color: var(--muted);
  button {
    display: block;
    margin: 0 auto 12px;
    height: 50px;
    padding: 0 32px;
    border: none;
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
  }
  strong {
    color: var(--ink);
  }
  a {
    color: var(--ink);
    text-decoration: underline;
  }
`;

// The offer starts with five items: one row on a computer.
const Items = styled(Grid)`
  padding: 0 16px;
  @media (min-width: 900px) {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    padding: 0 32px;
  }
`;

// What the mailing-list offer is on, and how to get a code for it.
const Offer = () => {
  const { welcomeOffer: offer, loaded } = useShopDetails();
  const { discountCode, discountPercent } = useSelector((state) => state.cart);

  return (
    <div>
      <Navbar />
      <Main>
        {!loaded && (
          <Action>
            <Spinner mt={10} color='var(--ink)' />
          </Action>
        )}
        {loaded && !offer && (
          <>
            <Title>Offers</Title>
            <Intro>There&apos;s no offer to join at the moment. A code you already have works until its last day.</Intro>
            <Action>
              <Link to='/products'>See all products</Link>
            </Action>
          </>
        )}
        {offer && (
          <>
            <Title>{offer.percent}% off select items</Title>
            {discountPercent ? (
              <Action>
                Your code <strong>{discountCode}</strong> is on your bag: {discountPercent}% comes off when you add any of these.
              </Action>
            ) : (
              <>
                <Intro>Join our mailing list to get your code.</Intro>
                <Action>
                  <button type='button' onClick={openOffer}>
                    Get my {offer.percent}% off
                  </button>
                  {offerTerms(offer)}.
                </Action>
              </>
            )}
            <Items>
              {offer.products.map((product) => (
                <ProductTile key={product._id} product={product} />
              ))}
            </Items>
          </>
        )}
      </Main>
      <Footer />
    </div>
  );
};

export default Offer;
