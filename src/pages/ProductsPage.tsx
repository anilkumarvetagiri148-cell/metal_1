import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { ProductCard } from '../components/ProductCard';
import type { MaterialCategory } from '../types';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'name_asc' | 'stock_desc';

export const ProductsPage: React.FC = () => {
  const { products, grades } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = (searchParams.get('category') || 'all') as 'all' | MaterialCategory;
  const initialSearch = searchParams.get('search') || '';

  const [category, setCategory] = useState<'all' | MaterialCategory>(
    ['iron', 'zinc', 'steel'].includes(initialCategory) ? initialCategory : 'all'
  );
  const [search, setSearch] = useState(initialSearch);
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [availability, setAvailability] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [sort, setSort] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat === 'iron' || paramCat === 'zinc' || paramCat === 'steel') {
      setCategory(paramCat);
    } else if (!paramCat) {
      setCategory('all');
    }
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null) setSearch(paramSearch);
  }, [searchParams]);

  const handleCategoryChange = (next: 'all' | MaterialCategory) => {
    setCategory(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'all') params.delete('category');
    else params.set('category', next);
    setSearchParams(params);
  };

  const resetFilters = () => {
    setCategory('all');
    setSearch('');
    setSelectedGrade('all');
    setAvailability('all');
    setMinPrice('');
    setMaxPrice('');
    setSort('featured');
    setSearchParams({});
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : null;
    const max = maxPrice ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (selectedGrade !== 'all' && p.grade !== selectedGrade) return false;
      if (availability === 'in_stock' && (!p.inStock || p.stock <= 0)) return false;
      if (availability === 'out_of_stock' && p.inStock && p.stock > 0) return false;
      if (min !== null && p.pricePerUnit < min) return false;
      if (max !== null && p.pricePerUnit > max) return false;
      if (q) {
        const hay = `${p.name} ${p.subType} ${p.category} ${p.grade} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sort) {
      case 'price_asc':
        return [...list].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
      case 'price_desc':
        return [...list].sort((a, b) => b.pricePerUnit - a.pricePerUnit);
      case 'name_asc':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      case 'stock_desc':
        return [...list].sort((a, b) => b.stock - a.stock);
      default:
        return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    }
  }, [products, category, selectedGrade, availability, minPrice, maxPrice, search, sort]);

  const filterPanel = (
    <div className="space-y-6">
      {/* Category */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
          Material Category
        </h3>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {(
            [
              { id: 'all', label: 'All Materials' },
              { id: 'iron', label: 'Iron Materials' },
              { id: 'zinc', label: 'Zinc Materials' },
              { id: 'steel', label: 'Steel Materials' },
            ] as const
          ).map((item) => {
            const count =
              item.id === 'all'
                ? products.length
                : products.filter((p) => p.category === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleCategoryChange(item.id)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                  category === item.id
                    ? 'bg-navy-900 text-white'
                    : 'bg-steel-50 text-navy-900 hover:bg-steel-100'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    category === item.id
                      ? 'bg-alloy-orange text-white'
                      : 'bg-white text-steel-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
          Price Range (per unit)
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="input-field py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="input-field py-2 text-xs"
          />
        </div>
      </div>

      {/* Grade */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">Material Grade</h3>
        <select
          value={selectedGrade}
          onChange={(e) => setSelectedGrade(e.target.value)}
          className="input-field mt-2.5 py-2 text-xs"
        >
          <option value="all">All Grades</option>
          {grades.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* Availability */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">Availability</h3>
        <div className="mt-2.5 space-y-2 text-sm">
          {(
            [
              { id: 'all', label: 'Show All' },
              { id: 'in_stock', label: 'In Stock Only' },
              { id: 'out_of_stock', label: 'Out of Stock' },
            ] as const
          ).map((opt) => (
            <label key={opt.id} className="flex cursor-pointer items-center gap-2 text-steel-700">
              <input
                type="radio"
                name="availability"
                checked={availability === opt.id}
                onChange={() => setAvailability(opt.id)}
                className="accent-alloy-orange"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      <button type="button" onClick={resetFilters} className="btn-outline w-full py-2 text-xs">
        <RotateCcw className="h-3.5 w-3.5" />
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="bg-steel-50 pb-20">
      {/* Header Banner */}
      <div className="bg-navy-950 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
            Industrial Catalog
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            {category === 'all'
              ? 'Iron, Zinc & Steel Materials'
              : `${category.charAt(0).toUpperCase() + category.slice(1)} Materials`}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-steel-300">
            Filter certified stock by metal category, grade, price, and availability. Every SKU is
            available for direct ordering or bulk quotation.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Top Toolbar */}
        <div className="flex flex-col gap-3 rounded-xl border border-steel-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rods, ingots, SS 304, pipes, channels..."
              className="input-field py-2 pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="btn-outline py-2 text-xs lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>

            <span className="text-xs font-medium text-steel-500">
              Showing <strong className="text-navy-900">{filtered.length}</strong>{' '}
              {filtered.length === 1 ? 'result' : 'results'}
            </span>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="input-field w-auto py-2 text-xs font-medium"
              aria-label="Sort products"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="stock_desc">Highest Stock</option>
            </select>
          </div>
        </div>

        {/* Layout */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[270px_1fr]">
          {/* Desktop Sidebar */}
          <aside className="hidden h-fit rounded-xl border border-steel-200 bg-white p-5 shadow-sm lg:block">
            {filterPanel}
          </aside>

          {/* Product Grid */}
          <div>
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-steel-300 bg-white px-6 py-16 text-center">
                <p className="font-display text-lg font-bold text-navy-900">
                  No matching materials found
                </p>
                <p className="mt-1 text-sm text-steel-500">
                  Try clearing your search or adjusting grade and price filters.
                </p>
                <button type="button" onClick={resetFilters} className="btn-primary mt-5">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-6 shadow-industrial">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900">Filter Materials</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-steel-500 hover:bg-steel-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
