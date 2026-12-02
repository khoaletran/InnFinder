import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';

export function LandlordQueryError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return <ReconnectErrorState error={error} onRetry={onRetry} />;
}
