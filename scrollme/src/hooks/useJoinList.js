import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getErrorMessage } from '../api/client';
import { subscribeAPI } from '../services/newsletter/newsletterService';
import { viewCart } from '../store/slices/cartSlice';
import { markOfferSeen } from '../utils/welcomeOffer';

// Joining the mailing list, from the footer or the full-screen offer. `joined` is
// the shop's answer: { message, discount }.
const useJoinList = (source) => {
  const dispatch = useDispatch();
  const delivery = useSelector((state) => state.cart.deliveryMethod);
  const [state, setState] = useState({ busy: false, error: null, joined: null });

  const join = async (email) => {
    setState({ busy: true, error: null, joined: null });
    try {
      const joined = await subscribeAPI({ email: email.trim(), source });
      markOfferSeen();
      // The code is on the bag already: show what it takes off, if the bag is open.
      if (joined.discount) dispatch(viewCart(delivery));
      setState({ busy: false, error: null, joined });
      return true;
    } catch (err) {
      setState({ busy: false, error: getErrorMessage(err, 'Please enter a valid email address.'), joined: null });
      return false;
    }
  };

  return { ...state, join };
};

export default useJoinList;
