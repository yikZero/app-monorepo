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
import { BROWSER_HEADER_HEIGHT } from '@onekeyhq/kit/src/views/Discovery/config/Animation.constants';

import { PRIME_DEMO_ASSET_URIS } from '../../core/assetUris';

// A static copy of the iPhone in-app browser header on x
// (MobileBrowserHeader). The bottom bar sits below the part of the screen the
// video shows, so the demo leaves it out. The real ones read
// tabs, connected accounts and network presets from the background runtime,
// which the demo does not run. Same capsules, sizes and icons; no behavior.

const HEADER_EDGE_INSET = 16;
const ACCOUNT_CHIP_HEIGHT = 36;
const ACCOUNT_CHIP_RADIUS = 10;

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
