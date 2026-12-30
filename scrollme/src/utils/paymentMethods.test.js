import { unavailableMethods } from './paymentMethods';

describe('unavailableMethods', () => {
  const payment = { klarnaMaxItemPrice: 115 };

  it('allows Klarna while every item is at or under the limit, however many there are', () => {
    expect(unavailableMethods([115, 115, 40], payment)).toEqual({});
    expect(unavailableMethods([], payment)).toEqual({});
  });

  it('rules Klarna out, with the reason, when one item is over it', () => {
    expect(unavailableMethods([30, 115.01], payment)).toEqual({ klarna: 'Only when every item is £115 or less' });
    expect(unavailableMethods([100], { klarnaMaxItemPrice: 99.5 })).toEqual({ klarna: 'Only when every item is £99.50 or less' });
  });

  it('has nothing to say when the API sets no limit', () => {
    expect(unavailableMethods([900], { klarnaMaxItemPrice: null })).toEqual({});
    expect(unavailableMethods([900])).toEqual({});
  });
});
