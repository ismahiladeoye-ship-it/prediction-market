import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { HiHeart, HiOutlineHeart } from 'react-icons/hi2';
import { toggleWishlist } from '../store/slices/wishlistSlice';
import { formatPrice, retailSaving } from '../utils/format';
import { imageSrc, fallbackTo, illustrativePhoto } from '../utils/imageFallback';

const Card = styled.article`
  position: relative;
  min-width: 0;
`;

const ImageLink = styled(Link)`
  position: relative;
  display: block;
  aspect-ratio: 3 / 4;
  border-radius: 14px;
  overflow: hidden;
  background: var(--soft);
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }
  &:hover img {
    transform: scale(1.04);
  }
`;

// Marks a look-alike photo, so nobody mistakes it for the item itself.
const Illustrative = styled.span`
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.7);
  color: #ddd;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
`;

const Heart = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: none;
  background: rgba(0, 0, 0, 0.55);
  color: var(--ink);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
`;

const Badge = styled.span`
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--paper);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

const Brand = styled.p`
  margin-top: 10px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
`;

const Name = styled(Link)`
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-top: 2px;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.35;
`;

const Price = styled.p`
  margin-top: 4px;
  font-size: 15px;
  font-weight: 700;
`;

const Was = styled.s`
  margin-left: 4px;
  font-weight: 400;
  color: var(--muted);
`;

// Beside "Contact only" on Premium (price-on-request) items.
const PremiumNote = styled.span`
  display: inline-block;
  margin-left: 4px;
  vertical-align: middle;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--muted);
`;

const Save = styled.span`
  margin-left: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--save);
`;

// Product card used on the home page and in listings.
const ProductTile = ({ product }) => {
  const dispatch = useDispatch();
  const onRequest = Boolean(product.priceOnRequest);
  const saving = onRequest ? null : retailSaving(product.price, product.retailPrice);
  const inWishlist = useSelector((state) => state.wishlist.items.some((w) => w._id === product._id));
  const href = `/${product.category || 'product'}/${product._id}`;
  const soldOut = product.inStock === false;
  const lookAlike = illustrativePhoto(product.imageUrl, product);

  return (
    <Card>
      <ImageLink to={href} aria-label={product.name}>
        <img src={imageSrc(product.imageUrl, product)} alt='' loading='lazy' onError={fallbackTo(product)} />
        {lookAlike && <Illustrative>Illustrative photo</Illustrative>}
      </ImageLink>
      {soldOut && <Badge>Sold out</Badge>}
      <Heart
        type='button'
        aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        onClick={() => dispatch(toggleWishlist(product))}
      >
        {inWishlist ? <HiHeart size={20} /> : <HiOutlineHeart size={20} />}
      </Heart>
      {product.brand && <Brand>{product.brand}</Brand>}
      <Name to={href}>{product.name}</Name>
      <Price>
        {onRequest ? (
          <>
            <span aria-label='Price: contact us'>Contact only</span> <PremiumNote>Premium product · Contact to buy</PremiumNote>
          </>
        ) : (
          formatPrice(product.price)
        )}
        {saving && (
          <>
            {' '}
            <Was aria-label={`Retail price ${formatPrice(saving.retail)}`}>{formatPrice(saving.retail)}</Was>
            <Save>Save {saving.percent}%</Save>
          </>
        )}
      </Price>
    </Card>
  );
};

export default ProductTile;
