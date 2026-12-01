import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  FolderOpen,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { api } from '../lib/api';
import type {
  MediaAsset,
  MenuLocation,
  NavigationLink,
  PageSection,
} from '../shared/types';
import { MediaPickerModal } from './MediaPickerModal';
import { SafeImage } from './SafeImage';

interface AdminCmsTabsProps {
  activeTab: 'cms-sections' | 'cms-menus' | 'cms-media';
  token: string;
  accentColor: string;
  onRefreshStorefront: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

const SECTION_KEY_PRESETS = [
  { value: 'hero_banner', label: 'hero_banner (Homepage Slider)' },
  { value: 'promo_strip', label: 'promo_strip (Top Announcement Strip)' },
  { value: 'about_us', label: 'about_us (Brand Story Banner)' },
  { value: 'sale_section', label: 'sale_section (Sale Heading & CTA)' },
  { value: 'latest_section', label: 'latest_section (Latest Collection Heading)' },
  { value: 'footer_text', label: 'footer_text (Bottom Copyright & Credit)' },
];

const MENU_LOCATIONS: Array<{
  id: MenuLocation;
  title: string;
  description: string;
}> = [
  {
    id: 'header',
    title: 'Header Navigation',
    description: 'Top navigation bar links beside the Categories menu.',
  },
  {
    id: 'footer_col_1',
    title: 'Footer Column 1 (Storefront)',
    description: 'Primary shopping and customer account links in the footer.',
  },
  {
    id: 'footer_col_2',
    title: 'Footer Column 2 (Management & API)',
    description: 'Admin console and public JSON API links in the footer.',
  },
];

const QUICK_ROUTE_PRESETS = [
  { label: 'Home (/)', url: '/' },
  { label: 'All Products (/catalog)', url: '/catalog' },
  { label: 'All Categories (/categories)', url: '/categories' },
  { label: 'Flash Deals (/catalog/deals)', url: '/catalog/deals' },
  { label: 'Featured (/catalog/featured)', url: '/catalog/featured' },
  { label: 'Track Order (/track-order)', url: '/track-order' },
  { label: 'Contact Us (/contact)', url: '/contact' },
  { label: 'Favorites (/favorites)', url: '/favorites' },
  { label: 'Login (/login)', url: '/login' },
  { label: 'Admin Console (/admin)', url: '/admin' },
  { label: 'Public Config JSON (/api/config)', url: '/api/config' },
  { label: 'API Health (/api/health)', url: '/api/health' },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Asset';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminCmsTabs({
  activeTab,
  token,
  accentColor,
  onRefreshStorefront,
  onNotice,
}: AdminCmsTabsProps) {
  // Page sections state
  const [sections, setSections] = useState<PageSection[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<PageSection | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(
    null
  );
  const [secKey, setSecKey] = useState('hero_banner');
  const [secCustomKey, setSecCustomKey] = useState('');
  const [secTitle, setSecTitle] = useState('');
  const [secSubtitle, setSecSubtitle] = useState('');
  const [secDescription, setSecDescription] = useState('');
  const [secButtonText, setSecButtonText] = useState('');
  const [secButtonLink, setSecButtonLink] = useState('');
  const [secImageUrl, setSecImageUrl] = useState('');
  const [secMobileImageUrl, setSecMobileImageUrl] = useState('');
  const [secActive, setSecActive] = useState(true);
  const [secSaving, setSecSaving] = useState(false);
  const [secError, setSecError] = useState<string | null>(null);
  const [secUploadingTarget, setSecUploadingTarget] = useState<
    'desktop' | 'mobile' | null
  >(null);
  const desktopFileRef = useRef<HTMLInputElement | null>(null);
  const mobileFileRef = useRef<HTMLInputElement | null>(null);

  // Media Picker target
  const [mediaPickerTarget, setMediaPickerTarget] = useState<
    'desktop' | 'mobile' | null
  >(null);

  // Navigation Links state
  const [links, setLinks] = useState<NavigationLink[]>([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<NavigationLink | null>(null);
  const [confirmDeleteLinkId, setConfirmDeleteLinkId] = useState<string | null>(
    null
  );
  const [lnkLocation, setLnkLocation] = useState<MenuLocation>('header');
  const [lnkLabel, setLnkLabel] = useState('');
  const [lnkUrl, setLnkUrl] = useState('/');
  const [lnkActive, setLnkActive] = useState(true);
  const [lnkSaving, setLnkSaving] = useState(false);
  const [lnkError, setLnkError] = useState<string | null>(null);

  // Media Library state
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaUploading, setMediaUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [editingAltValue, setEditingAltValue] = useState('');
  const [confirmDeleteMediaId, setConfirmDeleteMediaId] = useState<string | null>(
    null
  );
  const libraryFileRef = useRef<HTMLInputElement | null>(null);

  const loadSections = useCallback(async () => {
    setSectionsLoading(true);
    try {
      const list = await api.getPageSections(token);
      setSections(list);
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to load page sections.'
      );
    } finally {
      setSectionsLoading(false);
    }
  }, [token, onNotice]);

  const loadLinks = useCallback(async () => {
    setLinksLoading(true);
    try {
      const list = await api.getNavigationLinks(token);
      setLinks(list);
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to load navigation links.'
      );
    } finally {
      setLinksLoading(false);
    }
  }, [token, onNotice]);

  const loadMedia = useCallback(async () => {
    setMediaLoading(true);
    try {
      const list = await api.getMedia(token);
      setMedia(list);
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to load media library.'
      );
    } finally {
      setMediaLoading(false);
    }
  }, [token, onNotice]);

  useEffect(() => {
    if (activeTab === 'cms-sections') {
      loadSections();
    } else if (activeTab === 'cms-menus') {
      loadLinks();
    } else if (activeTab === 'cms-media') {
      loadMedia();
    }
  }, [activeTab, loadSections, loadLinks, loadMedia]);

  // Page Section Handlers
  const openSectionModal = (section: PageSection | null) => {
    setEditingSection(section);
    setSecError(null);
    if (section) {
      const isPreset = SECTION_KEY_PRESETS.some(
        (p) => p.value === section.section_key
      );
      setSecKey(isPreset ? section.section_key : 'custom');
      setSecCustomKey(isPreset ? '' : section.section_key);
      setSecTitle(section.title);
      setSecSubtitle(section.subtitle);
      setSecDescription(section.description);
      setSecButtonText(section.button_text);
      setSecButtonLink(section.button_link);
      setSecImageUrl(section.image_url);
      setSecMobileImageUrl(section.mobile_image_url);
      setSecActive(section.is_active);
    } else {
      setSecKey('hero_banner');
      setSecCustomKey('');
      setSecTitle('');
      setSecSubtitle('');
      setSecDescription('');
      setSecButtonText('Shop Now');
      setSecButtonLink('/catalog');
      setSecImageUrl('');
      setSecMobileImageUrl('');
      setSecActive(true);
    }
    setSectionModalOpen(true);
  };

  const handleSectionFileUpload = async (
    target: 'desktop' | 'mobile',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSecUploadingTarget(target);
    setSecError(null);
    try {
      const asset = await api.uploadMedia(
        token,
        file,
        secTitle.trim() || file.name.replace(/\.[^.]+$/, '')
      );
      if (target === 'desktop') {
        setSecImageUrl(asset.file_url);
      } else {
        setSecMobileImageUrl(asset.file_url);
      }
      onNotice('success', `Uploaded "${asset.file_name}" to Media Library.`);
    } catch (err) {
      setSecError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setSecUploadingTarget(null);
    }
  };

  const handleSaveSection = async (e: FormEvent) => {
    e.preventDefault();
    setSecError(null);
    const resolvedKey = (secKey === 'custom' ? secCustomKey : secKey)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_');
    if (!resolvedKey) {
      setSecError('Enter a valid section_key.');
      return;
    }

    setSecSaving(true);
    try {
      if (editingSection) {
        await api.updatePageSection(token, editingSection.id, {
          section_key: resolvedKey,
          title: secTitle.trim(),
          subtitle: secSubtitle.trim(),
          description: secDescription.trim(),
          button_text: secButtonText.trim(),
          button_link: secButtonLink.trim(),
          image_url: secImageUrl.trim(),
          mobile_image_url: secMobileImageUrl.trim(),
          is_active: secActive,
        });
        onNotice('success', `Updated section "${resolvedKey}".`);
      } else {
        await api.createPageSection(token, {
          section_key: resolvedKey,
          title: secTitle.trim(),
          subtitle: secSubtitle.trim(),
          description: secDescription.trim(),
          button_text: secButtonText.trim(),
          button_link: secButtonLink.trim(),
          image_url: secImageUrl.trim(),
          mobile_image_url: secMobileImageUrl.trim(),
          display_order: sections.length + 1,
          is_active: secActive,
        });
        onNotice('success', `Added CMS section "${resolvedKey}".`);
      }
      setSectionModalOpen(false);
      await Promise.all([loadSections(), onRefreshStorefront()]);
    } catch (err) {
      setSecError(
        err instanceof Error ? err.message : 'Unable to save page section.'
      );
    } finally {
      setSecSaving(false);
    }
  };

  const handleToggleSectionActive = async (section: PageSection) => {
    try {
      const updated = await api.updatePageSection(token, section.id, {
        is_active: !section.is_active,
      });
      setSections((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
      await onRefreshStorefront();
      onNotice(
        'success',
        `"${section.section_key}" is now ${updated.is_active ? 'active' : 'hidden'}.`
      );
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to update section.'
      );
    }
  };

  const handleMoveSection = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      const updated = await api.reorderPageSections(
        token,
        next.map((s) => s.id)
      );
      setSections(updated);
      await onRefreshStorefront();
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to reorder sections.'
      );
    }
  };

  const handleDeleteSection = async (section: PageSection) => {
    try {
      await api.deletePageSection(token, section.id);
      setConfirmDeleteSectionId(null);
      await Promise.all([loadSections(), onRefreshStorefront()]);
      onNotice('success', `Deleted section "${section.title || section.section_key}".`);
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete section.'
      );
    }
  };

  // Navigation Link Handlers
  const openLinkModal = (
    location: MenuLocation,
    link: NavigationLink | null
  ) => {
    setEditingLink(link);
    setLnkError(null);
    if (link) {
      setLnkLocation(link.menu_location);
      setLnkLabel(link.label);
      setLnkUrl(link.url);
      setLnkActive(link.is_active);
    } else {
      setLnkLocation(location);
      setLnkLabel('');
      setLnkUrl('/catalog');
      setLnkActive(true);
    }
    setLinkModalOpen(true);
  };

  const handleSaveLink = async (e: FormEvent) => {
    e.preventDefault();
    setLnkError(null);
    if (!lnkLabel.trim()) {
      setLnkError('Link label is required.');
      return;
    }
    if (!lnkUrl.trim()) {
      setLnkError('Link URL is required.');
      return;
    }
    setLnkSaving(true);
    try {
      if (editingLink) {
        await api.updateNavigationLink(token, editingLink.id, {
          menu_location: lnkLocation,
          label: lnkLabel.trim(),
          url: lnkUrl.trim(),
          is_active: lnkActive,
        });
        onNotice('success', `Updated navigation link "${lnkLabel}".`);
      } else {
        const siblings = links.filter((l) => l.menu_location === lnkLocation);
        await api.createNavigationLink(token, {
          menu_location: lnkLocation,
          label: lnkLabel.trim(),
          url: lnkUrl.trim(),
          display_order: siblings.length + 1,
          is_active: lnkActive,
        });
        onNotice('success', `Added link "${lnkLabel}".`);
      }
      setLinkModalOpen(false);
      await Promise.all([loadLinks(), onRefreshStorefront()]);
    } catch (err) {
      setLnkError(
        err instanceof Error ? err.message : 'Unable to save navigation link.'
      );
    } finally {
      setLnkSaving(false);
    }
  };

  const handleToggleLinkActive = async (link: NavigationLink) => {
    try {
      const updated = await api.updateNavigationLink(token, link.id, {
        is_active: !link.is_active,
      });
      setLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      await onRefreshStorefront();
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to toggle link.'
      );
    }
  };

  const handleMoveLink = async (
    location: MenuLocation,
    index: number,
    direction: -1 | 1
  ) => {
    const group = links
      .filter((l) => l.menu_location === location)
      .sort((a, b) => a.display_order - b.display_order);
    const target = index + direction;
    if (target < 0 || target >= group.length) return;
    const nextGroup = [...group];
    const [moved] = nextGroup.splice(index, 1);
    nextGroup.splice(target, 0, moved);
    const otherIds = links
      .filter((l) => l.menu_location !== location)
      .map((l) => l.id);
    try {
      const updated = await api.reorderNavigationLinks(token, [
        ...nextGroup.map((l) => l.id),
        ...otherIds,
      ]);
      setLinks(updated);
      await onRefreshStorefront();
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to reorder links.'
      );
    }
  };

  const handleDeleteLink = async (link: NavigationLink) => {
    try {
      await api.deleteNavigationLink(token, link.id);
      setConfirmDeleteLinkId(null);
      await Promise.all([loadLinks(), onRefreshStorefront()]);
      onNotice('success', `Deleted link "${link.label}".`);
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete link.'
      );
    }
  };

  // Media Library Handlers
  const handleLibraryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;
    setMediaUploading(true);
    try {
      const uploaded = await Promise.all(
        files.map((file) =>
          api.uploadMedia(token, file, file.name.replace(/\.[^.]+$/, ''))
        )
      );
      setMedia((prev) => [...uploaded, ...prev]);
      onNotice(
        'success',
        `Uploaded ${uploaded.length} image${uploaded.length > 1 ? 's' : ''} to /public/uploads.`
      );
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Media upload failed.'
      );
    } finally {
      setMediaUploading(false);
    }
  };

  const handleSaveAltText = async (asset: MediaAsset) => {
    try {
      const updated = await api.updateMedia(token, asset.id, editingAltValue);
      setMedia((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setEditingAltId(null);
      onNotice('success', 'Updated media alt text.');
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to update alt text.'
      );
    }
  };

  const handleDeleteMedia = async (asset: MediaAsset) => {
    try {
      await api.deleteMedia(token, asset.id);
      setMedia((prev) => prev.filter((m) => m.id !== asset.id));
      setConfirmDeleteMediaId(null);
      onNotice('success', `Deleted "${asset.file_name}" from media library.`);
    } catch (err) {
      onNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete media.'
      );
    }
  };

  const sectionKeys = Array.from(new Set(sections.map((s) => s.section_key)));
  const visibleSections =
    sectionFilter === 'all'
      ? sections
      : sections.filter((s) => s.section_key === sectionFilter);

  const mq = mediaSearch.trim().toLowerCase();
  const filteredMedia = media.filter(
    (m) =>
      !mq ||
      m.file_name.toLowerCase().includes(mq) ||
      m.alt_text.toLowerCase().includes(mq) ||
      m.file_url.toLowerCase().includes(mq)
  );

  return (
    <>
      {/* 1. BANNERS & PAGE TEXT (CMS SECTIONS) */}
      {activeTab === 'cms-sections' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Banners &amp; Page Text (`page_sections`)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Control every homepage hero banner (desktop &amp; mobile images), announcement strip, about block, section headings, and footer copyright dynamically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                aria-label="Filter sections by key"
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All section keys ({sections.length})</option>
                {sectionKeys.map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openSectionModal(null)}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                <Plus className="w-4 h-4" />
                <span>Add Section / Banner</span>
              </button>
            </div>
          </div>

          {sectionsLoading ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              Loading CMS page sections...
            </div>
          ) : visibleSections.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              No CMS sections matched this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleSections.map((sec) => {
                const realIdx = sections.findIndex((s) => s.id === sec.id);
                return (
                  <div
                    key={sec.id}
                    className={`bg-white dark:bg-slate-900 rounded-xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                      sec.is_active
                        ? 'border-slate-200 dark:border-slate-800'
                        : 'border-dashed border-slate-300 dark:border-slate-700 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      {sec.image_url ? (
                        <div className="w-28 h-20 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 relative">
                          <SafeImage
                            src={sec.image_url}
                            alt={sec.title || sec.section_key}
                            className="w-full h-full object-cover"
                          />
                          {sec.mobile_image_url &&
                            sec.mobile_image_url !== sec.image_url && (
                              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-900/85 text-[9px] font-semibold text-white">
                                +Mobile
                              </span>
                            )}
                        </div>
                      ) : (
                        <div className="w-28 h-20 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center text-[11px] font-mono text-slate-400">
                          TEXT
                        </div>
                      )}

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200">
                            {sec.section_key}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              sec.is_active
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {sec.is_active ? 'Active' : 'Hidden'}
                          </span>
                          {sec.subtitle && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                              {sec.subtitle}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {sec.title || '(No title)'}
                        </div>
                        {sec.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 max-w-2xl">
                            {sec.description}
                          </p>
                        )}
                        {(sec.button_text || sec.button_link) && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            {sec.button_text && (
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                Button: {sec.button_text}
                              </span>
                            )}
                            {sec.button_link && (
                              <span className="font-mono text-slate-400">
                                → {sec.button_link}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {sectionFilter === 'all' && (
                        <>
                          <button
                            type="button"
                            disabled={realIdx === 0}
                            onClick={() => handleMoveSection(realIdx, -1)}
                            aria-label="Move section up"
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={realIdx === sections.length - 1}
                            onClick={() => handleMoveSection(realIdx, 1)}
                            aria-label="Move section down"
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleSectionActive(sec)}
                        aria-label={sec.is_active ? 'Hide section' : 'Show section'}
                        title={sec.is_active ? 'Hide section' : 'Show section'}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                      >
                        {sec.is_active ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>{sec.is_active ? 'Live' : 'Hidden'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openSectionModal(sec)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {confirmDeleteSectionId === sec.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteSection(sec)}
                            className="h-8 px-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSectionId(null)}
                            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(sec.id)}
                          aria-label="Delete section"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. MENUS & FOOTER NAVIGATION */}
      {activeTab === 'cms-menus' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Menus &amp; Footer (`navigation_links`)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Add, edit, toggle visibility, or reorder links across the header navigation bar and footer columns.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openLinkModal('header', null)}
              className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              style={{ backgroundColor: accentColor }}
            >
              <Plus className="w-4 h-4" />
              <span>Add Navigation Link</span>
            </button>
          </div>

          {linksLoading ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              Loading navigation menus...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {MENU_LOCATIONS.map((loc) => {
                const group = links
                  .filter((l) => l.menu_location === loc.id)
                  .sort((a, b) => a.display_order - b.display_order);
                return (
                  <div
                    key={loc.id}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                  >
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {loc.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {loc.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openLinkModal(loc.id, null)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {group.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          No links assigned to {loc.id}.
                        </div>
                      ) : (
                        group.map((link, idx) => (
                          <div
                            key={link.id}
                            className={`p-3.5 flex items-center justify-between gap-2 ${
                              link.is_active ? '' : 'opacity-60'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {link.label}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                                {link.url}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveLink(loc.id, idx, -1)}
                                aria-label="Move link up"
                                className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === group.length - 1}
                                onClick={() => handleMoveLink(loc.id, idx, 1)}
                                aria-label="Move link down"
                                className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleLinkActive(link)}
                                title={link.is_active ? 'Disable link' : 'Enable link'}
                                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                {link.is_active ? (
                                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => openLinkModal(loc.id, link)}
                                aria-label={`Edit ${link.label}`}
                                className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteLinkId === link.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLink(link)}
                                  className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold"
                                >
                                  Delete
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteLinkId(link.id)}
                                  aria-label={`Delete ${link.label}`}
                                  className="p-1.5 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. MEDIA LIBRARY */}
      {activeTab === 'cms-media' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Media Library (`/public/uploads`)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upload product photos, logos, favicons, and desktop/mobile banners once and reuse across the entire storefront.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={mediaSearch}
                  onChange={(e) => setMediaSearch(e.target.value)}
                  placeholder="Search media..."
                  className="h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 w-52 focus:outline-none focus:border-slate-400"
                />
              </div>
              <input
                ref={libraryFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon"
                multiple
                onChange={handleLibraryUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={mediaUploading}
                onClick={() => libraryFileRef.current?.click()}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{mediaUploading ? 'Uploading...' : 'Upload Images'}</span>
              </button>
            </div>
          </div>

          {mediaLoading ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              Loading media library...
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <ImagePlus className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="text-xs text-slate-500 dark:text-slate-400">
                No media files match your filter.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredMedia.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                    <SafeImage
                      src={asset.file_url}
                      alt={asset.alt_text || asset.file_name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono uppercase text-white">
                      {asset.storage_type}
                    </span>
                  </div>

                  <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {asset.file_name}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono truncate">{asset.mime_type}</span>
                        <span className="shrink-0">{formatBytes(asset.file_size)}</span>
                      </div>

                      {editingAltId === asset.id ? (
                        <div className="flex items-center gap-1 pt-1">
                          <input
                            type="text"
                            value={editingAltValue}
                            onChange={(e) => setEditingAltValue(e.target.value)}
                            placeholder="Alt description..."
                            className="flex-1 h-7 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveAltText(asset)}
                            className="h-7 px-2 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-semibold"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAltId(asset.id);
                            setEditingAltValue(asset.alt_text || '');
                          }}
                          className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 truncate max-w-full"
                        >
                          <Pencil className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {asset.alt_text || 'Add alt text...'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(asset.file_url);
                          setCopiedId(asset.id);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="h-7 px-2.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy URL</span>
                          </>
                        )}
                      </button>

                      {confirmDeleteMediaId === asset.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(asset)}
                            className="h-7 px-2 rounded bg-rose-600 text-white text-[10px] font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMediaId(null)}
                            className="h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] text-slate-500"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMediaId(asset.id)}
                          aria-label={`Delete ${asset.file_name}`}
                          className="h-7 w-7 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PAGE SECTION ADD/EDIT MODAL */}
      {sectionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSectionModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingSection ? 'Edit Page Section' : 'Add Page Section'}
              </h2>
              <button
                type="button"
                onClick={() => setSectionModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSection} className="p-6 space-y-4">
              {secError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {secError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Section Key *
                  </label>
                  <select
                    value={secKey}
                    onChange={(e) => setSecKey(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {SECTION_KEY_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                    <option value="custom">Custom section_key...</option>
                  </select>
                </div>

                {secKey === 'custom' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Custom Key Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={secCustomKey}
                      onChange={(e) => setSecCustomKey(e.target.value)}
                      placeholder="e.g. seasonal_promo"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
                    />
                  </div>
                ) : (
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={secActive}
                        onChange={(e) => setSecActive(e.target.checked)}
                        className="w-4 h-4 accent-slate-900 dark:accent-slate-200"
                      />
                      <span>Active (visible on website &amp; app)</span>
                    </label>
                  </div>
                )}
              </div>

              {secKey === 'custom' && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={secActive}
                    onChange={(e) => setSecActive(e.target.checked)}
                    className="w-4 h-4 accent-slate-900 dark:accent-slate-200"
                  />
                  <span>Active (visible on website &amp; app)</span>
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Title / Headline
                  </label>
                  <input
                    type="text"
                    value={secTitle}
                    onChange={(e) => setSecTitle(e.target.value)}
                    placeholder="Main headline or copy"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Subtitle / Eyebrow
                  </label>
                  <input
                    type="text"
                    value={secSubtitle}
                    onChange={(e) => setSecSubtitle(e.target.value)}
                    placeholder="Eyebrow or supporting subtitle"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Description Body
                </label>
                <textarea
                  rows={3}
                  value={secDescription}
                  onChange={(e) => setSecDescription(e.target.value)}
                  placeholder="Supporting paragraph or banner description..."
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Button Text / Link Label
                  </label>
                  <input
                    type="text"
                    value={secButtonText}
                    onChange={(e) => setSecButtonText(e.target.value)}
                    placeholder="e.g. Shop Now or TechAiMart"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Button Link (/path or https://...)
                  </label>
                  <input
                    type="text"
                    value={secButtonLink}
                    onChange={(e) => setSecButtonLink(e.target.value)}
                    placeholder="/catalog/deals or https://..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Desktop + Mobile Image Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Desktop Image URL
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={desktopFileRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSectionFileUpload('desktop', e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={secUploadingTarget === 'desktop'}
                        onClick={() => desktopFileRef.current?.click()}
                        className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {secUploadingTarget === 'desktop' ? 'Uploading...' : 'Upload'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaPickerTarget('desktop')}
                        className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>Library</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={secImageUrl}
                    onChange={(e) => setSecImageUrl(e.target.value)}
                    placeholder="/uploads/... or https://..."
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                  {secImageUrl && (
                    <div className="aspect-[16/7] rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-900">
                      <SafeImage
                        src={secImageUrl}
                        alt="Desktop banner preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Mobile Image URL
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={mobileFileRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSectionFileUpload('mobile', e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={secUploadingTarget === 'mobile'}
                        onClick={() => mobileFileRef.current?.click()}
                        className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {secUploadingTarget === 'mobile' ? 'Uploading...' : 'Upload'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaPickerTarget('mobile')}
                        className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>Library</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={secMobileImageUrl}
                    onChange={(e) => setSecMobileImageUrl(e.target.value)}
                    placeholder="Optional mobile crop URL"
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                  {secMobileImageUrl && (
                    <div className="aspect-[16/7] rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-900">
                      <SafeImage
                        src={secMobileImageUrl}
                        alt="Mobile banner preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSectionModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={secSaving}
                  className="h-9 px-5 rounded-lg text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: accentColor }}
                >
                  {secSaving ? 'Saving...' : 'Save Page Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NAVIGATION LINK ADD/EDIT MODAL */}
      {linkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLinkModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-slate-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingLink ? 'Edit Navigation Link' : 'Add Navigation Link'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="p-6 space-y-4">
              {lnkError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {lnkError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Menu Location *
                </label>
                <select
                  value={lnkLocation}
                  onChange={(e) =>
                    setLnkLocation(e.target.value as MenuLocation)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                >
                  {MENU_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Label *
                </label>
                <input
                  required
                  type="text"
                  value={lnkLabel}
                  onChange={(e) => setLnkLabel(e.target.value)}
                  placeholder="e.g. Flash Deals"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Destination URL *
                </label>
                <input
                  required
                  type="text"
                  value={lnkUrl}
                  onChange={(e) => setLnkUrl(e.target.value)}
                  placeholder="/catalog/deals or https://..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setLnkUrl(e.target.value);
                  }}
                  aria-label="Choose quick internal route"
                  className="mt-2 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-700 dark:text-slate-300"
                >
                  <option value="">Insert quick route...</option>
                  {QUICK_ROUTE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lnkActive}
                  onChange={(e) => setLnkActive(e.target.checked)}
                  className="w-4 h-4 accent-slate-900 dark:accent-slate-200"
                />
                <span>Link is active &amp; visible</span>
              </label>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={lnkSaving}
                  className="h-9 px-5 rounded-lg text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: accentColor }}
                >
                  {lnkSaving ? 'Saving...' : 'Save Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={mediaPickerTarget !== null}
        token={token}
        accentColor={accentColor}
        title={
          mediaPickerTarget === 'mobile'
            ? 'Select Mobile Banner Image'
            : 'Select Desktop Banner Image'
        }
        onSelect={(url) => {
          if (mediaPickerTarget === 'desktop') {
            setSecImageUrl(url);
          } else if (mediaPickerTarget === 'mobile') {
            setSecMobileImageUrl(url);
          }
        }}
        onClose={() => setMediaPickerTarget(null)}
      />
    </>
  );
}
