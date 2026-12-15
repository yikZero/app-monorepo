import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Button,
  IconButton,
  Page,
  SizableText,
  Spinner,
  XStack,
  YStack,
} from '@onekeyhq/components';
import { MessagePart } from '@onekeyhq/kit/src/views/Intercom/components/MessagePart';
import { SupportAvatars } from '@onekeyhq/kit/src/views/Intercom/components/SupportAvatar';
import { SupportPrimeNote } from '@onekeyhq/kit/src/views/Intercom/components/SupportPrimeNote';
import type { IIntercomPart } from '@onekeyhq/shared/src/modules3rdParty/intercom/messengerTypes';
import { formatRelativeDate } from '@onekeyhq/shared/src/utils/dateUtils';

import { reportPrimeDemoMarker } from '../../core/reportMarker';

import { PrioritySupportDemoContext } from './context';
import { demoTimestamp } from './session';

// Matches SupportComposer's one-line height and corner.
const COMPOSER_BUTTON = 32;
const COMPOSER_RADIUS = 22;
// SupportPrimeNote's chip: a 20 pt line plus its 4 pt padding and hairline.
const CHIP_HEIGHT = 29;

type IStage = 'new' | 'sending' | 'sent' | 'replied';

// A staged conversation for the video, built from the product's own pieces
// (header title, Prime chip, suggestions, MessagePart bubbles, composer look).
// It follows the product's states (Prime chip on the new conversation, the
// header avatar and the date once it exists) but never re-lays out: the
// date takes the chip's slot and every message is added below it, so nothing
// on screen jumps or scrolls while the camera holds still.
export function DemoConversation() {
  const scene = useContext(PrioritySupportDemoContext);
  const [stage, setStage] = useState<IStage>('new');
  const [question, setQuestion] = useState('');
  const replyReportedRef = useRef(false);

  const fixture = scene?.fixture;
  const sceneKey = scene?.sceneKey;

  useEffect(() => {
    if (!fixture || stage === 'new' || stage === 'replied') {
      return;
    }
    const timer = setTimeout(
      () => {
        if (stage === 'sending') {
          reportPrimeDemoMarker({
            name: 'supportMessageSent',
            tMs: 0,
            sceneKey,
          });
          setStage('sent');
        } else {
          setStage('replied');
        }
      },
      stage === 'sending' ? fixture.sendDelayMs : fixture.replyDelayMs,
    );
    return () => clearTimeout(timer);
  }, [fixture, sceneKey, stage]);

  const userPart = useMemo<IIntercomPart | undefined>(
    () =>
      fixture
        ? {
            id: 'demo-question',
            createdAt: demoTimestamp(fixture.clock),
            isAdmin: false,
            author: fixture.email,
            blocks: [{ type: 'paragraph', text: question }],
            replies: [],
            hasUnsupportedContent: false,
          }
        : undefined,
    [fixture, question],
  );
  const replyPart = useMemo<IIntercomPart | undefined>(
    () =>
      fixture
        ? {
            id: 'demo-reply',
            createdAt: demoTimestamp(fixture.clock, 20),
            isAdmin: true,
            author: fixture.reply.author,
            avatar: fixture.reply.avatar,
            blocks: fixture.reply.paragraphs.map((text) => ({
              type: 'paragraph',
              text,
            })),
            replies: [],
            hasUnsupportedContent: false,
          }
        : undefined,
    [fixture],
  );

  // As in the product, the conversation exists once the message is accepted:
  // from then on the header carries the team's avatar and the Prime chip,
  // which only greets a new conversation, gives way to the day's date.
  const isCreated = stage === 'sent' || stage === 'replied';

  const renderHeaderTitle = useCallback(
    () => (
      <XStack gap="$1.5" alignItems="center" maxWidth={240}>
        {isCreated && fixture?.conversation.header.avatars.length ? (
          <SupportAvatars
            avatars={fixture.conversation.header.avatars}
            size={20}
          />
        ) : null}
        <SizableText size="$headingMd" numberOfLines={1}>
          {fixture?.conversation.header.title}
        </SizableText>
      </XStack>
    ),
    [fixture, isCreated],
  );

  const onReplyLayout = useCallback(() => {
    if (replyReportedRef.current) {
      return;
    }
    replyReportedRef.current = true;
    reportPrimeDemoMarker({ name: 'supportReplyDelivered', tMs: 0, sceneKey });
  }, [sceneKey]);

  if (!fixture || !userPart || !replyPart) {
    return null;
  }
  const { open } = fixture;
  return (
    <Page>
      <Page.Header headerTitle={renderHeaderTitle} />
      <Page.Body>
        <YStack flex={1} bg="$bgApp" px="$4" pt="$4">
          {/* Home already asked "How can we help?"; the greeting here is
              only the Prime chip, which keeps room for the reply. */}
          {/* One slot for the chip and the date that replaces it, so the
              messages below keep their place. */}
          <YStack
            testID="support-chat-intro"
            alignItems="center"
            justifyContent="center"
            minHeight={CHIP_HEIGHT}
            mb="$5"
          >
            {isCreated ? (
              <SizableText size="$bodySm" color="$textSubdued">
                {formatRelativeDate(new Date(userPart.createdAt * 1000))}
              </SizableText>
            ) : (
              <SupportPrimeNote
                testID="support-chat-prime-note"
                variant="chip"
              />
            )}
          </YStack>
          {stage === 'new' ? (
            <XStack flexWrap="wrap" gap="$2">
              {open.suggestions.map((suggestion) => (
                <Button
                  key={suggestion.id}
                  testID={`support-suggestion-${suggestion.id}`}
                  onPress={() => {
                    setQuestion(suggestion.text);
                    setStage('sending');
                  }}
                >
                  {suggestion.text}
                </Button>
              ))}
            </XStack>
          ) : null}
          {stage === 'sending' ? (
            // The product's pending bubble: the spinner sits where the time
            // goes once the message is accepted.
            <YStack
              alignSelf="flex-end"
              maxWidth="85%"
              gap="$1.5"
              mb="$4"
              testID="support-pending-message"
            >
              <YStack
                bg="$bgInverse"
                px="$3.5"
                py="$2.5"
                borderRadius={18}
                borderCurve="continuous"
              >
                <SizableText size="$bodyLg" color="$textInverse">
                  {question}
                </SizableText>
              </YStack>
              <XStack alignSelf="flex-end" h={16} pr="$1" alignItems="center">
                <Spinner size="small" />
              </XStack>
            </YStack>
          ) : null}
          {stage === 'sent' || stage === 'replied' ? (
            <MessagePart part={userPart} />
          ) : null}
          {stage === 'replied' ? (
            <YStack testID="support-demo-reply" onLayout={onReplyLayout}>
              <MessagePart part={replyPart} />
            </YStack>
          ) : null}
        </YStack>
      </Page.Body>
      <Page.Footer>
        {/* SupportComposer at rest; the video never types into it. */}
        <YStack px="$4" pb="$3" pt="$2" bg="$bgApp">
          <XStack
            testID="support-composer"
            bg="$bgSubdued"
            borderWidth={1}
            borderColor="$borderSubdued"
            borderRadius={COMPOSER_RADIUS}
            borderCurve="continuous"
            alignItems="center"
            p="$1.5"
            gap="$1"
          >
            <IconButton
              testID="support-add-image"
              icon="PlusLargeOutline"
              variant="secondary"
              m={0}
              width={COMPOSER_BUTTON}
              height={COMPOSER_BUTTON}
              p={0}
              iconSize="$4.5"
            />
            <SizableText
              flex={1}
              px="$1"
              size="$bodyLg"
              color="$textPlaceholder"
            >
              {fixture.conversation.placeholder || open.composerPlaceholder}
            </SizableText>
            <IconButton
              testID="support-send"
              icon="ArrowTopOutline"
              variant="primary"
              width={COMPOSER_BUTTON}
              height={COMPOSER_BUTTON}
              p={0}
              iconSize="$5"
              disabled
            />
          </XStack>
        </YStack>
      </Page.Footer>
    </Page>
  );
}
