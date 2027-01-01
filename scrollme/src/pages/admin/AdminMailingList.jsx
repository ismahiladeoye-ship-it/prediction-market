import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  Input,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  useToast,
} from '@chakra-ui/react';
import { getOfferAPI, listAdminProductsAPI, listSubscribersAPI, saveOfferAPI } from '../../services/admin/adminService';
import { getErrorMessage } from '../../api/client';
import { useShopDetails } from '../../context/ShopDetails';
import { formatPrice } from '../../utils/format';
import { downloadCsv } from '../../utils/csv';
import { SHOW_AFTER } from '../../components/WelcomeOffer';

const PAGE = 500;

const toForm = ({ offer: { on, percent, maxOff, days }, products }) => ({
  on,
  percent: String(percent),
  maxOff: maxOff ? String(maxOff) : '',
  days: String(days),
  products,
});

// One item's price with a code, worked out as the checkout does.
const priceWithCode = (price, { percent, maxOff }) => {
  const off = Math.round((Math.round(price * 100) * Number(percent)) / 100) / 100;
  return price - (maxOff ? Math.min(off, Number(maxOff)) : off);
};

const Section = ({ title, children }) => (
  <Box bg='white' borderRadius='lg' boxShadow='0 2px 10px rgba(0,0,0,0.08)' p={5} mb={4}>
    <Heading as='h3' size='sm' mb={3}>
      {title}
    </Heading>
    {children}
  </Box>
);

const ItemRow = ({ children }) => (
  <Flex justify='space-between' align='center' gap={3} py={2} borderBottomWidth='1px'>
    {children}
  </Flex>
);

// The items the offer is on, and a search to add more.
const OfferItems = ({ form, onChange }) => {
  const { products } = form;
  const [search, setSearch] = useState('');
  const [found, setFound] = useState(null); // products, or null while there is nothing to show
  const [error, setError] = useState(null);

  useEffect(() => {
    setFound(null);
    setError(null);
    const q = search.trim();
    if (q.length < 2) return undefined;
    let latest = true;
    const timer = setTimeout(async () => {
      try {
        const data = await listAdminProductsAPI({ q, limit: 10, active: 'true' });
        if (latest) setFound(data.products.filter((p) => p.stock > 0 && !p.priceOnRequest));
      } catch (err) {
        if (latest) setError(getErrorMessage(err));
      }
    }, 300);
    return () => {
      latest = false;
      clearTimeout(timer);
    };
  }, [search]);

  const more = found?.filter((p) => !products.some((chosen) => chosen._id === p._id));

  return (
    <Box mt={5}>
      <Heading as='h4' size='xs' mb={1}>
        Items in the offer ({products.length})
      </Heading>
      {!products.length && <Text fontSize='sm'>Add at least one item to save the offer.</Text>}
      {products.map((p) => (
        <ItemRow key={p._id}>
          <Box fontSize='sm'>
            <Text>{p.name}</Text>
            <Text color='gray.600'>
              {p.inStock
                ? `${formatPrice(p.price)}, or ${formatPrice(priceWithCode(p.price, form))} with a code`
                : "Can't be bought online at the moment, so shoppers don't see it here"}
            </Text>
          </Box>
          <Button
            size='sm'
            variant='outline'
            flexShrink={0}
            aria-label={`Remove ${p.name}`}
            onClick={() => onChange(products.filter((other) => other._id !== p._id))}
          >
            Remove
          </Button>
        </ItemRow>
      ))}
      <FormControl mt={4}>
        <FormLabel>Add an item</FormLabel>
        <Input
          type='search'
          placeholder='Search by name or brand'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} // or it would save the offer
        />
      </FormControl>
      {error && (
        <Text fontSize='sm' color='red.500' mt={2}>
          {error}
        </Text>
      )}
      {more?.length === 0 && (
        <Text fontSize='sm' color='gray.600' mt={2}>
          Nothing else found that can be bought online.
        </Text>
      )}
      {more?.map((p) => (
        <ItemRow key={p._id}>
          <Text fontSize='sm'>
            {p.name} · {formatPrice(p.price)}
          </Text>
          <Button
            size='sm'
            flexShrink={0}
            aria-label={`Add ${p.name}`}
            onClick={() => onChange([...products, { _id: p._id, name: p.name, price: p.price, inStock: true }])}
          >
            Add
          </Button>
        </ItemRow>
      ))}
    </Box>
  );
};

// Admin → Mailing list: money off for joining, and the people who have.
const AdminMailingList = () => {
  const toast = useToast();
  const shop = useShopDetails();
  const [form, setForm] = useState(null);
  const [used, setUsed] = useState(null);
  const [total, setTotal] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    Promise.all([getOfferAPI(), listSubscribersAPI({ limit: 1 })])
      .then(([report, people]) => {
        setForm(toForm(report));
        setUsed(report.used);
        setTotal(people.total);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <Text color='red.500'>{error}</Text>;
  if (!form) return <Spinner color='gray.900' />;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const report = await saveOfferAPI({
        on: form.on,
        percent: Number(form.percent),
        maxOff: form.maxOff ? Number(form.maxOff) : null,
        days: Number(form.days),
        productIds: form.products.map((p) => p._id),
      });
      setForm(toForm(report));
      setUsed(report.used);
      await shop.reload({ latest: true });
      toast({ title: 'Offer saved', description: 'Shoppers see the change within 10 minutes.', status: 'success', duration: 5000 });
    } catch (err) {
      toast({ title: 'Could not save', description: getErrorMessage(err), status: 'error', duration: 8000, isClosable: true });
    } finally {
      setSaving(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    try {
      const people = [];
      let page = 1;
      let pages = 1;
      do {
        const data = await listSubscribersAPI({ page, limit: PAGE });
        people.push(...data.subscribers);
        pages = data.totalPages;
        page += 1;
      } while (page <= pages);
      downloadCsv(`mailing-list-${new Date().toISOString().slice(0, 10)}.csv`, [
        ['Email', 'Joined'],
        ...people.map((p) => [p.email, new Date(p.createdAt).toLocaleDateString('en-GB')]),
      ]);
    } catch (err) {
      toast({ title: 'Could not download the list', description: getErrorMessage(err), status: 'error', duration: 8000, isClosable: true });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box maxW='860px'>
      <Heading as='h2' size='md' mb={4}>
        Mailing list
      </Heading>

      <Section title='Money off for joining'>
        <Text fontSize='sm' color='gray.600' mb={4}>
          Everyone who joins gets their own code. It works once for each person, on the items below. The offer covers the whole screen after{' '}
          {SHOW_AFTER} seconds, once on each phone or computer, and stays at the foot of every page. People who are signed in don&apos;t get
          the full screen, so use a private tab to see it yourself.
        </Text>
        <form onSubmit={save}>
          <FormControl display='flex' alignItems='center' mb={4}>
            <Switch colorScheme='green' isChecked={form.on} onChange={(e) => setForm((f) => ({ ...f, on: e.target.checked }))} mr={3} />
            <FormLabel mb={0}>{form.on ? 'The offer is on' : 'The offer is off'}</FormLabel>
          </FormControl>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
            <FormControl isRequired>
              <FormLabel>Percent off</FormLabel>
              <Input type='number' inputMode='numeric' min={1} max={50} value={form.percent} onChange={set('percent')} />
            </FormControl>
            <FormControl>
              <FormLabel>Most it takes off (£)</FormLabel>
              <Input type='number' inputMode='decimal' min={1} max={1000} step='0.01' value={form.maxOff} onChange={set('maxOff')} />
              <FormHelperText>Leave blank for no limit.</FormHelperText>
            </FormControl>
            <FormControl isRequired>
              <FormLabel>Days a code lasts</FormLabel>
              <Input type='number' inputMode='numeric' min={1} max={365} value={form.days} onChange={set('days')} />
            </FormControl>
          </SimpleGrid>
          <OfferItems form={form} onChange={(products) => setForm((f) => ({ ...f, products }))} />
          <Text fontSize='sm' color='gray.600' mt={5} mb={4}>
            Codes used so far: {used.orders} {used.orders === 1 ? 'order' : 'orders'}, {formatPrice(used.off)} taken off. Codes already
            given out keep their terms if you change the offer.
          </Text>
          <Button type='submit' colorScheme='brand' isLoading={saving} isDisabled={!form.products.length}>
            Save offer
          </Button>
        </form>
      </Section>

      <Section title='People on your list'>
        <Text fontSize='2xl' fontWeight={600}>
          {total.toLocaleString('en-GB')}
        </Text>
        <Text fontSize='sm' color='gray.600' mt={1} mb={4}>
          Download a new copy each time you send an email. Anyone who has unsubscribed is left off it.
        </Text>
        <Button variant='outline' onClick={download} isLoading={downloading} isDisabled={!total}>
          Download the list
        </Button>
      </Section>
    </Box>
  );
};

export default AdminMailingList;
