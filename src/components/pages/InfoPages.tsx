import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Landmark,
  Loader2,
  LogOut,
  Megaphone,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { extractFriendlyErrorMessage } from '../../lib/firebase';
import {
  fetchAnnouncements,
  fetchChannelSettings,
  updateOwnFbrRecord,
  updateOwnProfile,
  validateMobileInput,
  validateUsernameInput,
} from '../../lib/firestoreService';
import {
  AppRoute,
  DEFAULT_WHATSAPP_CHANNEL_URL,
  formatDateTime,
  formatShortDate,
  getPlanDisplayName,
  VALIDATION,
  type Announcement,
  type AnnouncementCategory,
  type ChannelSettings,
  type FilerStatus,
  type UserProfile,
} from '../../lib/types';
import { WhatsAppIcon } from '../WhatsAppIcon';

/* -------------------------------------------------------------------------- */
/* FBR Tax & Regulatory Compliance Page                                       */
/* -------------------------------------------------------------------------- */
export function FbrPage({
  profile,
  onNotify,
}: {
  profile: UserProfile;
  onNotify: (msg: string) => void;
}) {
  const [taxReference, setTaxReference] = useState(profile.taxReference);
  const [filerStatus, setFilerStatus] = useState<FilerStatus>(profile.filerStatus);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setTaxReference(profile.taxReference);
    setFilerStatus(profile.filerStatus);
  }, [profile.taxReference, profile.filerStatus]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      await updateOwnFbrRecord({
        uid: profile.uid,
        taxReference,
        filerStatus,
      });
      setSavedMsg('Personal compliance record saved to your private profile.');
      onNotify('FBR compliance note updated.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#52655d]">
          Tax Readiness &amp; Official Portal Information
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">FBR Compliance Information</h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#0d2b20]">
                Independent Portal Notice
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#4e5f57] leading-relaxed">
                Sajid Trading is <strong>not affiliated with or endorsed by</strong> the Federal
                Board of Revenue (FBR). Always verify Active Taxpayer List (ATL) status and file
                returns directly through official government websites.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ebe3d1] space-y-3 text-xs sm:text-sm text-[#394b43]">
            <p className="font-bold text-[#0d2b20]">Official Verification Resources</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="https://www.fbr.gov.pk"
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-4 rounded-xl border border-[#d6cbb3] bg-white hover:bg-[#f5efe2] text-[#0f3d2e] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                Official FBR Portal (fbr.gov.pk)
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://iris.fbr.gov.pk"
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-4 rounded-xl border border-[#d6cbb3] bg-white hover:bg-[#f5efe2] text-[#0f3d2e] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                FBR IRIS Portal (iris.fbr.gov.pk)
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ebe3d1] space-y-2 text-xs text-[#54635c] leading-relaxed">
            <p className="font-bold text-[#0d2b20]">Before launching any real payment product</p>
            <p>1. Register your legal business entity and obtain applicable NTN / tax registration.</p>
            <p>2. Obtain required regulatory authorization for any stored-value or financial service.</p>
            <p>3. Integrate a licensed local or international payment gateway with KYC/AML checks.</p>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0d2b20]">Personal Record (Optional)</h2>
          <p className="text-xs text-[#617069]">
            Stored privately in your Firestore profile (owner &amp; admin only). Not submitted to
            FBR.
          </p>

          <div>
            <label htmlFor="filer-status" className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Self-Recorded Filer Status
            </label>
            <select
              id="filer-status"
              value={filerStatus}
              onChange={(e) => setFilerStatus(e.target.value as FilerStatus)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#d6cbb3] text-sm text-[#182c24] focus:border-[#0f3d2e] outline-none"
            >
              <option value="unrecorded">Not recorded</option>
              <option value="filer">Active Filer (self-declared)</option>
              <option value="non_filer">Non-Filer (self-declared)</option>
            </select>
          </div>

          <div>
            <label htmlFor="ntn-ref" className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Optional Reference / Demo NTN
            </label>
            <input
              id="ntn-ref"
              type="text"
              maxLength={VALIDATION.TAX_REF_MAX}
              value={taxReference}
              onChange={(e) => setTaxReference(e.target.value)}
              placeholder="e.g. DEMO-NTN-0001"
              className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#d6cbb3] text-sm text-[#182c24] tabular-nums-mono placeholder:text-[#909a95] focus:border-[#0f3d2e] outline-none"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
              {errorMsg}
            </p>
          )}
          {savedMsg && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              {savedMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] rounded-xl bg-[#0f3d2e] hover:bg-[#15523e] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Private Record
          </button>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* App Install Guide Page                                                     */
/* -------------------------------------------------------------------------- */
export function AppGuidePage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#52655d]">
          Responsive Mobile-First Web Application
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">Add App to Your Device</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <article className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-3">
          <span className="w-11 h-11 rounded-2xl bg-slate-800 text-white flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </span>
          <h2 className="text-base font-bold text-[#0d2b20]">Android (Chrome)</h2>
          <ol className="text-xs text-[#4e5f57] space-y-2 leading-relaxed list-decimal list-inside">
            <li>Open this portal URL in Google Chrome.</li>
            <li>Tap the three-dot menu icon in the top-right corner.</li>
            <li>Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
            <li>Confirm to place a full-screen shortcut on your home screen.</li>
          </ol>
        </article>

        <article className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-3">
          <span className="w-11 h-11 rounded-2xl bg-sky-700 text-white flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </span>
          <h2 className="text-base font-bold text-[#0d2b20]">iPhone &amp; iPad (Safari)</h2>
          <ol className="text-xs text-[#4e5f57] space-y-2 leading-relaxed list-decimal list-inside">
            <li>Open this portal URL in Safari.</li>
            <li>Tap the <strong>Share</strong> icon in the bottom navigation bar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong> to save the Sajid Trading icon.</li>
          </ol>
        </article>

        <article className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-3">
          <span className="w-11 h-11 rounded-2xl bg-[#0f3d2e] text-[#f6e09c] flex items-center justify-center">
            <Monitor className="w-5 h-5" />
          </span>
          <h2 className="text-base font-bold text-[#0d2b20]">Desktop (Chrome / Edge)</h2>
          <ol className="text-xs text-[#4e5f57] space-y-2 leading-relaxed list-decimal list-inside">
            <li>Open the app in Chrome, Edge, or Brave.</li>
            <li>Bookmark the page or choose <strong>Save and share &gt; Create shortcut</strong>.</li>
            <li>Enjoy the full multi-column desktop sidebar layout automatically.</li>
          </ol>
        </article>
      </div>

      <div className="rounded-3xl bg-[#f1ebdc] border border-[#dfd5be] p-5 text-xs text-[#41534b] leading-relaxed">
        No third-party APK download is hosted here. Always access the web app over HTTPS to keep
        your Firebase Authentication session encrypted.
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Official Channel (Announcements Feed)                                      */
/* -------------------------------------------------------------------------- */
export function ChannelPage({
  isAdmin,
  onNavigate,
  onOpenAdminChannel,
  onNotify,
}: {
  isAdmin: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenAdminChannel?: () => void;
  onNotify?: (msg: string) => void;
}) {
  const [items, setItems] = useState<Announcement[]>([]);
  const [channelSettings, setChannelSettings] = useState<ChannelSettings | null>(null);
  const [filter, setFilter] = useState<'all' | AnnouncementCategory>('all');
  const [loading, setLoading] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [data, settings] = await Promise.all([
        fetchAnnouncements(false),
        fetchChannelSettings(),
      ]);
      setItems(data);
      setChannelSettings(settings);
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter);

  const resolvedChannelUrl =
    channelSettings !== null ? channelSettings.whatsappChannelUrl : DEFAULT_WHATSAPP_CHANNEL_URL;
  const safeChannelUrl =
    resolvedChannelUrl && VALIDATION.WHATSAPP_URL_PATTERN.test(resolvedChannelUrl)
      ? resolvedChannelUrl
      : '';
  const safeSupportUrl =
    channelSettings?.whatsappSupportUrl &&
    VALIDATION.WHATSAPP_URL_PATTERN.test(channelSettings.whatsappSupportUrl)
      ? channelSettings.whatsappSupportUrl
      : '';

  const channelName = channelSettings?.channelName || 'Sajid Trading Official Channel';
  const channelDesc =
    channelSettings?.channelDescription ||
    'Join our verified WhatsApp Channel for official announcements, maintenance windows, and transparent platform updates.';

  const handleCopyLink = async () => {
    if (!safeChannelUrl) return;
    try {
      await navigator.clipboard.writeText(safeChannelUrl);
      setCopiedUrl(true);
      onNotify?.('WhatsApp Channel link copied.');
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      onNotify?.(safeChannelUrl);
    }
  };

  const openAdminSetup = () => {
    if (onOpenAdminChannel) {
      onOpenAdminChannel();
    } else {
      onNavigate(AppRoute.ADMIN);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#52655d]">
            WhatsApp Channel &amp; Official Updates
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">Official Channel</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadFeed()}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#d6cbb3] bg-[#fcfaf4] text-xs font-semibold text-[#182c24] hover:bg-[#f2ece0] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={openAdminSetup}
              className="min-h-[40px] px-4 rounded-xl bg-[#0f3d2e] text-white text-xs font-semibold hover:bg-[#15523e] cursor-pointer"
            >
              Manage Channel
            </button>
          )}
        </div>
      </div>

      {/* Official WhatsApp Channel Hero Card */}
      <section
        aria-label="Official WhatsApp Channel"
        className="rounded-3xl bg-gradient-to-br from-[#0e5a2f] via-[#12743b] to-[#0a4523] text-white p-6 sm:p-7 shadow-[0_18px_38px_-20px_rgba(10,69,35,0.65)]"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0">
            <span className="w-14 h-14 rounded-2xl bg-[#25D366] text-[#062914] flex items-center justify-center shrink-0 shadow-md">
              <WhatsAppIcon className="w-8 h-8" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-[#bdf5cf]">
                WhatsApp · {safeChannelUrl ? 'Active Link' : 'Pending Link Setup'}
              </p>
              <h2 className="text-xl font-bold tracking-tight text-white">{channelName}</h2>
              <p className="text-xs sm:text-sm text-[#dff8e7] leading-relaxed max-w-xl">
                {channelDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {safeChannelUrl ? (
              <>
                <a
                  href={safeChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-5 rounded-xl bg-[#25D366] hover:bg-[#2be06f] text-[#052512] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shadow-sm"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  Join WhatsApp Channel
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="min-h-[46px] px-4 rounded-xl border border-white/25 bg-white/10 hover:bg-white/18 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedUrl ? 'Copied' : 'Copy Link'}
                </button>
              </>
            ) : isAdmin ? (
              <button
                type="button"
                onClick={openAdminSetup}
                className="min-h-[46px] px-5 rounded-xl bg-[#f2d27a] hover:brightness-105 text-[#08241b] text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4" />
                Add Your WhatsApp Link
              </button>
            ) : (
              <span className="text-xs text-[#cdeeda] font-medium">
                Official link will be published by admin soon.
              </span>
            )}
          </div>
        </div>

        {safeSupportUrl && (
          <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#dff8e7]">
            <span>Need account help? Reach official admin support on WhatsApp.</span>
            <a
              href={safeSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-bold text-[#f6e09c] hover:underline whitespace-nowrap"
            >
              Message Admin on WhatsApp
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        <p className="mt-4 pt-3 border-t border-white/12 text-[11px] text-[#bfead0]">
          Safety reminder: This portal is in DEMO mode. Never share passwords or OTPs, and never
          send real bank or mobile wallet transfers through WhatsApp.
        </p>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <h2 className="text-base font-bold text-[#0d2b20]">In-App Announcements</h2>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#eee7d6] w-fit max-w-full overflow-x-auto">
          {(['all', 'compliance', 'platform', 'security', 'update'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-[#fcfaf4] text-[#0f3d2e] shadow-sm'
                  : 'text-[#54635c] hover:text-[#0d2b20]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-3">
              <div className="h-4 w-56 rounded bg-[#ebe3d1]" />
              <div className="h-3 w-full rounded bg-[#f1ebdc]" />
              <div className="h-3 w-2/3 rounded bg-[#f1ebdc]" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] px-6 py-12 text-center">
          <Megaphone className="w-8 h-8 text-[#9aa49f] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#182c24]">No channel announcements yet</p>
          <p className="mt-1 text-xs text-[#617069]">
            Official platform and regulatory updates published by admins will show here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((ann) => (
            <article
              key={ann.id}
              className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-5 sm:p-6 space-y-2.5"
            >
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#54635c]">
                <span className="font-semibold text-[#0f3d2e] capitalize">{ann.category}</span>
                <span aria-hidden="true">·</span>
                <span>{ann.authorName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums-mono">{formatDateTime(ann.createdAt)}</span>
              </div>
              <h2 className="text-lg font-bold text-[#0d2b20]">{ann.title}</h2>
              <p className="text-sm text-[#394b43] leading-relaxed whitespace-pre-line">
                {ann.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Account Profile Page                                                       */
/* -------------------------------------------------------------------------- */
export function ProfilePage({
  profile,
  isAdmin,
  emailVerified,
  onRequestLogout,
  onNotify,
}: {
  profile: UserProfile;
  isAdmin: boolean;
  emailVerified: boolean;
  onRequestLogout: () => void;
  onNotify: (msg: string) => void;
}) {
  const [username, setUsername] = useState(profile.username);
  const [mobile, setMobile] = useState(profile.mobile);
  const [saving, setSaving] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setUsername(profile.username);
    setMobile(profile.mobile);
  }, [profile.username, profile.mobile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedMsg(null);

    const uErr = validateUsernameInput(username);
    if (uErr) {
      setErrorMsg(uErr);
      return;
    }
    const mErr = validateMobileInput(mobile);
    if (mErr) {
      setErrorMsg(mErr);
      return;
    }
    if (username.trim() === profile.username && mobile.trim() === profile.mobile) {
      setSavedMsg('No changes to save.');
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile({
        uid: profile.uid,
        username,
        mobile,
        hasTeamLink: Boolean(profile.referredByCode),
      });
      setSavedMsg('Profile updated in Firestore.');
      onNotify('Profile saved.');
    } catch (err) {
      setErrorMsg(extractFriendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(profile.uid);
      setCopiedUid(true);
      onNotify('Account UID copied.');
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      onNotify(profile.uid);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#52655d]">
          Private Firestore Profile · Protected by Security Rules
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0d2b20]">Account Profile</h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0d2b20]">Personal Details</h2>

          <div>
            <label htmlFor="profile-username" className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Username
            </label>
            <input
              id="profile-username"
              type="text"
              maxLength={VALIDATION.USERNAME_MAX}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#d6cbb3] text-sm text-[#182c24] focus:border-[#0f3d2e] outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-mobile" className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Mobile Number
            </label>
            <input
              id="profile-mobile"
              type="tel"
              maxLength={VALIDATION.MOBILE_MAX}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#d6cbb3] text-sm text-[#182c24] focus:border-[#0f3d2e] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#182c24] mb-1.5">
              Email Address (verified via Firebase Auth)
            </label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#f1ebdc] border border-[#dfd5be] text-sm text-[#54635c] cursor-not-allowed"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
          {savedMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{savedMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-6 rounded-xl bg-[#0f3d2e] hover:bg-[#15523e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Changes
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-[#fcfaf4] border border-[#e3dac4] p-6 space-y-3.5 text-xs">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0d2b20]">
              <ShieldCheck className="w-4 h-4 text-[#0f3d2e]" />
              Account Metadata
            </div>
            <dl className="divide-y divide-[#ebe3d1]">
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#617069]">Role</dt>
                <dd className="font-semibold text-[#0d2b20]">
                  {isAdmin ? 'Authorized Admin' : 'Standard Member'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#617069]">Email Verification</dt>
                <dd className="font-semibold text-emerald-700">
                  {emailVerified ? 'Verified' : 'Pending'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#617069]">Sandbox Plan</dt>
                <dd className="font-semibold text-[#182c24]">
                  {getPlanDisplayName(profile.demoPlanId)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#617069]">Invite Code</dt>
                <dd className="font-semibold text-[#182c24] tabular-nums-mono">
                  {profile.inviteCode}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#617069]">Created</dt>
                <dd className="font-medium text-[#182c24] tabular-nums-mono">
                  {formatShortDate(profile.createdAt)}
                </dd>
              </div>
              <div className="py-2.5 space-y-1.5">
                <dt className="text-[#617069]">Firebase UID</dt>
                <dd className="flex items-center justify-between gap-2">
                  <span className="tabular-nums-mono text-[11px] text-[#394b43] truncate">
                    {profile.uid}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUid()}
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#d6cbb3] text-[11px] font-semibold text-[#0f3d2e] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedUid ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedUid ? 'Copied' : 'Copy'}
                  </button>
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={onRequestLogout}
            className="w-full min-h-[48px] rounded-2xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out of Account
          </button>
        </div>
      </div>
    </div>
  );
}
