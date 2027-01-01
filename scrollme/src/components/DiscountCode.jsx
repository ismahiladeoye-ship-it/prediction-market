import { useId, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { addDiscount, removeDiscount } from '../store/slices/cartSlice';

const Wrapper = styled.div`
  margin: 14px 0;
  font-size: 14px;
  outline: none;
  button {
    color: var(--ink);
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
  }
`;

const LinkButton = styled.button`
  padding: 4px 0;
  border: none;
  background: none;
  text-decoration: underline;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  input {
    flex: 1;
    min-width: 0;
    height: 44px;
    padding: 0 12px;
    border: 1px solid var(--field);
    border-radius: 10px;
    font-size: 16px;
    text-transform: uppercase;
  }
  input::placeholder {
    text-transform: none;
  }
  strong {
    overflow-wrap: anywhere;
  }
`;

const Apply = styled.button`
  height: 44px;
  padding: 0 18px;
  border: 1.5px solid var(--ink);
  border-radius: 10px;
  background: transparent;
  font-weight: 600;
`;

const Note = styled.p`
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
  a {
    color: var(--ink);
    text-decoration: underline;
  }
`;

const Problem = styled.p`
  margin-top: 6px;
  color: var(--error);
`;

// The discount code on the bag, or a place to type one (bag page and checkout).
// The server keeps the code with the bag and works out what it takes off.
// `refused` is what the shop said about it when they tried to order; `onChange`
// runs once the code has changed. Not a form of its own, as the checkout is one.
const DiscountCode = ({ id, refused, onChange = () => {} }) => {
  const dispatch = useDispatch();
  const inputId = useId();
  const { discountCode, discountPercent, discountProblem, summary, deliveryMethod: delivery } = useSelector((state) => state.cart);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const send = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await dispatch(action).unwrap();
      setCode('');
      setOpen(false);
      onChange();
    } catch (message) {
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const apply = () => {
    if (busy) return;
    if (code.trim()) send(addDiscount({ code, delivery }));
    else setError('Enter your code');
  };
  const problem = error || (discountCode && (refused || discountProblem));

  return (
    <Wrapper id={id} tabIndex={-1}>
      {discountCode && (
        <Row>
          <span>
            Code <strong>{discountCode}</strong>
          </span>
          <LinkButton type='button' aria-label='Remove discount code' disabled={busy} onClick={() => send(removeDiscount({ delivery }))}>
            Remove
          </LinkButton>
        </Row>
      )}
      {!discountCode && !open && (
        <LinkButton type='button' aria-expanded={false} onClick={() => setOpen(true)}>
          Have a discount code?
        </LinkButton>
      )}
      {!discountCode && open && (
        <>
          <label htmlFor={inputId}>Discount code</label>
          <Row>
            <input
              id={inputId}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault(); // or it would place the order
                apply();
              }}
              aria-invalid={Boolean(error)}
              autoFocus
              autoComplete='off'
              autoCapitalize='characters'
              autoCorrect='off'
              spellCheck={false}
              maxLength={40}
            />
            <Apply type='button' disabled={busy} onClick={apply}>
              {busy ? 'Applying…' : 'Apply'}
            </Apply>
          </Row>
        </>
      )}
      {discountPercent && !problem && (
        <Note>
          {discountPercent}% off select items.
          {!summary.discount && (
            <>
              {' '}
              None are in your bag yet. <Link to='/offer'>See the items</Link>
            </>
          )}
        </Note>
      )}
      {problem && <Problem role='alert'>{problem}</Problem>}
    </Wrapper>
  );
};

export default DiscountCode;
