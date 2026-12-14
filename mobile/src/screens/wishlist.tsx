import { router } from '../navigation/router';
import { useEffect } from 'react';
import { ProductGrid } from '../components/ProductGrid';
import { Empty } from '../components/ui';
import { useStore } from '../store/StoreProvider';
import { WhatsAppFab } from '../components/WhatsAppFab';

/** wishlistData/{user_id} */
export default function Wishlist() {
  const { userId, wishlist, refreshWishlist } = useStore();
  useEffect(() => {
    refreshWishlist().catch(() => undefined);
  }, [refreshWishlist]);
  if (!userId) return <Empty icon="heart-outline" title="Login to see your wishlist" action="Login" onAction={() => router.push('/login')} />;
  return (
    <>
      <ProductGrid
        products={wishlist}
        empty={<Empty icon="heart-outline" title="Your wishlist is empty" text="Tap the heart on any product to save it here." action="Browse products" onAction={() => router.navigate('/categories')} />}
      />
      <WhatsAppFab />
    </>
  );
}
