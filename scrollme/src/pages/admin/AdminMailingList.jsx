import { useEffect, useState } from 'react';
import {
  Box,
  Button,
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
import { getOfferAPI, listSubscribersAPI, saveOfferAPI } from '../../services/admin/adminService';
import { getErrorMessage } from '../../api/client';
import { useShopDetails } from '../../context/ShopDetails';
import { formatPrice } from '../../utils/format';
import { downloadCsv } from '../../utils/csv';
import { SHOW_AFTER } from '../../components/WelcomeOffer';

const PAGE = 500;
// What the offer takes off a dear order, to show what the limit is for.
const EXAMPLE = 400;

const toForm = ({ on, percent, maxOff, days }) => ({
  on,
  percent: String(percent),
  maxOff: maxOff ? String(maxOff) : '',
  days: String(days),
});

const Section = ({ title, children }) => (
  <Box bg='white' borderRadius='lg' boxShadow='0 2px 10px rgba(0,0,0,0.08)' p={5} mb={4}>
    <Heading as='h3' size='sm' mb={3}>
      {title}
    </Heading>
    {children}
  </Box>
);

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
        setForm(toForm(report.offer));
        setUsed(report.used);
        setTotal(people.total);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <Text color='red.500'>{error}</Text>;
  if (!form) return <Spinner color='gray.900' />;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const percentOff = (EXAMPLE * Number(form.percent)) / 100;
  const off = form.maxOff ? Math.min(percentOff, Number(form.maxOff)) : percentOff;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const report = await saveOfferAPI({
        on: form.on,
        percent: Number(form.percent),
        maxOff: form.maxOff ? Number(form.maxOff) : null,
        days: Number(form.days),
      });
      setForm(toForm(report.offer));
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
          Everyone who joins gets their own code. It works once, on a first order. The offer covers the whole screen after {SHOW_AFTER}{' '}
          seconds, once on each phone or computer, and stays at the foot of every page. People who are signed in don&apos;t get the full
          screen, so use a private tab to see it yourself.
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
          <Text fontSize='sm' mt={4}>
            A {formatPrice(EXAMPLE)} order would have <strong>{formatPrice(off)}</strong> taken off.
          </Text>
          <Text fontSize='sm' color='gray.600' mt={1} mb={4}>
            Codes used so far: {used.orders} {used.orders === 1 ? 'order' : 'orders'}, {formatPrice(used.off)} taken off. Codes already
            given out keep their terms if you change the offer.
          </Text>
          <Button type='submit' colorScheme='brand' isLoading={saving}>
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
