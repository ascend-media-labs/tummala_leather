import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import Button from '../common/Button.jsx';
import ProductCard from '../common/ProductCard.jsx';
import { ProductCardSkeleton } from '../common/Skeleton.jsx';
import { EmptyState } from '../FeedbackStates.jsx';
import ScrollReveal from '../common/ScrollReveal.jsx';
import { selectIsAuthenticated } from '../../features/auth/authSlice.js';
import {
  useGetWishlistQuery,
  useToggleWishlistMutation,
} from '../../features/customer/catalogApi.js';

export default function ProductGridSection({
  eyebrow,
  title,
  viewAllTo = '/shop',
  products = [],
  isLoading = false,
  emptyTitle = 'Collection Coming Soon',
  emptyDescription = 'Published leather pieces will appear here once added in the admin catalog.',
}) {
  const copy = useStoreCopy('ProductGrid');
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const { data: wishlistData } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const [toggleWishlist] = useToggleWishlistMutation();

  const wishlistedIds = useMemo(
    () => new Set((wishlistData?.data?.items || []).map((i) => i.product?._id || i.product)),
    [wishlistData]
  );

  const handleWishlistToggle = async (product) => {
    if (!isAuthenticated) {
      toast('Please sign in to save items to your wishlist');
      navigate('/login');
      return;
    }
    try {
      const res = await toggleWishlist({ productId: product._id }).unwrap();
      toast.success(res.message);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update wishlist');
    }
  };

  const prefersReduced = useReducedMotion();

  return (
    <section className="pt-6">
      <ScrollReveal direction="left" className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-beige-200 pb-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-3xl font-semibold text-espresso-900">{title}</h2>
        </div>
        <Link to={viewAllTo}>
          <Button variant="editorial" size="sm">
            {copy.viewAll}
          </Button>
        </Link>
      </ScrollReveal>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Link to="/shop">
              <Button variant="secondary" size="sm">
                {copy.exploreCatalog}
              </Button>
            </Link>
          }
        />
      ) : (
        <motion.div
          initial={prefersReduced ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: false, amount: 0.1 }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } },
          }}
          className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"
        >
          {products.slice(0, 4).map((product) => (
            <motion.div
              key={product._id || product.slug}
              variants={
                prefersReduced
                  ? {}
                  : {
                      hidden: { opacity: 0, y: 16 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
                    }
              }
            >
              <ProductCard
                product={product}
                isWishlisted={wishlistedIds.has(product._id)}
                onWishlistToggle={handleWishlistToggle}
              />
            </motion.div>
          ))}
        </motion.div>
      )}
    </section>
  );
}
