import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  X,
  Upload,
  Link2,
  Check,
  Pencil,
  Loader2,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { apiRequest, resolveMediaUrl, uploadImageFile } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useToast } from '../contexts/ToastContext';
import {
  GALLERY_CATEGORIES,
  DEFAULT_GALLERY_MODELS,
  DEFAULT_PRICE_PER_KG,
  type GalleryModel,
  type GalleryCategoryMeta,
} from '../data/modelGallery';
import { siteConfig } from '../config/site';
import type { MaterialCategory, Product } from '../types';

export const ProductsPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { addItem, addItems, itemCount } = useCart();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Multi-select cart state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkQty, setBulkQty] = useState(1);

  const paramCat = searchParams.get('category');
  const activeFilter: 'all' | MaterialCategory =
    paramCat === 'iron' || paramCat === 'zinc' || paramCat === 'steel' ? paramCat : 'all';

  const [models, setModels] = useState<GalleryModel[]>(DEFAULT_GALLERY_MODELS);
  const [prices, setPrices] = useState<Record<MaterialCategory, number>>({ ...DEFAULT_PRICE_PER_KG });

  // Lightbox preview
  const [previewModel, setPreviewModel] = useState<GalleryModel | null>(null);

  // Admin-only add model modal state
  const [addModalCategory, setAddModalCategory] = useState<GalleryCategoryMeta | null>(null);
  const [modelLabel, setModelLabel] = useState('');
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState('');
  const [savingModel, setSavingModel] = useState(false);

  // Admin-only inline 1 kg price editing
  const [editingPriceCat, setEditingPriceCat] = useState<MaterialCategory | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  const loadModels = async () => {
    try {
      const res = await apiRequest<{
        models: GalleryModel[];
        prices: Record<MaterialCategory, number>;
      }>('/api/models');
      if (Array.isArray(res.models) && res.models.length > 0) {
        setModels(res.models.map((m) => ({ ...m, imageUrl: resolveMediaUrl(m.imageUrl) })));
      }
      if (res.prices) {
        setPrices({
          iron: Number(res.prices.iron ?? DEFAULT_PRICE_PER_KG.iron),
          zinc: Number(res.prices.zinc ?? DEFAULT_PRICE_PER_KG.zinc),
          steel: Number(res.prices.steel ?? DEFAULT_PRICE_PER_KG.steel),
        });
      }
    } catch {
      // Keep default models if API is temporarily unavailable
    }
  };

  useEffect(() => {
    loadModels();
  }, []);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  const modelsByCategory = useMemo(() => {
    const grouped: Record<MaterialCategory, GalleryModel[]> = {
      iron: [],
      zinc: [],
      steel: [],
    };
    for (const m of models) {
      if (grouped[m.category]) grouped[m.category].push(m);
    }
    return grouped;
  }, [models]);

  const visibleCategories = useMemo(
    () =>
      activeFilter === 'all'
        ? GALLERY_CATEGORIES
        : GALLERY_CATEGORIES.filter((c) => c.id === activeFilter),
    [activeFilter]
  );

  const allModels = useMemo(
    () => [...modelsByCategory.iron, ...modelsByCategory.zinc, ...modelsByCategory.steel],
    [modelsByCategory]
  );

  const buildCartProduct = (model: GalleryModel): Product => {
    const title = GALLERY_CATEGORIES.find((c) => c.id === model.category)?.title || model.category;
    return {
      id: `model-${model.id}`,
      slug: `model-${model.id}`,
      name: `${title} Design ${model.label}`,
      category: model.category,
      subType: `${title} Design`,
      description: `${title} fabrication design model ${model.label}.`,
      grade: model.label,
      availableSizes: [model.label],
      thickness: 'Standard',
      weight: 'Per kg',
      pricePerUnit: prices[model.category],
      unit: 'kg',
      stock: 9999,
      inStock: true,
      active: true,
      featured: false,
      images: [model.imageUrl],
      specifications: {},
      minOrderQty: 1,
    };
  };

  const toggleSelectModel = (modelId: string) => {
    setSelectedIds((prev) =>
      prev.includes(modelId) ? prev.filter((id) => id !== modelId) : [...prev, modelId]
    );
  };

  const handleAddSingleToCart = (model: GalleryModel) => {
    const product = buildCartProduct(model);
    addItem(product, 1, model.label);
    toast.success('Added to cart', `${product.name} (1 kg)`);
  };

  const handleAddSelectedToCart = () => {
    const chosen = allModels.filter((m) => selectedIds.includes(m.id));
    if (chosen.length === 0) return;
    const qty = Math.max(1, Number(bulkQty) || 1);
    addItems(
      chosen.map((m) => ({
        product: buildCartProduct(m),
        quantity: qty,
        selectedSize: m.label,
      }))
    );
    toast.success(
      `Added ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'} to cart`,
      `${qty} kg each`
    );
    setSelectedIds([]);
  };

  const handleFilterClick = (next: 'all' | MaterialCategory) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'all') params.delete('category');
    else params.set('category', next);
    setSearchParams(params);
  };

  const openAddModal = (catMeta: GalleryCategoryMeta) => {
    if (!isAdmin) return;
    const nextNumber = modelsByCategory[catMeta.id].length + 1;
    setAddModalCategory(catMeta);
    setModelLabel(`${catMeta.prefix}${nextNumber}`);
    setUploadMode('file');
    setImageUrlInput('');
    setSelectedFile(null);
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFilePreviewUrl('');
  };

  const closeAddModal = () => {
    setAddModalCategory(null);
    setSelectedFile(null);
    setImageUrlInput('');
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFilePreviewUrl('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WebP, or AVIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB.');
      return;
    }
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setSelectedFile(file);
    setFilePreviewUrl(URL.createObjectURL(file));
  };

  const handleAddModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !addModalCategory) return;

    const cleanLabel = modelLabel.trim();
    if (!cleanLabel) {
      toast.error('Enter a model label.');
      return;
    }

    if (uploadMode === 'file' && !selectedFile) {
      toast.error('Please choose an image file to upload.');
      return;
    }
    if (uploadMode === 'url' && !imageUrlInput.trim()) {
      toast.error('Please enter a valid image URL.');
      return;
    }

    setSavingModel(true);
    try {
      let finalImageUrl = imageUrlInput.trim();

      if (uploadMode === 'file' && selectedFile) {
        finalImageUrl = await uploadImageFile(selectedFile);
      }

      const res = await apiRequest<{ model: GalleryModel }>('/api/models', {
        method: 'POST',
        body: JSON.stringify({
          category: addModalCategory.id,
          label: cleanLabel,
          imageUrl: finalImageUrl,
        }),
      });

      setModels((prev) => [
        ...prev,
        { ...res.model, imageUrl: resolveMediaUrl(res.model.imageUrl) },
      ]);

      toast.success(`Added ${cleanLabel} to ${addModalCategory.title}.`);
      closeAddModal();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add model.');
    } finally {
      setSavingModel(false);
    }
  };

  const handleDeleteModel = async (model: GalleryModel) => {
    if (!isAdmin || model.isDefault) return;
    try {
      await apiRequest(`/api/models/${model.id}`, { method: 'DELETE' });
      setModels((prev) => prev.filter((m) => m.id !== model.id));
      if (previewModel?.id === model.id) setPreviewModel(null);
      toast.success(`Removed ${model.label}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove model.');
    }
  };

  const startPriceEdit = (catId: MaterialCategory) => {
    if (!isAdmin) return;
    setEditingPriceCat(catId);
    setPriceDraft(String(prices[catId]));
  };

  const savePriceEdit = async (catId: MaterialCategory) => {
    if (!isAdmin) return;
    const numeric = Number(priceDraft);
    if (!Number.isFinite(numeric) || numeric < 0) {
      toast.error('Enter a valid non-negative price.');
      return;
    }
    try {
      await apiRequest(`/api/models/prices/${catId}`, {
        method: 'PATCH',
        body: JSON.stringify({ pricePerKg: numeric }),
      });
      setPrices((prev) => ({ ...prev, [catId]: numeric }));
      setEditingPriceCat(null);
      toast.success(`Updated ${catId.toUpperCase()} price to ${siteConfig.currencySymbol}${numeric} / 1 kg.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update price.');
    }
  };

  return (
    <div
      className="relative min-h-[calc(100vh-4rem)] bg-navy-950 bg-cover bg-center bg-fixed bg-no-repeat pb-20"
      style={{ backgroundImage: "url('/images/products-bg.jpg')" }}
    >
      {/* Subtle full-screen dark gradient overlay for readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/65 via-navy-950/50 to-navy-950/80" />

      <div className="relative z-10">
        {/* Header Banner */}
        <div className="py-12 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange drop-shadow">
              Products
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold drop-shadow-md sm:text-5xl">
              Iron, Zinc &amp; Steel
            </h1>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'iron', label: 'Iron' },
                    { id: 'zinc', label: 'Zinc' },
                    { id: 'steel', label: 'Steel' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleFilterClick(tab.id)}
                    className={`rounded-lg px-5 py-2 text-sm font-semibold backdrop-blur-sm transition ${
                      activeFilter === tab.id
                        ? 'bg-alloy-orange text-white shadow-lg'
                        : 'border border-white/20 bg-navy-950/50 text-white hover:bg-white/20'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-alloy-orange/50 bg-navy-950/75 px-3.5 py-1.5 text-xs font-semibold text-alloy-glow backdrop-blur-sm">
                  <ShieldCheck className="h-4 w-4 text-alloy-orange" />
                  Admin Access Active — You can add or remove designs
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3 Category Sections */}
        <div className="mx-auto max-w-7xl space-y-10 px-4 pt-2 sm:px-6 lg:px-8">
          {visibleCategories.map((catMeta) => {
            const items = modelsByCategory[catMeta.id];
            const pricePerKg = prices[catMeta.id];

            return (
              <section
                key={catMeta.id}
                id={catMeta.id}
                className="rounded-2xl border border-white/15 bg-navy-950/65 p-6 shadow-industrial backdrop-blur-md sm:p-8"
              >
                {/* Section Header */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                      {catMeta.title}
                    </h2>
                    <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-steel-100">
                      {items.length} {items.length === 1 ? 'Model' : 'Models'}
                    </span>
                  </div>

                  {/* Admin-only Add Design button */}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openAddModal(catMeta)}
                      className="btn-primary py-2 text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      Add Design
                    </button>
                  )}
                </div>

                {/* Models Image Grid (5 per row on desktop) */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {items.map((model) => {
                    const isSelected = selectedIds.includes(model.id);
                    return (
                      <div
                        key={model.id}
                        className={`group relative overflow-hidden rounded-xl border bg-navy-900/80 transition hover:shadow-lg ${
                          isSelected
                            ? 'border-alloy-orange ring-2 ring-alloy-orange/70'
                            : 'border-white/15 hover:border-alloy-orange'
                        }`}
                      >
                        {/* Select checkbox (top-left) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectModel(model.id);
                          }}
                          aria-label={
                            isSelected
                              ? `Deselect ${catMeta.title} model ${model.label}`
                              : `Select ${catMeta.title} model ${model.label}`
                          }
                          aria-pressed={isSelected}
                          className={`absolute left-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-sm transition ${
                            isSelected
                              ? 'border-alloy-orange bg-alloy-orange text-white shadow-md'
                              : 'border-white/40 bg-navy-950/65 text-transparent hover:border-alloy-orange hover:text-white/70'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setPreviewModel(model)}
                          className="block w-full overflow-hidden focus:outline-none"
                          aria-label={`View ${catMeta.title} model ${model.label}`}
                        >
                          <div className="aspect-square w-full overflow-hidden bg-white">
                            <img
                              src={model.imageUrl}
                              alt={`${catMeta.title} model ${model.label}`}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        </button>

                        <div className="flex items-center justify-between gap-1 px-3 py-2">
                          <span className="font-display text-sm font-bold text-white">
                            {model.label}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleAddSingleToCart(model)}
                              className="inline-flex items-center gap-1 rounded-md bg-alloy-orange px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-orange-500"
                              title={`Add ${model.label} to cart`}
                              aria-label={`Add ${model.label} to cart`}
                            >
                              <ShoppingCart className="h-3 w-3" />
                              Add
                            </button>

                            {/* Admin-only delete for extra added models */}
                            {isAdmin && !model.isDefault && (
                              <button
                                type="button"
                                onClick={() => handleDeleteModel(model)}
                                className="rounded-md p-1 text-red-400 transition hover:bg-red-500/20 hover:text-red-200"
                                title={`Delete ${model.label}`}
                                aria-label={`Delete ${model.label}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 1 kg Price — ONLY at bottom right side of each category section */}
                <div className="mt-6 flex justify-end">
                  {isAdmin && editingPriceCat === catMeta.id ? (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-alloy-orange bg-navy-950/90 px-3 py-2">
                      <span className="text-sm font-semibold text-white">
                        {siteConfig.currencySymbol}
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={priceDraft}
                        onChange={(e) => setPriceDraft(e.target.value)}
                        className="w-24 rounded-md border border-white/20 bg-white px-2 py-1 text-sm font-bold text-navy-900 focus:border-alloy-orange focus:outline-none"
                        aria-label={`${catMeta.title} price per 1 kg`}
                      />
                      <span className="text-xs font-semibold text-steel-300">/ 1 kg</span>
                      <button
                        type="button"
                        onClick={() => savePriceEdit(catMeta.id)}
                        className="rounded-md bg-emerald-600 p-1.5 text-white transition hover:bg-emerald-500"
                        aria-label="Save price"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPriceCat(null)}
                        className="rounded-md bg-white/10 p-1.5 text-steel-200 transition hover:bg-white/20"
                        aria-label="Cancel price edit"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2.5 rounded-xl border border-alloy-orange/40 bg-navy-950/90 px-5 py-2.5 text-white shadow-lg">
                      <span className="text-xs font-semibold uppercase tracking-wider text-steel-300">
                        Price
                      </span>
                      <span className="font-display text-lg font-bold text-alloy-orange">
                        {siteConfig.currencySymbol}
                        {pricePerKg.toLocaleString('en-IN')} / 1 kg
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => startPriceEdit(catMeta.id)}
                          className="ml-1 rounded-md p-1 text-steel-300 transition hover:bg-white/10 hover:text-white"
                          title={`Edit ${catMeta.title} 1 kg price`}
                          aria-label={`Edit ${catMeta.title} 1 kg price`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Lightbox Image Preview */}
      {previewModel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewModel(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl bg-white shadow-industrial"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-steel-200 px-5 py-3">
              <span className="font-display text-lg font-bold text-navy-900">
                {previewModel.category.toUpperCase()} — {previewModel.label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewModel(null)}
                className="rounded-lg p-1.5 text-steel-500 transition hover:bg-steel-100"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={previewModel.imageUrl}
              alt={`${previewModel.category} model ${previewModel.label}`}
              className="max-h-[70vh] w-full bg-steel-50 object-contain"
            />
            <div className="flex items-center justify-between border-t border-steel-200 px-5 py-3">
              <button
                type="button"
                onClick={() => toggleSelectModel(previewModel.id)}
                className="btn-outline py-2 text-xs"
              >
                <Check className="h-3.5 w-3.5" />
                {selectedIds.includes(previewModel.id) ? 'Selected' : 'Select Item'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleAddSingleToCart(previewModel);
                  setPreviewModel(null);
                }}
                className="btn-primary py-2 text-xs"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Multi-Select Add to Cart Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-alloy-orange/50 bg-navy-950/95 px-5 py-3.5 text-white shadow-industrial backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 min-w-[32px] items-center justify-center rounded-full bg-alloy-orange px-2 text-sm font-bold text-white">
                {selectedIds.length}
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-tight">
                  {selectedIds.length === 1 ? '1 item selected' : `${selectedIds.length} items selected`}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-[11px] text-steel-300 underline hover:text-white"
                >
                  Clear selection
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-steel-200">
                Qty (kg):
                <input
                  type="number"
                  min={1}
                  value={bulkQty}
                  onChange={(e) => setBulkQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 rounded-lg border border-white/20 bg-white px-2 py-1 text-center text-xs font-bold text-navy-900 focus:border-alloy-orange focus:outline-none"
                />
              </label>

              <button
                type="button"
                onClick={handleAddSelectedToCart}
                className="btn-primary py-2 text-xs"
              >
                <ShoppingCart className="h-4 w-4" />
                Add Selected to Cart
              </button>

              <Link to="/cart" className="btn-outline-light py-2 text-xs">
                Cart ({itemCount})
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Admin-only Add Extra Model Modal */}
      {isAdmin && addModalCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm"
          onClick={closeAddModal}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-industrial"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-navy-900">
                Add Extra {addModalCategory.title} Design
              </h2>
              <button
                type="button"
                onClick={closeAddModal}
                className="rounded-lg p-1.5 text-steel-500 hover:bg-steel-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddModel} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-900">
                  Model Name / Code
                </label>
                <input
                  required
                  type="text"
                  value={modelLabel}
                  onChange={(e) => setModelLabel(e.target.value)}
                  placeholder={`e.g. ${addModalCategory.prefix}6`}
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-900">
                  Image Source
                </label>
                <div className="mb-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUploadMode('file')}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      uploadMode === 'file'
                        ? 'border-alloy-orange bg-alloy-soft text-alloy-orange'
                        : 'border-steel-200 text-steel-600 hover:bg-steel-50'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadMode('url')}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      uploadMode === 'url'
                        ? 'border-alloy-orange bg-alloy-soft text-alloy-orange'
                        : 'border-steel-200 text-steel-600 hover:bg-steel-50'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Image URL
                  </button>
                </div>

                {uploadMode === 'file' ? (
                  <div className="space-y-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleFileChange}
                      className="block w-full text-xs text-steel-600 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                    />
                    {filePreviewUrl && (
                      <img
                        src={filePreviewUrl}
                        alt="Preview"
                        className="h-40 w-full rounded-lg border border-steel-200 object-cover"
                      />
                    )}
                  </div>
                ) : (
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://example.com/model.jpg"
                    className="input-field"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="btn-outline py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingModel}
                  className="btn-primary py-2 text-sm"
                >
                  {savingModel ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Insert Model
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
