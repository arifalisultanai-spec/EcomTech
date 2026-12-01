import { ArrowLeft, ArrowRight, FolderOpen, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { api } from '../lib/api';
import type { Category, Product } from '../shared/types';
import { MediaPickerModal } from './MediaPickerModal';
import { SafeImage } from './SafeImage';

export const PRESET_STUDIO_IMAGES = [
  {
    label: 'Wireless Headphones',
    url: '/src/assets/images/prod_headphones_1795504131254.jpg',
  },
  {
    label: 'Espresso Machine',
    url: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
  },
  {
    label: 'Cotton Overshirt',
    url: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
  },
  {
    label: 'Botanical Wellness',
    url: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
  },
  {
    label: 'Matcha & Bowl Set',
    url: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
  },
  {
    label: 'Titanium Smartwatch',
    url: '/src/assets/images/prod_smart_watch_1795504133818.jpg',
  },
  {
    label: 'Workspace Desk Gear',
    url: '/src/assets/images/hero_modern_living_1795504130355.jpg',
  },
  {
    label: 'Artisan Pantry',
    url: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
  },
];

const MAX_PRODUCT_IMAGES = 10;

function resizeProductImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas image processing unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read image file: ${file.name}`));
    };
    img.src = objectUrl;
  });
}

function isValidImageInput(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface AdminProductModalProps {
  open: boolean;
  token?: string | null;
  editingProduct: Product | null;
  categories: Category[];
  accentColor: string;
  currencySymbol?: string;
  onClose: () => void;
  onSave: (payload: {
    sku: string;
    title: string;
    description: string;
    categoryId: string;
    sellerName: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    imageUrl: string;
    images: string[];
    featured: boolean;
    flashDeal: boolean;
    highlights: string[];
  }) => Promise<void>;
}

export function AdminProductModal({
  open,
  token = null,
  editingProduct,
  categories,
  accentColor,
  currencySymbol = '₹',
  onClose,
  onSave,
}: AdminProductModalProps) {
  const [title, setTitle] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [images, setImages] = useState<string[]>([PRESET_STUDIO_IMAGES[0].url]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [presetSelect, setPresetSelect] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [featured, setFeatured] = useState(true);
  const [flashDeal, setFlashDeal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setImageError(null);
    setImageUrlInput('');
    setPresetSelect('');
    if (editingProduct) {
      setTitle(editingProduct.title);
      setSku(editingProduct.sku);
      setCategoryId(editingProduct.categoryId);
      setSellerName(editingProduct.sellerName);
      setPrice(String(editingProduct.price));
      setCompareAtPrice(
        editingProduct.compareAtPrice !== null
          ? String(editingProduct.compareAtPrice)
          : ''
      );
      setStock(String(editingProduct.stock));
      const initialImages = Array.from(
        new Set(
          [
            ...(Array.isArray(editingProduct.images)
              ? editingProduct.images
              : []),
            editingProduct.imageUrl,
          ].filter((u): u is string => typeof u === 'string' && Boolean(u.trim()))
        )
      );
      setImages(
        initialImages.length > 0 ? initialImages : [PRESET_STUDIO_IMAGES[0].url]
      );
      setDescription(editingProduct.description);
      setHighlightsText(editingProduct.highlights.join('\n'));
      setFeatured(editingProduct.featured);
      setFlashDeal(editingProduct.flashDeal);
    } else {
      setTitle('');
      setSku('');
      setCategoryId(categories[0]?.id || '');
      setSellerName('');
      setPrice('');
      setCompareAtPrice('');
      setStock('25');
      setImages([PRESET_STUDIO_IMAGES[0].url]);
      setDescription('');
      setHighlightsText('');
      setFeatured(true);
      setFlashDeal(false);
    }
  }, [open, editingProduct, categories]);

  if (!open) return null;

  const appendImageUrl = (urlToAdd: string) => {
    const trimmed = urlToAdd.trim();
    if (!trimmed) return;
    setImageError(null);
      if (!isValidImageInput(trimmed)) {
        setImageError(
          'Enter a valid image URL starting with https://, http://, /uploads/, or /src/assets/.'
        );
        return;
      }
      setImages((prev) => {
        if (prev.includes(trimmed)) {
          setImageError('This image is already added to the gallery.');
          return prev;
        }
        if (prev.length >= MAX_PRODUCT_IMAGES) {
          setImageError(`You can attach up to ${MAX_PRODUCT_IMAGES} images per product.`);
          return prev;
        }
        return [...prev, trimmed];
      });
      setImageUrlInput('');
    };

    const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
      const fileList = e.target.files;
      if (!fileList || fileList.length === 0) return;

      setImageError(null);
      setUploadingImages(true);
      try {
        const files = Array.from(fileList);
        const remainingSlots = MAX_PRODUCT_IMAGES - images.length;
        if (remainingSlots <= 0) {
          setImageError(`Maximum ${MAX_PRODUCT_IMAGES} images per product reached.`);
          return;
        }
        const selected = files.slice(0, remainingSlots);
        const validFiles = selected.filter((file) =>
          file.type.startsWith('image/')
        );
        if (validFiles.length === 0) {
          setImageError('Select valid PNG, JPG, or WebP image files.');
          return;
        }
        const uploadedUrls = token
          ? await Promise.all(
              validFiles.map(async (file) => {
                const asset = await api.uploadMedia(
                  token,
                  file,
                  title.trim() || file.name.replace(/\.[^.]+$/, '')
                );
                return asset.file_url;
              })
            )
          : await Promise.all(validFiles.map(resizeProductImage));
        setImages((prev) => {
          const merged = Array.from(new Set([...prev, ...uploadedUrls]));
          return merged.slice(0, MAX_PRODUCT_IMAGES);
        });
        if (files.length > remainingSlots) {
          setImageError(
            `Added ${selected.length} image(s); limit is ${MAX_PRODUCT_IMAGES} per product.`
          );
        }
      } catch (err) {
        setImageError(
          err instanceof Error ? err.message : 'Unable to upload selected images.'
        );
      } finally {
        setUploadingImages(false);
        e.target.value = '';
      }
    };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleSetPrimary = (index: number) => {
    if (index <= 0 || index >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return next;
    });
  };

  const handleRemoveImage = (index: number) => {
    setImageError(null);
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedPrice = Number(price);
    const parsedStock = Number.parseInt(stock, 10);
    const parsedCompare =
      compareAtPrice.trim() === '' ? null : Number(compareAtPrice);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Enter a valid positive price.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError('Stock must be a non-negative whole number.');
      return;
    }

    const pendingTrimmed = imageUrlInput.trim();
    let finalImages = [...images];
    if (pendingTrimmed) {
      if (!isValidImageInput(pendingTrimmed)) {
        setError(
          'Enter a valid image URL starting with https://, http://, /uploads/, or /src/assets/.'
        );
        return;
      }
      if (!finalImages.includes(pendingTrimmed)) {
        finalImages = [...finalImages, pendingTrimmed].slice(0, MAX_PRODUCT_IMAGES);
      }
    }

    if (finalImages.length === 0) {
      setError('Add at least one product image.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        sku: sku.trim(),
        title: title.trim(),
        description: description.trim(),
        categoryId,
        sellerName: sellerName.trim(),
        price: parsedPrice,
        compareAtPrice: parsedCompare,
        stock: parsedStock,
        imageUrl: finalImages[0],
        images: finalImages,
        featured,
        flashDeal,
        highlights: highlightsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit Product' : 'Add Product'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Product Title *
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sonora Studio Headphones"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Seller / Brand Name *
              </label>
              <input
                required
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="e.g. Sonora Acoustics"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Price ({currencySymbol}) *
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1999.00"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Compare-at ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="Optional"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Stock Qty *
              </label>
              <input
                required
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>
          </div>

          {/* Multi-Image Gallery Manager */}
          <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Product Images ({images.length}/{MAX_PRODUCT_IMAGES}) *
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Add multiple photos via upload, studio presets, or URL. The first image is the primary card thumbnail.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingImages || images.length >= MAX_PRODUCT_IMAGES}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{uploadingImages ? 'Uploading...' : 'Upload Photos'}</span>
                </button>
                {token && (
                  <button
                    type="button"
                    disabled={images.length >= MAX_PRODUCT_IMAGES}
                    onClick={() => setMediaPickerOpen(true)}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Media Library</span>
                  </button>
                )}
              </div>
            </div>

            {imageError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                {imageError}
              </div>
            )}

            {/* Gallery Thumbnails */}
            {images.length === 0 ? (
              <div className="py-6 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center text-xs text-slate-500 dark:text-slate-400">
                No images added yet. Upload photos, pick a preset, or paste an image URL below.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((url, idx) => (
                  <div
                    key={`${url.slice(0, 48)}-${idx}`}
                    className={`rounded-lg border bg-white dark:bg-slate-900 p-1.5 space-y-1.5 ${
                      idx === 0
                        ? 'border-slate-900 dark:border-slate-100'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="relative aspect-[4/3] rounded overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <SafeImage
                        src={url}
                        alt={`Product image ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        aria-label={`Remove image ${idx + 1}`}
                        className="absolute top-1 right-1 w-6 h-6 rounded bg-white/95 dark:bg-slate-900/95 hover:bg-rose-50 dark:hover:bg-rose-950 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      {idx === 0 ? (
                        <span className="font-bold text-slate-900 dark:text-white">Primary</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(idx)}
                          className="font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:underline"
                        >
                          Set Primary
                        </button>
                      )}
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveImage(idx, -1)}
                          aria-label={`Move image ${idx + 1} left`}
                          className="p-0.5 rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                        >
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1}
                          onClick={() => handleMoveImage(idx, 1)}
                          aria-label={`Move image ${idx + 1} right`}
                          className="p-0.5 rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                        >
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add by Studio Preset or URL */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select
                value={presetSelect}
                aria-label="Add studio preset image"
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) {
                    appendImageUrl(val);
                    setPresetSelect('');
                  }
                }}
                className="sm:col-span-4 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              >
                <option value="">+ Add studio preset...</option>
                {PRESET_STUDIO_IMAGES.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
              </select>

              <div className="sm:col-span-8 flex items-center gap-2">
                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      appendImageUrl(imageUrlInput);
                    }
                  }}
                  placeholder="Paste image URL (https://... or /src/assets/...)"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
                <button
                  type="button"
                  disabled={!imageUrlInput.trim() || images.length >= MAX_PRODUCT_IMAGES}
                  onClick={() => appendImageUrl(imageUrlInput)}
                  className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add URL</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise product overview for web and mobile shoppers..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Key Highlights (one per line)
            </label>
            <textarea
              rows={2}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              placeholder="1-year manufacturer warranty&#10;Ships within 24 hours"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-slate-900 dark:accent-slate-200"
              />
              <span>Featured on Storefront</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={flashDeal}
                onChange={(e) => setFlashDeal(e.target.checked)}
                className="w-4 h-4 accent-slate-900 dark:accent-slate-200"
              />
              <span>Include in Flash Deals</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
              style={{ backgroundColor: accentColor }}
            >
              {saving
                ? 'Saving...'
                : editingProduct
                  ? 'Save Changes'
                  : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
      {token && (
        <MediaPickerModal
          open={mediaPickerOpen}
          token={token}
          accentColor={accentColor}
          title="Pick Product Image from Media Library"
          onSelect={(url) => appendImageUrl(url)}
          onClose={() => setMediaPickerOpen(false)}
        />
      )}
    </div>
  );
}
