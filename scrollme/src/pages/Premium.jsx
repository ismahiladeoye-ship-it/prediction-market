import Navbar from '../components/Navbar';
import ProductGallery from '../components/ProductGallery';
import Footer from '../components/Footer';

// The Premium page: the owner's hand-picked pieces (products tagged
// "premium"). They are price on request, so each shows "Contact only" and a Contact us
// button instead of Add to bag.
const Premium = () => (
  <div>
    <Navbar />
    <main>
      <ProductGallery
        tag='premium'
        title='Premium'
        intro='Hand-picked pieces. Contact us for the price and to order.'
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Premium', to: '/premium' },
        ]}
      />
    </main>
    <Footer />
  </div>
);

export default Premium;
