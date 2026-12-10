import type { ReactElement } from 'react';

import { OneKeyLocalError } from '@onekeyhq/shared/src/errors';

import type { createNativeStackNavigator } from '@react-navigation/native-stack';

export type IPrimeDemoSceneParams<TFixture = unknown> = {
  // Unique per Start; remount scene components with it so one-shot
  // animations and markers reset between takes.
  sceneKey: string;
  fixture: TFixture;
};

export type IPrimeDemoStackParamList = Record<
  string,
  IPrimeDemoSceneParams | undefined
>;

export type IPrimeDemoStack = ReturnType<
  typeof createNativeStackNavigator<IPrimeDemoStackParamList>
>;

// One recordable page flow. `id` must equal the fixture's "scene" field and
// the feature.json "scene" field on the host side.
export type IPrimeDemoScene<TFixture = unknown> = {
  id: string;
  // Validate the served fixture.json; throw PrimeDemoFixtureLoadError on bad input.
  parseFixture: (record: Record<string, unknown>) => TFixture;
  // Route opened after Start. Must be one of the routes in renderScreens.
  initialRoute: string;
  // <Stack.Group> with this scene's <Stack.Screen>s. Prefix route names with
  // something scene-specific: all scenes share one navigator.
  renderScreens: (Stack: IPrimeDemoStack) => ReactElement;
};

export function getSceneParams<TFixture>(
  params: IPrimeDemoSceneParams | undefined,
): IPrimeDemoSceneParams<TFixture> {
  if (!params) {
    throw new OneKeyLocalError('Prime demo scene route opened without params');
  }
  return params as IPrimeDemoSceneParams<TFixture>;
}
