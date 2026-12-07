import React, { useState } from 'react';
import { Globe, Store, Save, Loader2, CheckCircle2, XCircle, Info } from 'lucide-react';
import { apiService } from '../../shared/services/api';

interface RegistrationControlCardProps {
  globalConfig: any;
  setGlobalConfig: (cfg: any) => void;
  flashMessage?: (msg: string, isError?: boolean) => void;
  loadAllData?: () => void;
}

const DEFAULT_OFFLINE_INFO =
  'ত্রিশাল সরকারি নজরুল একাডেমি অ্যালামনাই বুথ / নির্ধারিত প্রতিনিধির মাধ্যমে সরাসরি অফলাইনে নিবন্ধন সম্পন্ন করতে পারবেন।';

export const RegistrationControlCard: React.FC<RegistrationControlCardProps> = ({
  globalConfig,
  setGlobalConfig,
  flashMessage,
  loadAllData,
}) => {
  const [savingToggle, setSavingToggle] = useState<string | null>(null);
  const [savingInfo, setSavingInfo] = useState(false);

  const isOnlineOpen = globalConfig?.registrationOpen !== false;
  const isOfflineOpen = globalConfig?.offlineRegistrationOpen !== false;

  const handleToggle = async (field: 'registrationOpen' | 'offlineRegistrationOpen', nextValue: boolean) => {
    const prevConfig = globalConfig;
    const updatedConfig = { ...globalConfig, [field]: nextValue };
    setGlobalConfig(updatedConfig);
    setSavingToggle(field);

    try {
      const saved = await apiService.updateGlobalConfig(updatedConfig);
      if (saved) {
        setGlobalConfig(saved);
      }
      const msg =
        field === 'registrationOpen'
          ? nextValue
            ? 'অনলাইন নিবন্ধন ফর্ম চালু করা হয়েছে'
            : 'অনলাইন নিবন্ধন ফর্ম বন্ধ করা হয়েছে'
          : nextValue
          ? 'অফলাইন নিবন্ধন চলমান হিসেবে সেট করা হয়েছে'
          : 'অফলাইন নিবন্ধন বন্ধ হিসেবে সেট করা হয়েছে';
      flashMessage?.(msg);
      loadAllData?.();
    } catch (err: any) {
      setGlobalConfig(prevConfig);
      flashMessage?.(err?.message || 'সেটিংস আপডেট করতে সমস্যা হয়েছে', true);
    } finally {
      setSavingToggle(null);
    }
  };

  const handleSaveOfflineInfo = async () => {
    setSavingInfo(true);
    try {
      const saved = await apiService.updateGlobalConfig(globalConfig);
      if (saved) setGlobalConfig(saved);
      flashMessage?.('অফলাইন নিবন্ধনের নির্দেশনা সংরক্ষিত হয়েছে');
      loadAllData?.();
    } catch (err: any) {
      flashMessage?.(err?.message || 'সংরক্ষণ করতে সমস্যা হয়েছে', true);
    } finally {
      setSavingInfo(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-600" />
            <span>নিবন্ধন কার্যক্রম নিয়ন্ত্রণ (অনলাইন ও অফলাইন)</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            ওয়েবসাইটের অনলাইন নিবন্ধন চালু/বন্ধ করুন এবং অফলাইন নিবন্ধন চলমান আছে কিনা তা নির্ধারণ করুন
          </p>
        </div>

        {/* Live Status Summary Pill */}
        <div className="shrink-0">
          {isOnlineOpen ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              অনলাইন নিবন্ধন চালু
            </span>
          ) : isOfflineOpen ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              অনলাইন বন্ধ • অফলাইন চলমান
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              সকল নিবন্ধন বন্ধ
            </span>
          )}
        </div>
      </div>

      {/* Toggle Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Online Registration Toggle */}
        <div
          className={`p-5 rounded-2xl border-2 transition-all ${
            isOnlineOpen
              ? 'border-emerald-200 bg-emerald-50/40'
              : 'border-red-200 bg-red-50/40'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Globe className={`w-4 h-4 ${isOnlineOpen ? 'text-emerald-600' : 'text-red-600'}`} />
                <span className="text-sm font-bold text-slate-900">অনলাইন নিবন্ধন ফর্ম</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                এটি বন্ধ করলে ওয়েবসাইটের <code className="bg-white/80 px-1 rounded text-[11px]">/register</code> পেজে ফর্মের বদলে নিবন্ধন বন্ধের নোটিশ দেখাবে।
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isOnlineOpen}
              disabled={savingToggle === 'registrationOpen'}
              onClick={() => handleToggle('registrationOpen', !isOnlineOpen)}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-60 ${
                isOnlineOpen ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  isOnlineOpen ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">বর্তমান অবস্থা:</span>
            {savingToggle === 'registrationOpen' ? (
              <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> আপডেট হচ্ছে...
              </span>
            ) : isOnlineOpen ? (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> চালু আছে (ON)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-bold text-red-700">
                <XCircle className="w-3.5 h-3.5" /> বন্ধ রয়েছে (OFF)
              </span>
            )}
          </div>
        </div>

        {/* 2. Offline Registration Running Toggle */}
        <div
          className={`p-5 rounded-2xl border-2 transition-all ${
            isOfflineOpen
              ? 'border-emerald-200 bg-emerald-50/40'
              : 'border-slate-200 bg-slate-50/60'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Store className={`w-4 h-4 ${isOfflineOpen ? 'text-emerald-600' : 'text-slate-500'}`} />
                <span className="text-sm font-bold text-slate-900">অফলাইন নিবন্ধন কি চলমান?</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                অনলাইন নিবন্ধন বন্ধ থাকলে ভিজিটরদের জানানো হবে যে অফলাইন নিবন্ধন এখনো চলমান রয়েছে নাকি সেটিও বন্ধ।
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isOfflineOpen}
              disabled={savingToggle === 'offlineRegistrationOpen'}
              onClick={() => handleToggle('offlineRegistrationOpen', !isOfflineOpen)}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-60 ${
                isOfflineOpen ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  isOfflineOpen ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">অফলাইন অবস্থা:</span>
            {savingToggle === 'offlineRegistrationOpen' ? (
              <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> আপডেট হচ্ছে...
              </span>
            ) : isOfflineOpen ? (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> চলমান আছে (Running)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                <XCircle className="w-3.5 h-3.5" /> বন্ধ রয়েছে (Closed)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Offline Registration Instructions / Message */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <label className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
            <Info className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>অফলাইন নিবন্ধনের নির্দেশনা / ঠিকানা (ভিজিটরদের জন্য বার্তা)</span>
          </label>
        </div>
        <textarea
          rows={2}
          value={globalConfig?.offlineRegistrationInfo ?? DEFAULT_OFFLINE_INFO}
          onChange={(e) => setGlobalConfig({ ...globalConfig, offlineRegistrationInfo: e.target.value })}
          placeholder={DEFAULT_OFFLINE_INFO}
          className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            অনলাইন নিবন্ধন বন্ধ অবস্থায় থাকলে ওয়েবসাইটের নিবন্ধন পেজে এই নির্দেশনাটি সুন্দরভাবে প্রদর্শিত হবে।
          </p>
          <button
            type="button"
            disabled={savingInfo}
            onClick={handleSaveOfflineInfo}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#00732A] hover:bg-[#005c21] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 shrink-0"
          >
            {savingInfo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savingInfo ? 'সংরক্ষণ হচ্ছে...' : 'নির্দেশনা সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
