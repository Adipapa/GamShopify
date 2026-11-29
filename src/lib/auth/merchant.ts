import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function getAuthenticatedMerchant() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || !user.email) return null;
  const record = await prisma.user.findUnique({
    where: { authId: user.id },
    include: { memberships: { include: { merchant: { include: { stores: true, subscription: true } } } } }
  });
  return record ? { authUser: user, user: record, memberships: record.memberships } : null;
}

export async function getMerchantStore(storeId: string) {
  const session = await getAuthenticatedMerchant();
  if (!session) return null;
  const membership = session.memberships.find(m => m.merchant.stores.some(s => s.id === storeId));
  if (!membership) return null;
  const store = membership.merchant.stores.find(s => s.id === storeId);
  return store ? { store, merchant: membership.merchant, user: session.user, role: membership.role } : null;
}