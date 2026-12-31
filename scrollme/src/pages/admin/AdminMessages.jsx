import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  useToast,
} from '@chakra-ui/react';
import { listMessagesAPI, replyToMessageAPI, updateMessageAPI } from '../../services/admin/adminService';
import { getErrorMessage } from '../../api/client';
import { formatDate } from '../../utils/format';
import { useShopDetails } from '../../context/ShopDetails';

const FILTERS = [
  { value: 'new', label: 'New' },
  { value: 'replied', label: 'Replied' },
  { value: 'closed', label: 'Closed' },
  { value: 'all', label: 'All' },
];
const STATUS_COLORS = { new: 'orange', replied: 'green', closed: 'gray' };

const Detail = ({ label, value }) =>
  value ? (
    <Box>
      <Text fontSize='xs' color='gray.500' textTransform='uppercase' letterSpacing='0.05em'>
        {label}
      </Text>
      <Text>{value}</Text>
    </Box>
  ) : null;

// The answer is emailed from the shop, never from the admin's own inbox. If it
// doesn't send, what they typed stays in the box.
const AnswerForm = ({ msg, shopName, autoFocus, onSend, onCancel }) => {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await onSend(msg, text);
    } catch (err) {
      setError(getErrorMessage(err));
      setSending(false);
    }
  };

  return (
    <Box as='form' onSubmit={submit} aria-label={`Answer ${msg.name}`}>
      <FormControl isRequired isDisabled={sending} mb={3}>
        <FormLabel requiredIndicator={null}>Your answer</FormLabel>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} rows={5} autoFocus={autoFocus} />
        <FormHelperText>
          Goes to {msg.email} from {shopName}, with &ldquo;Hi {msg.name.trim().split(/\s+/)[0]}&rdquo; at the top. They won&apos;t see your
          own email address.
        </FormHelperText>
      </FormControl>
      {error && (
        <Text role='alert' color='red.600' mb={3}>
          {error}
        </Text>
      )}
      <Flex gap={2} wrap='wrap'>
        <Button type='submit' size='sm' colorScheme='brand' isLoading={sending} loadingText='Sending…' isDisabled={!text.trim()}>
          Send answer
        </Button>
        <Button size='sm' variant='ghost' onClick={onCancel} isDisabled={sending}>
          Cancel
        </Button>
      </Flex>
    </Box>
  );
};

const MessageCard = ({ msg, shopName, startOpen, onStatus, onSend, busy }) => {
  const sourcing = msg.kind === 'sourcing';
  const priceAsk = msg.kind === 'price';
  const [answering, setAnswering] = useState(startOpen);
  return (
    <Box as='article' aria-label={`Message from ${msg.name}`} bg='white' borderRadius='lg' boxShadow='0 2px 10px rgba(0,0,0,0.08)' p={5}>
      <Flex justify='space-between' gap={3} wrap='wrap' mb={3}>
        <Box>
          <HStack spacing={2} mb={1}>
            <Badge colorScheme={priceAsk ? 'green' : sourcing ? 'purple' : 'blue'}>
              {priceAsk ? 'Price request' : sourcing ? 'Sourcing request' : 'Question'}
            </Badge>
            <Badge colorScheme={STATUS_COLORS[msg.status]}>{msg.status}</Badge>
          </HStack>
          <Text fontWeight={700}>{msg.name}</Text>
          <Text fontSize='sm' color='gray.600'>
            {msg.email}
            {msg.phone && ` · ${msg.phone}`}
          </Text>
        </Box>
        <Text fontSize='sm' color='gray.500'>
          {formatDate(msg.createdAt)}
        </Text>
      </Flex>
      {(msg.item || msg.size || msg.budget || msg.orderNumber) && (
        <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={3} mb={3}>
          <Detail label='Looking for' value={msg.item} />
          <Detail label='Size' value={msg.size} />
          <Detail label='Budget' value={msg.budget} />
          <Detail label='Order' value={msg.orderNumber} />
        </SimpleGrid>
      )}
      <Text whiteSpace='pre-wrap' mb={4}>
        {msg.message}
      </Text>
      {msg.replies.map((reply) => (
        <Box key={reply.sentAt} bg='gray.50' borderLeft='3px solid' borderColor='gray.300' borderRadius='md' p={3} mb={4}>
          <Text fontSize='sm' color='gray.600' mb={1}>
            You answered on {formatDate(reply.sentAt)}
          </Text>
          <Text whiteSpace='pre-wrap'>{reply.text}</Text>
        </Box>
      ))}
      {answering ? (
        <AnswerForm
          msg={msg}
          shopName={shopName}
          autoFocus={!startOpen}
          onSend={async (...answer) => {
            await onSend(...answer);
            setAnswering(false);
          }}
          onCancel={() => setAnswering(false)}
        />
      ) : (
        <Flex gap={2} wrap='wrap'>
          <Button size='sm' colorScheme='brand' onClick={() => setAnswering(true)}>
            {msg.replies.length ? 'Answer again' : 'Answer'}
          </Button>
          {msg.status !== 'replied' && (
            <Button size='sm' variant='outline' onClick={() => onStatus(msg, 'replied')} isDisabled={busy}>
              Mark replied
            </Button>
          )}
          {msg.status !== 'closed' && (
            <Button size='sm' variant='outline' onClick={() => onStatus(msg, 'closed')} isDisabled={busy}>
              Close
            </Button>
          )}
          {msg.status !== 'new' && (
            <Button size='sm' variant='ghost' onClick={() => onStatus(msg, 'new')} isDisabled={busy}>
              Mark as new
            </Button>
          )}
        </Flex>
      )}
    </Box>
  );
};

// Admin → Messages: questions and sourcing requests from the contact page.
// "?message=<id>" is the link in the alert email: that message, ready to answer.
const AdminMessages = () => {
  const toast = useToast();
  const shop = useShopDetails();
  const [params, setParams] = useSearchParams();
  const messageId = params.get('message') || '';
  const status = FILTERS.some((f) => f.value === params.get('status')) ? params.get('status') : 'new';
  const page = Number(params.get('page')) || 1;
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await listMessagesAPI(messageId ? { id: messageId } : { status, page }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [messageId, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (msg, next) => {
    setBusy(true);
    try {
      await updateMessageAPI(msg.id, next);
      await load();
    } catch (err) {
      toast({ title: getErrorMessage(err), status: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const sendAnswer = async (msg, text) => {
    await replyToMessageAPI(msg.id, text);
    toast({ title: `Answer sent to ${msg.name}`, status: 'success', duration: 5000, isClosable: true });
    await load();
  };

  return (
    <Box maxW='900px'>
      <Heading as='h2' size='md' mb={2}>
        Messages
      </Heading>
      <Text color='gray.600' mb={4}>
        Questions and sourcing requests from the contact page. Answer them here: the customer gets your reply from {shop.name}, without
        seeing your own email address.
      </Text>
      <HStack spacing={2} mb={5} flexWrap='wrap' role='tablist' aria-label='Message status'>
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            size='sm'
            role='tab'
            aria-selected={!messageId && status === f.value}
            variant={!messageId && status === f.value ? 'solid' : 'outline'}
            colorScheme='brand'
            onClick={() => setParams(f.value === 'new' ? {} : { status: f.value })}
          >
            {f.label}
            {data && f.value !== 'all' ? ` (${data.counts[f.value]})` : ''}
          </Button>
        ))}
      </HStack>
      {error && <Text color='red.500'>{error}</Text>}
      {!data && !error && <Spinner color='gray.900' />}
      {data && data.messages.length === 0 && (
        <Text color='gray.600'>{!messageId && status === 'new' ? 'No new messages.' : 'No messages here.'}</Text>
      )}
      {data && (
        <Box display='grid' gap={4}>
          {data.messages.map((msg) => (
            <MessageCard
              key={msg.id}
              msg={msg}
              shopName={shop.name}
              startOpen={Boolean(messageId) && msg.status === 'new'}
              onStatus={changeStatus}
              onSend={sendAnswer}
              busy={busy}
            />
          ))}
        </Box>
      )}
      {data && data.totalPages > 1 && (
        <HStack justify='center' mt={4}>
          <Button size='sm' isDisabled={page <= 1} onClick={() => setParams({ status, page: String(page - 1) })}>
            Previous
          </Button>
          <Text>
            Page {page} of {data.totalPages}
          </Text>
          <Button size='sm' isDisabled={page >= data.totalPages} onClick={() => setParams({ status, page: String(page + 1) })}>
            Next
          </Button>
        </HStack>
      )}
    </Box>
  );
};

export default AdminMessages;
