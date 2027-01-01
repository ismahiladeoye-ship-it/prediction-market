import styled from 'styled-components';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Spinner, useToast } from '@chakra-ui/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import OrderSummary from '../components/OrderSummary';
import SignInToSeeBag from '../components/auth/SignInToSeeBag';
import DiscountCode from '../components/DiscountCode';
import { viewCart } from '../store/slices/cartSlice';
import { placeOrderAPI } from '../services/orders/orderService';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../utils/format';
import { imageSrc, fallbackTo } from '../utils/imageFallback';
import { countryName } from '../utils/countries';
import PaymentMethodSheet, { isMethodSupported } from '../components/payment/PaymentMethodSheet';
import { MethodLogo } from '../components/payment/PaymentLogos';
import { getPaymentMethodsAPI } from '../services/payments/paymentService';
import { FaChevronRight, FaLock } from 'react-icons/fa';
import { PAYMENT_METHOD_LABELS } from '../utils/format';
import { unavailableMethods } from '../utils/paymentMethods';
import { suggestEmail } from '../utils/emailHint';
import { trackStep } from '../utils/analytics';

const EMPTY_ADDRESS = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'GB' };
const DEFAULT_COUNTRIES = ['GB'];
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i;

// Mirrors the API's checks so mistakes are shown before submitting. `email` is
// asked only of shoppers without an account.
const validate = (a, countries, email) => {
  const errors = {};
  if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()))
    errors.email = 'Enter your email address, e.g. name@example.com';
  if (a.fullName.trim().length < 2) errors.fullName = 'Full name is required';
  if (!/^\+?[0-9 ()-]{7,20}$/.test(a.phone.trim())) errors.phone = 'Enter a valid phone number';
  if (a.line1.trim().length < 3) errors.line1 = 'Address line 1 is required';
  if (a.city.trim().length < 2) errors.city = 'City is required';
  if (a.country === 'GB') {
    if (!UK_POSTCODE.test(a.postalCode.trim().replace(/\s+/g, ' '))) errors.postalCode = 'Enter a valid UK postcode';
  } else if (!/^[A-Za-z0-9 -]{3,12}$/.test(a.postalCode.trim())) errors.postalCode = 'Enter a valid postal code';
  if (!countries.includes(a.country)) errors.country = 'We do not deliver to that country';
  return errors;
};

const Checkout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const user = useSelector((state) => state.user);
  const cart = useSelector((state) => state.cart);
  const guest = !user.isAuthenticated;
  const [email, setEmail] = useState('');
  const [emailSuggestion, setEmailSuggestion] = useState(null);
  const [address, setAddress] = useState({ ...EMPTY_ADDRESS, fullName: user.name || '' });
  const [deliveryMethod, setDeliveryMethod] = useState('standard');
  const [errors, setErrors] = useState({});
  const [refused, setRefused] = useState(null); // { box }: the first one the shop turned down
  const [submitting, setSubmitting] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [payment, setPayment] = useState({ methods: ['card'], testMode: false });
  const [chosenMethod, setPaymentMethod] = useState('card');
  const [sheet, setSheet] = useState(null); // null | 'choose' | 'pay'
  // Countries the store delivers to (from the API).
  const countries = cart.shipToCountries.length ? cart.shipToCountries : DEFAULT_COUNTRIES;
  const uk = address.country === 'GB';
  const unavailable = unavailableMethods(
    cart.items.map((item) => item.price),
    payment
  );
  const paymentMethod = unavailable[chosenMethod] ? 'card' : chosenMethod;

  useEffect(() => {
    getPaymentMethodsAPI()
      .then((data) => {
        setPayment(data);
        // Preselect the first method this device supports (Apple Pay on Apple devices, otherwise card).
        setPaymentMethod(data.methods.find(isMethodSupported) || 'card');
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    dispatch(viewCart(deliveryMethod)).finally(() => setLoaded(true));
  }, [dispatch, deliveryMethod]);

  // Counted once per visit to this page, however often the bag reloads.
  const counted = useRef(false);
  useEffect(() => {
    if (!loaded || !cart.items.length || counted.current) return;
    counted.current = true;
    trackStep('begin_checkout', cart.items);
  }, [loaded, cart.items]);

  useEffect(() => {
    if (!countries.includes(address.country)) setAddress((a) => ({ ...a, country: countries[0] }));
  }, [countries, address.country]);

  // The order button is at the foot of a long page on a phone, so bring what
  // needs their attention into view.
  useEffect(() => {
    const box = refused && document.getElementById(`checkout-${refused.box}`);
    if (!box) return;
    box.scrollIntoView({ block: 'center' });
    box.focus({ preventScroll: true });
  }, [refused]);
  const bagEmpty = loaded && cart.items.length === 0;
  useEffect(() => {
    if (bagEmpty) window.scrollTo(0, 0);
  }, [bagEmpty]);

  const setField = (field) => (e) => {
    setAddress((a) => ({ ...a, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const changeEmail = (value) => {
    setEmail(value);
    setEmailSuggestion(null);
    setErrors((errs) => ({ ...errs, email: undefined }));
  };

  // Step 1: check the address, then ask how the shopper wants to pay.
  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(address, countries, guest ? email : undefined);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`checkout-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    // The shop would refuse the order, so point at the code first.
    if (cart.discountProblem) setRefused({ box: 'discountCode' });
    else setSheet('pay');
  };

  // Step 2: create the order and go to the payment page for the chosen method.
  const placeOrder = async () => {
    setSubmitting(true);
    try {
      const { checkoutUrl, order } = await placeOrderAPI({
        email: guest ? email.trim() : undefined,
        shippingAddress: address,
        deliveryMethod,
        paymentMethod,
      });
      if (checkoutUrl) {
        // Hosted payment page (Stripe Checkout in test mode, or the local mock).
        window.location.assign(checkoutUrl);
      } else {
        // They had already paid for these items (say, in another tab).
        navigate(`/orders/${order.id}?checkout=success`);
      }
    } catch (error) {
      const details = error.response?.data?.details;
      const fieldErrors = {};
      if (Array.isArray(details)) {
        details.forEach((d) => {
          const key = d.field?.replace('shippingAddress.', '');
          if (key) fieldErrors[key] = d.message;
        });
        setErrors(fieldErrors);
      }
      setSheet(null);
      // Only a guest is asked for an email address.
      const signedOut = !guest && fieldErrors.email;
      toast({
        title: 'Could not place your order',
        description: signedOut ? 'You have been signed out. Sign in again to carry on.' : getErrorMessage(error),
        status: 'error',
        duration: 6000,
        isClosable: true,
      });
      await dispatch(viewCart(deliveryMethod));
      setSubmitting(false);
      setRefused({ box: Object.keys(fieldErrors)[0] });
    }
  };

  if (bagEmpty) {
    return (
      <Container>
        <Navbar />
        <Wrapper>
          <Title>CHECKOUT</Title>
          <EmptyState>
            Your bag is empty. <Link to='/products'>Continue shopping</Link>
          </EmptyState>
          {guest && <SignInToSeeBag />}
        </Wrapper>
        <Footer />
      </Container>
    );
  }

  const field = (name, label, { wide, ...props } = {}) => (
    <Field wide={wide}>
      <Label htmlFor={`checkout-${name}`}>{label}</Label>
      <Input
        id={`checkout-${name}`}
        name={name}
        value={address[name]}
        onChange={setField(name)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `checkout-${name}-error` : undefined}
        {...props}
      />
      {errors[name] && <FieldError id={`checkout-${name}-error`}>{errors[name]}</FieldError>}
    </Field>
  );

  return (
    <Container>
      <Navbar />
      <Wrapper>
        <Title>CHECKOUT</Title>
        <Bottom as='form' onSubmit={handleSubmit} noValidate>
          <Info>
            <EmailHeading>
              <SectionTitle>Your email</SectionTitle>
              {guest && (
                <span>
                  Have an account?{' '}
                  <Link to='/login' state={{ from: location }}>
                    Sign in
                  </Link>
                </span>
              )}
            </EmailHeading>
            {guest ? (
              <>
                {field('email', 'Email address', {
                  value: email,
                  onChange: (e) => changeEmail(e.target.value),
                  onBlur: () => setEmailSuggestion(suggestEmail(email)),
                  type: 'email',
                  autoComplete: 'email',
                  autoCapitalize: 'none',
                  autoCorrect: 'off',
                  spellCheck: false,
                  maxLength: 254,
                })}
                {emailSuggestion && (
                  <EmailSuggestion role='status'>
                    Did you mean{' '}
                    <button type='button' onClick={() => changeEmail(emailSuggestion)}>
                      {emailSuggestion}
                    </button>
                    ?
                  </EmailSuggestion>
                )}
                <EmailNote>We&apos;ll send your confirmation and tracking here. No account needed.</EmailNote>
              </>
            ) : (
              <EmailNote>
                We&apos;ll send your confirmation and tracking to <strong>{user.email}</strong>.
              </EmailNote>
            )}

            <SectionTitle>Delivery address</SectionTitle>
            <Grid>
              {field('fullName', 'Full name', { autoComplete: 'name', maxLength: 100 })}
              {field('phone', 'Phone', { autoComplete: 'tel', type: 'tel', maxLength: 20 })}
              {field('line1', 'Address line 1', { autoComplete: 'address-line1', maxLength: 200, wide: true })}
              {field('line2', 'Address line 2 (optional)', { autoComplete: 'address-line2', maxLength: 200, wide: true })}
              {field('city', 'City', { autoComplete: 'address-level2', maxLength: 100 })}
              {field('state', uk ? 'County (optional)' : 'State / Region (optional)', { autoComplete: 'address-level1', maxLength: 100 })}
              {field('postalCode', uk ? 'Postcode' : 'Postal code', { autoComplete: 'postal-code', maxLength: 12 })}
              <Field>
                <Label htmlFor='checkout-country'>Country</Label>
                {countries.length === 1 ? (
                  <Input id='checkout-country' value={countryName(countries[0])} readOnly aria-describedby='checkout-country-note' />
                ) : (
                  <Select id='checkout-country' value={address.country} onChange={setField('country')} autoComplete='country'>
                    {countries.map((code) => (
                      <option key={code} value={code}>
                        {countryName(code)}
                      </option>
                    ))}
                  </Select>
                )}
                {countries.length === 1 && (
                  <FieldNote id='checkout-country-note'>
                    We deliver to {countries[0] === 'GB' ? 'UK' : countryName(countries[0])} addresses only.
                  </FieldNote>
                )}
                {errors.country && <FieldError>{errors.country}</FieldError>}
              </Field>
            </Grid>

            <SectionTitle>Delivery method</SectionTitle>
            <Options role='radiogroup' aria-label='Delivery method'>
              {(cart.deliveryOptions.length ? cart.deliveryOptions : [{ method: 'standard', label: 'Standard', price: 0 }]).map((opt) => (
                <Option key={opt.method} selected={deliveryMethod === opt.method}>
                  <input
                    type='radio'
                    name='deliveryMethod'
                    value={opt.method}
                    checked={deliveryMethod === opt.method}
                    onChange={() => setDeliveryMethod(opt.method)}
                  />
                  <span>{opt.label}</span>
                  <strong>{opt.price === 0 ? 'Free' : formatPrice(opt.price)}</strong>
                </Option>
              ))}
            </Options>

            <SectionTitle>Payment method</SectionTitle>
            <PaymentCard type='button' onClick={() => setSheet('choose')} aria-label='Change payment method'>
              <MethodLogo method={paymentMethod} />
              <span>{PAYMENT_METHOD_LABELS[paymentMethod]}</span>
              <ViewAll>
                Change <FaChevronRight size={12} />
              </ViewAll>
            </PaymentCard>
            <SecureNote>
              <FaLock size={11} /> Card details are entered on our payment provider&apos;s secure page and never stored by Get It Sourced.
            </SecureNote>

            <SectionTitle>Items ({cart.totalQuantity})</SectionTitle>
            {cart.issues.map((issue) => (
              <IssueBox key={`${issue.productId}-${issue.size}`} role='alert'>
                {issue.message} — <Link to='/cart'>update your bag</Link>
              </IssueBox>
            ))}
            {cart.items.map((item) => (
              <Item key={`${item.productId}-${item.size}`}>
                <img src={imageSrc(item.image, item)} alt={item.name} onError={fallbackTo(item)} />
                <div>
                  <ItemBrand>{item.brand}</ItemBrand>
                  <p>{item.name}</p>
                  <ItemMeta>
                    {item.size ? `Size ${item.size} · ` : ''}Qty {item.quantity}
                  </ItemMeta>
                </div>
                <ItemPrice>{formatPrice(item.lineTotal)}</ItemPrice>
              </Item>
            ))}
          </Info>
          <Side>
            {!loaded ? (
              <Spinner color='var(--ink)' />
            ) : (
              <OrderSummary
                summary={cart.summary}
                compact
                beforeTotal={
                  <DiscountCode
                    id='checkout-discountCode'
                    refused={errors.discountCode}
                    onChange={() => setErrors((errs) => ({ ...errs, discountCode: undefined }))}
                  />
                }
              >
                <Button type='submit' disabled={submitting || cart.issues.length > 0 || cart.items.length === 0}>
                  {submitting ? 'PLACING ORDER…' : 'PLACE ORDER'}
                </Button>
                <Note>You will choose how to pay next. Stock is held for 30 minutes while you pay.</Note>
                <Note>
                  By placing your order you agree to our <Link to='/terms'>Terms &amp; conditions</Link>. You can cancel within 14 days of
                  delivery: see <Link to='/returns'>Returns</Link> and our <Link to='/privacy'>Privacy policy</Link>.
                </Note>
              </OrderSummary>
            )}
          </Side>
        </Bottom>
      </Wrapper>
      <Footer />
      <PaymentMethodSheet
        isOpen={Boolean(sheet)}
        methods={payment.methods}
        unavailable={unavailable}
        selected={paymentMethod}
        onSelect={setPaymentMethod}
        onClose={() => !submitting && setSheet(null)}
        onConfirm={sheet === 'pay' ? placeOrder : () => setSheet(null)}
        total={sheet === 'pay' ? cart.summary.total : undefined}
        busy={submitting}
        confirmLabel={sheet === 'pay' ? 'Confirm' : 'Use this method'}
        testMode={payment.testMode}
      />
    </Container>
  );
};

export default Checkout;

const Container = styled.div``;

const Wrapper = styled.div`
  padding: 20px;
  margin-top: 40px;
`;

const Title = styled.h1`
  font-family: var(--font-display);
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.01em;
  line-height: 1;
  font-size: clamp(44px, 10vw, 72px);
  text-align: center;
  margin-bottom: 20px;
`;

const Bottom = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 30px;
  margin-inline: auto;

  @media (min-width: 768px) {
    flex-direction: row;
    width: 90%;
  }
  @media (min-width: 1024px) {
    width: 74%;
  }
`;

const Info = styled.div`
  flex: 3;
  min-width: 0;
`;

const Side = styled.div`
  flex: 2;
`;

const SectionTitle = styled.h2`
  font-size: 18px;
  font-weight: 600;
  margin: 20px 0 12px;
`;

const EmailHeading = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-size: 14px;
  a {
    font-weight: 600;
    text-decoration: underline;
  }
`;

const EmailNote = styled.p`
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  strong {
    color: var(--ink);
    overflow-wrap: anywhere;
  }
`;

const EmailSuggestion = styled.p`
  margin-top: 6px;
  font-size: 14px;
  button {
    font-weight: 600;
    text-decoration: underline;
    overflow-wrap: anywhere;
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px 16px;
  @media (min-width: 600px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  grid-column: ${(props) => (props.wide ? '1 / -1' : 'auto')};
`;

const Label = styled.label`
  font-size: 13px;
  font-weight: 600;
`;

const Input = styled.input`
  padding: 10px;
  border: 1px solid ${(props) => (props['aria-invalid'] ? 'var(--error)' : 'var(--field)')};
  border-radius: 4px;
  &[readonly] {
    background: var(--soft);
  }
`;

const Select = styled.select`
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--surface);
  color: var(--ink);
`;

const FieldError = styled.span`
  color: var(--error);
  font-size: 12px;
`;

const FieldNote = styled.span`
  color: var(--muted);
  font-size: 12px;
`;

const Options = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Option = styled.label`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid ${(props) => (props.selected ? 'var(--accent)' : 'var(--field)')};
  border-radius: 6px;
  cursor: pointer;
  span {
    flex: 1;
  }
  input {
    accent-color: var(--accent);
  }
`;

const Item = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  img {
    width: 64px;
    height: 80px;
    object-fit: cover;
  }
  div {
    flex: 1;
    min-width: 0;
    font-size: 14px;
  }
`;

const ItemBrand = styled.p`
  font-weight: 600;
`;

const ItemMeta = styled.p`
  color: #777;
  font-size: 13px;
`;

const ItemPrice = styled.span`
  font-size: 18px;
  font-weight: 300;
  white-space: nowrap;
`;

const Button = styled.button`
  width: 100%;
  height: 52px;
  border-radius: 999px;
  letter-spacing: 0.08em;
  background-color: var(--ink);
  color: var(--paper);
  font-weight: 600;
  cursor: pointer;
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const PaymentCard = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--surface);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  font-size: 16px;
  span:nth-child(2) {
    flex: 1;
  }
  &:hover {
    border-color: var(--accent);
  }
`;

const ViewAll = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #1a73e8;
  font-size: 14px;
`;

const SecureNote = styled.p`
  margin-top: 8px;
  font-size: 12px;
  color: #1a7f37;
  display: flex;
  align-items: center;
  gap: 6px;
`;

const Note = styled.p`
  margin-top: 10px;
  font-size: 12px;
  color: #777;
  a {
    text-decoration: underline;
  }
`;

const IssueBox = styled.div`
  padding: 10px 14px;
  border-left: 3px solid red;
  background-color: #fff5f5;
  font-size: 14px;
  margin-bottom: 8px;
  a {
    text-decoration: underline;
  }
`;

const EmptyState = styled.p`
  padding: 60px 0;
  text-align: center;
  font-size: 18px;
  font-weight: 300;
  a {
    color: var(--accent);
    text-decoration: underline;
  }
`;
