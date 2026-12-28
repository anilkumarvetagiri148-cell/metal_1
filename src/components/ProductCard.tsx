import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Heart, ArrowUpRight, Layers } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../config/site';
import { CategoryBadge } from './StatusBadge';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addItem } = useCart();
  const { wishlist, toggleWishlist } = useAuth();
  const toast = useToast();

  const isSaved = wishlist.includes(product.id);

  const isAvailable =
    product.active !== false &&
    product.availabilityStatus !== 'discontinued' &&
    product.inStock &&
    product.stock > 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAvailable) {
      toast.warning('Out of stock', 'Use Request a Quote on the product page for restock ETA.');
      return;
    }
    addItem(product, product.minOrderQty || 1, product.availableSizes[0]);
    toast.success('Added to cart', `${product.name} (${product.minOrderQty || 1} ${product.unit})`);
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await toggleWishlist(product.id);
      toast.info(isSaved ? 'Removed from wishlist' : 'Saved to wishlist', product.name);
    } catch {
      toast.error('Could not update wishlist');
    }
  };

  return (
    <article className="card-surface group flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-card-hover">
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-navy-900">
        <img
          src={product.images[0] || `/images/cat-${product.category}.jpg`}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <CategoryBadge category={product.category} />
          {product.featured && (
            <span className="rounded-full bg-alloy-orange px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Featured
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
            isSaved
              ? 'bg-alloy-orange text-white'
              : 'bg-navy-950/60 text-white hover:bg-navy-950'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-white">
          <span className="inline-flex items-center gap-1 rounded bg-navy-950/75 px-2 py-0.5 backdrop-blur-sm">
            <Layers className="h-3 w-3 text-alloy-orange" />
            {product.grade}
          </span>
          <span
            className={`rounded px-2 py-0.5 font-semibold ${
              isAvailable
                ? 'bg-emerald-500/90 text-white'
                : 'bg-red-500/90 text-white'
            }`}
          >
            {isAvailable ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-steel-500">
          {product.subType}
        </p>
        <Link to={`/products/${product.slug}`} className="mt-1">
          <h3 className="font-display text-base font-bold text-navy-900 transition group-hover:text-alloy-orange">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-steel-600">
          {product.description}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-steel-50 p-2.5 text-[11px]">
          <div>
            <span className="block text-steel-400">Thickness</span>
            <span className="font-semibold text-navy-900">{product.thickness}</span>
          </div>
          <div>
            <span className="block text-steel-400">Stock</span>
            <span className="font-semibold text-navy-900">
              {product.stock.toLocaleString('en-IN')} {product.unit}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <span className="block text-[11px] font-medium text-steel-500">Price per {product.unit}</span>
            <span className="font-display text-lg font-bold text-navy-900">
              {formatCurrency(product.pricePerUnit)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!isAvailable}
              className="btn-primary px-3 py-2 text-xs"
              title="Add to Cart"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Add
            </button>
            <Link
              to={`/products/${product.slug}`}
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-steel-200 text-navy-900 transition hover:border-navy-900 hover:bg-steel-50"
              title="View Details"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};
