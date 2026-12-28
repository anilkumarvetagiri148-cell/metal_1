import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Zap,
  FileText,
  Heart,
  ChevronRight,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency } from '../config/site';
import { CategoryBadge } from '../components/StatusBadge';
import { ProductCard } from '../components/ProductCard';
import { QuoteModal } from '../components/QuoteModal';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { products, getProductBySlug } = useCatalog();
  const { addItem } = useCart();
  const { wishlist, toggleWishlist } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const product = slug ? getProductBySlug(slug) : undefined;

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [quoteOpen, setQuoteOpen] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedImage(0);
      setSelectedSize(product.availableSizes[0] || 'Standard');
      setQuantity(product.minOrderQty || 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product?.id]);

  if (!product || product.active === false || product.availabilityStatus === 'discontinued') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-navy-900">Product Not Found</h1>
        <p className="mt-2 text-sm text-steel-600">
          The requested material SKU could not be located in our catalog.
        </p>
        <Link to="/products" className="btn-primary mt-6">
          Back to Products
        </Link>
      </div>
    );
  }

  const isSaved = wishlist.includes(product.id);
  const images =
    product.images.length > 0 ? product.images : [`/images/cat-${product.category}.jpg`];
  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 3);

  const handleAddToCart = () => {
    if (!product.inStock || product.stock <= 0) {
      toast.warning('Out of stock', 'Please submit a bulk quotation for restock scheduling.');
      return;
    }
    addItem(product, quantity, selectedSize);
    toast.success('Added to cart', `${product.name} (${quantity} ${product.unit})`);
  };

  const handleBuyNow = () => {
    if (!product.inStock || product.stock <= 0) return;
    addItem(product, quantity, selectedSize);
    navigate('/checkout');
  };

  return (
    <div className="bg-steel-50 pb-20">
      {/* Breadcrumb */}
      <div className="border-b border-steel-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 text-xs text-steel-500 sm:px-6 lg:px-8">
          <Link to="/" className="hover:text-navy-900">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to="/products" className="hover:text-navy-900">
            Products
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link
            to={`/products?category=${product.category}`}
            className="capitalize hover:text-navy-900"
          >
            {product.category} Materials
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-navy-900">{product.name}</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-steel-200 bg-navy-950 shadow-card">
              <img
                src={images[selectedImage] || images[0]}
                alt={product.name}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`overflow-hidden rounded-xl border-2 transition ${
                      selectedImage === idx
                        ? 'border-alloy-orange'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-20 w-24 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Actions */}
          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={product.category} />
                <span className="rounded-full bg-steel-200/80 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
                  {product.subType}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    product.inStock && product.stock > 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {product.inStock && product.stock > 0
                    ? `In Stock (${product.stock.toLocaleString('en-IN')} ${product.unit})`
                    : 'Out of Stock'}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-steel-600">{product.description}</p>
            </div>

            {/* Pricing */}
            <div className="rounded-xl border border-steel-200 bg-white p-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-steel-500">
                    Price per {product.unit}
                  </span>
                  <p className="mt-0.5 font-display text-3xl font-bold text-navy-900">
                    {formatCurrency(product.pricePerUnit)}
                  </p>
                  <p className="mt-1 text-xs text-steel-500">
                    Excl. GST · Min. Order: {product.minOrderQty || 1} {product.unit}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-medium text-steel-500">Line Estimate</span>
                  <p className="font-display text-xl font-bold text-alloy-orange">
                    {formatCurrency(product.pricePerUnit * quantity)}
                  </p>
                </div>
              </div>
            </div>

            {/* Key Quick Specs */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-steel-200 bg-white p-3">
                <span className="block text-steel-400">Material Grade</span>
                <span className="mt-0.5 block font-semibold text-navy-900">{product.grade}</span>
              </div>
              <div className="rounded-xl border border-steel-200 bg-white p-3">
                <span className="block text-steel-400">Thickness</span>
                <span className="mt-0.5 block font-semibold text-navy-900">
                  {product.thickness}
                </span>
              </div>
              <div className="rounded-xl border border-steel-200 bg-white p-3">
                <span className="block text-steel-400">Weight</span>
                <span className="mt-0.5 block font-semibold text-navy-900">{product.weight}</span>
              </div>
            </div>

            {/* Size selector */}
            <div>
              <label className="label-field">Select Available Size</label>
              <div className="flex flex-wrap gap-2">
                {product.availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      selectedSize === size
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-steel-200 bg-white text-navy-900 hover:border-navy-700'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="label-field">Quantity ({product.unit})</label>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-lg border border-steel-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-2.5 text-navy-900 hover:bg-steel-50"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={product.stock || 999999}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 border-x border-steel-200 py-2 text-center text-sm font-semibold text-navy-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock || 999999, q + 1))
                    }
                    className="px-3 py-2.5 text-navy-900 hover:bg-steel-50"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition ${
                    isSaved
                      ? 'border-alloy-orange bg-alloy-soft text-alloy-orange'
                      : 'border-steel-200 bg-white text-navy-900 hover:border-navy-800'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? 'Saved' : 'Wishlist'}
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!product.inStock || product.stock <= 0}
                className="btn-navy py-3"
              >
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={!product.inStock || product.stock <= 0}
                className="btn-primary py-3"
              >
                <Zap className="h-4 w-4" />
                Buy Now
              </button>
            </div>
            <button
              type="button"
              onClick={() => setQuoteOpen(true)}
              className="btn-outline w-full py-3"
            >
              <FileText className="h-4 w-4 text-alloy-orange" />
              Request a Bulk Quotation
            </button>

            {/* Guarantees */}
            <div className="grid gap-3 border-t border-steel-200 pt-5 text-xs text-steel-600 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-alloy-orange" />
                <span>Mill Test Certified</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-alloy-orange" />
                <span>Nationwide Dispatch</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-alloy-orange" />
                <span>Quality Guaranteed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Specifications Table */}
        <section className="mt-12 rounded-2xl border border-steel-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-xl font-bold text-navy-900">
            Technical Specifications
          </h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-steel-100">
                <tr className="bg-steel-50/60">
                  <th className="w-1/3 px-4 py-3 font-semibold text-navy-900">Category</th>
                  <td className="px-4 py-3 capitalize text-steel-700">{product.category}</td>
                </tr>
                <tr>
                  <th className="px-4 py-3 font-semibold text-navy-900">Material Type</th>
                  <td className="px-4 py-3 text-steel-700">{product.subType}</td>
                </tr>
                <tr className="bg-steel-50/60">
                  <th className="px-4 py-3 font-semibold text-navy-900">Grade</th>
                  <td className="px-4 py-3 text-steel-700">{product.grade}</td>
                </tr>
                <tr>
                  <th className="px-4 py-3 font-semibold text-navy-900">Thickness Range</th>
                  <td className="px-4 py-3 text-steel-700">{product.thickness}</td>
                </tr>
                <tr className="bg-steel-50/60">
                  <th className="px-4 py-3 font-semibold text-navy-900">Weight Specification</th>
                  <td className="px-4 py-3 text-steel-700">{product.weight}</td>
                </tr>
                {Object.entries(product.specifications || {}).map(([key, value], idx) => (
                  <tr key={key} className={idx % 2 === 1 ? 'bg-steel-50/60' : ''}>
                    <th className="px-4 py-3 font-semibold text-navy-900">{key}</th>
                    <td className="px-4 py-3 text-steel-700">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-2xl font-bold text-navy-900">
              More {product.category.charAt(0).toUpperCase() + product.category.slice(1)} Materials
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      <QuoteModal product={product} open={quoteOpen} onClose={() => setQuoteOpen(false)} />
    </div>
  );
};
