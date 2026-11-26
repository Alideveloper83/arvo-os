export type RegistryListener = () => void;
export type RegistryUnsubscribe = () => void;

/** Combine lifecycle subscriptions without losing either bootstrap signal. */
export function combineRegistrySubscriptions(
  subscribeData: (listener: RegistryListener) => RegistryUnsubscribe,
  subscribeStatus: (listener: RegistryListener) => RegistryUnsubscribe,
  listener: RegistryListener,
): RegistryUnsubscribe {
  const unsubscribeData = subscribeData(listener);
  const unsubscribeStatus = subscribeStatus(listener);
  return () => {
    unsubscribeData();
    unsubscribeStatus();
  };
}
