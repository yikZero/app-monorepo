import {
  Icon,
  IconButton,
  SizableText,
  Stack,
  XStack,
  YStack,
} from '@onekeyhq/components';
import { AccountAvatar } from '@onekeyhq/kit/src/components/AccountAvatar';
import { NetworkAvatarBase } from '@onekeyhq/kit/src/components/NetworkAvatar';
import { BrowserChromeCapsule } from '@onekeyhq/kit/src/views/Discovery/components/MobileBrowser/BrowserChromeCapsule';
import {
  BROWSER_CHROME_CAPSULE_HEIGHT,
  BROWSER_HEADER_HEIGHT,
} from '@onekeyhq/kit/src/views/Discovery/config/Animation.constants';

import { PRIME_DEMO_ASSET_URIS } from '../../core/assetUris';

// Static copies of the iPhone in-app browser chrome on x
// (MobileBrowserHeader / MobileBrowserBottomBar.native). In viewport `top`
// the bottom bar sits below the part of the screen the video shows, so the
// demo leaves it out there. The real ones read
// tabs, connected accounts and network presets from the background runtime,
// which the demo does not run. Same capsules, sizes and icons; no behavior.

const HEADER_EDGE_INSET = 16;
const ACCOUNT_CHIP_HEIGHT = 36;
const ACCOUNT_CHIP_RADIUS = 10;
const BAR_SIDE_PADDING = 16;

export function DemoBrowserHeader({
  topInset,
  accountAddress,
  accountName,
  onClose,
  closeTestID,
}: {
  topInset: number;
  accountAddress: string;
  accountName: string;
  onClose: () => void;
  closeTestID: string;
}) {
  return (
    <YStack pt={topInset} bg="$bgApp">
      <XStack
        h={BROWSER_HEADER_HEIGHT}
        pb={6}
        px={HEADER_EDGE_INSET}
        alignItems="center"
        justifyContent="space-between"
      >
        <BrowserChromeCapsule height={ACCOUNT_CHIP_HEIGHT} px="$0">
          <IconButton
            variant="tertiary"
            m={0}
            icon="CrossedLargeOutline"
            iconProps={{ color: '$icon' }}
            testID={closeTestID}
            onPress={onClose}
          />
        </BrowserChromeCapsule>
        <BrowserChromeCapsule
          height={ACCOUNT_CHIP_HEIGHT}
          px="$1"
          borderRadius={ACCOUNT_CHIP_RADIUS}
        >
          <XStack gap="$1.5" pl="$0.5" pr="$1" alignItems="center">
            <Stack>
              <AccountAvatar size="small" address={accountAddress} />
              <Stack
                position="absolute"
                top={12}
                left={12}
                w={16}
                h={16}
                p="$px"
                bg="$bgApp"
                borderRadius="$full"
                alignItems="center"
                justifyContent="center"
              >
                <NetworkAvatarBase
                  size={12}
                  logoURI={PRIME_DEMO_ASSET_URIS.eth}
                />
              </Stack>
            </Stack>
            <SizableText size="$bodyMdMedium" numberOfLines={1}>
              {accountName}
            </SizableText>
            <Icon
              name="ChevronDownSmallOutline"
              color="$iconSubdued"
              size="$4"
              y={2}
            />
          </XStack>
        </BrowserChromeCapsule>
      </XStack>
    </YStack>
  );
}

export function DemoBrowserBottomBar({
  bottomInset,
  host,
}: {
  bottomInset: number;
  host: string;
}) {
  return (
    <XStack
      position="absolute"
      left={0}
      right={0}
      bottom={Math.max(bottomInset, 8)}
      h={BROWSER_CHROME_CAPSULE_HEIGHT}
      px={BAR_SIDE_PADDING}
      gap="$2"
      alignItems="center"
      pointerEvents="none"
    >
      <BrowserChromeCapsule>
        <Stack
          w={20}
          h={20}
          borderWidth={1.5}
          borderColor="$icon"
          borderRadius={5}
          alignItems="center"
          justifyContent="center"
        >
          <SizableText size="$bodySmMedium">1</SizableText>
        </Stack>
      </BrowserChromeCapsule>
      <Stack flex={1}>
        <BrowserChromeCapsule px="$2">
          <IconButton
            variant="tertiary"
            icon="ChevronLeftOutline"
            iconSize="$5"
            disabled
            testID="prime-demo-browser-back"
          />
          <XStack
            flex={1}
            gap="$1.5"
            alignItems="center"
            justifyContent="center"
          >
            <Icon name="InfoCircleOutline" size="$5" color="$iconSubdued" />
            <SizableText size="$bodyMdMedium" numberOfLines={1}>
              {host}
            </SizableText>
          </XStack>
          <IconButton
            variant="tertiary"
            icon="RefreshCwOutline"
            iconSize="$5"
            testID="prime-demo-browser-refresh"
          />
        </BrowserChromeCapsule>
      </Stack>
      <BrowserChromeCapsule>
        <IconButton
          variant="tertiary"
          icon="DotHorOutline"
          testID="prime-demo-browser-options"
        />
      </BrowserChromeCapsule>
    </XStack>
  );
}
