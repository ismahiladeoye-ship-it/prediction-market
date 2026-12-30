import { suggestEmail } from './emailHint';

describe('suggestEmail', () => {
  it.each([
    ['ada@gmial.com', 'ada@gmail.com'],
    ['ada@gmail.co', 'ada@gmail.com'],
    ['ada@gmail.con', 'ada@gmail.com'],
    ['Ada.L@GMAL.com', 'ada.l@gmail.com'],
    ['ada@gmail.co.uk', 'ada@gmail.com'],
    ['ada@hotmial.co.uk', 'ada@hotmail.co.uk'],
    ['ada@outlok.com', 'ada@outlook.com'],
    ['ada@iclould.com', 'ada@icloud.com'],
    [' ada@yaho.co.uk ', 'ada@yahoo.co.uk'],
  ])('%s → %s', (typed, meant) => expect(suggestEmail(typed)).toBe(meant));

  it.each(['ada@gmail.com', 'ada@mail.com', 'ada@ymail.com', 'ada@me.com', 'ada@example.com', 'ada@mybusiness.co.uk', 'ada@', 'ada', ''])(
    'leaves %s alone',
    (typed) => expect(suggestEmail(typed)).toBeNull()
  );
});
