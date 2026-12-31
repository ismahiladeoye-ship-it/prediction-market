import { useState } from 'react';
import styled from 'styled-components';
import { HiChevronDown } from 'react-icons/hi2';
import SectionHeading from './home/SectionHeading';
import { useShopDetails } from '../context/ShopDetails';
import { formatPrice, shortPrice } from '../utils/format';

// e.g. "delivery is free on orders of £50.00 or more, and £2.99 below that",
// from the API's delivery settings.
const deliveryCost = (d) => {
  if (!d) return 'delivery is free on orders of £50 or more, and £2.99 below that';
  if (d.standard <= 0) return 'delivery is free';
  return d.freeOver
    ? `delivery is free on orders of ${formatPrice(d.freeOver)} or more, and ${formatPrice(d.standard)} below that`
    : `standard delivery costs ${formatPrice(d.standard)}`;
};

// Klarna is taken only while every item is at or under the API's limit.
const klarna = (limit) => (limit ? `Klarna when every item in your bag is ${shortPrice(limit)} or less` : 'Klarna');

// Delivery time and return postage come from Admin → Shop details.
const faqData = (shop) => [
  {
    question: `What is ${shop.name}?`,
    answer: `${shop.name} is an online store where we source fashion, footwear and accessories for you, so you can shop a wide range of products from the comfort of your home.`,
  },
  {
    question: 'Where do you deliver, and how much does it cost?',
    answer: `We deliver across the UK, and ${deliveryCost(shop.delivery)}. Your bag always shows the delivery charge before you pay. We do not ship outside the UK at the moment. Standard delivery takes ${shop.deliveryEstimate}. Full details are on our Delivery page.`,
  },
  {
    question: 'How do I track my order?',
    answer:
      "Your order goes through four steps: waiting to be sourced, sourced, out for delivery and delivered. We email you when it's out for delivery, with a tracking number when there is one. The link in your order email shows which step it's on at any time. If you have an account, sign in and open 'Account' to see every order you've placed.",
  },
  {
    question: 'Do I need an account to buy?',
    answer:
      'No. Add what you want to your bag, enter your email address and delivery address, and pay. An account just keeps all your orders in one place.',
  },
  {
    question: 'What payment methods are accepted?',
    answer: `We accept credit and debit cards (Visa, Mastercard, American Express and more) and Apple Pay, and ${klarna(
      shop.klarnaMaxItemPrice
    )}. Payments are processed securely by our payment provider; we never store your card details.`,
  },
  {
    question: "What if I'm not happy with my order?",
    answer: `You have 30 days from delivery to return an item, as long as it is unused and in its original condition. ${
      shop.returnPostage === 'free' ? 'Returns are free. ' : ''
    }Contact us with your order number to arrange a return; our Returns page has the details.`,
  },
];

const List = styled.div`
  max-width: 760px;
  margin: 0 auto;
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Item = styled.div`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
`;

const Question = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 22px 24px;
  background: none;
  border: none;
  text-align: left;
  font-size: 17px;
  font-weight: 500;
  cursor: pointer;
  color: var(--ink);
  svg {
    flex-shrink: 0;
    transition: transform 0.2s ease;
    transform: rotate(${({ $open }) => ($open ? '180deg' : '0deg')});
  }
`;

const Answer = styled.p`
  padding: 0 24px 22px;
  font-size: 15px;
  line-height: 1.6;
  color: var(--muted);
`;

const FAQ = () => {
  const shop = useShopDetails();
  const [open, setOpen] = useState(null);

  return (
    <section id='faq' aria-labelledby='faq-title'>
      <SectionHeading id='faq-title'>FAQ</SectionHeading>
      <List>
        {faqData(shop).map((item, index) => (
          <Item key={item.question}>
            <Question
              type='button'
              $open={open === index}
              aria-expanded={open === index}
              aria-controls={`faq-${index}`}
              onClick={() => setOpen(open === index ? null : index)}
            >
              {item.question}
              <HiChevronDown size={22} aria-hidden='true' />
            </Question>
            {open === index && <Answer id={`faq-${index}`}>{item.answer}</Answer>}
          </Item>
        ))}
      </List>
    </section>
  );
};

export default FAQ;
