import { createClient } from '@/lib/supabase/client';

/**
 * Subscribe to live inserts, updates, and deletes on public.inquiries
 * for authenticated admin dashboard clients.
 */
export function subscribeToInquiries(onChange) {
  const supabase = createClient();
  const channel = supabase
    .channel('promaco-inquiries-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'inquiries' },
      (payload) => {
        onChange?.(payload);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
