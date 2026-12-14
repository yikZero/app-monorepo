import { Settings } from 'react-native';

import { SignGuardBorderBeam as ProductBorderBeam } from '@onekeyhq/kit/src/views/SignatureConfirm/components/SignatureConfirmPage/SignGuardBorderBeam';

// `-primeDemoStills YES` (the composition's capture-stills.sh): the checking
// button is shot without its light, which the composition draws frame by
// frame itself. Recording takes leave the flag off and get the product's own
// beam.
function readIsStills() {
  // Settings is iOS-only; unit tests run without it.
  const value: unknown = (Settings as typeof Settings | undefined)?.get?.(
    'primeDemoStills',
  );
  return value === 'YES' || value === true || value === 1 || value === '1';
}

const isStills = readIsStills();

export function SignGuardBorderBeam(
  props: Parameters<typeof ProductBorderBeam>[0],
) {
  return isStills ? null : <ProductBorderBeam {...props} />;
}
