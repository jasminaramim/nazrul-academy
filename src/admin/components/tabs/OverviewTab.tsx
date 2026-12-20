import React, { useState } from 'react';
import { apiService } from '../../../shared/services/api';
import { toBengaliNumber, formatTaka, formatDateBengali } from '../../../shared/utils/formatters';
import { GlobalConfig, HeroSlide, TeacherMessage, StatsData, CustomStatItem, Student, FinanceSummary, FinanceTransaction, Notice, ScheduleItem, CulturalItem, Donor, GalleryItem, MagazineArticle, AdminInfo } from '../../../shared/types';
import { BdtIcon } from '../../../shared/components/BdtIcon';
import { ImageUploader } from '../../../shared/components/ImageUploader';

import { Users, UserCheck, Sliders, Bell, Settings, IdCard, Loader2 } from 'lucide-react';
import { useIdCardExporter } from '../BulkIdCardExporter';

interface OverviewTabProps {
  heroSlides: any;
  statsData: any;
  students: any;
  finance: any;
  globalFinance: any;
  notices: any;
  setActiveTab: any;
  reunions?: any;
  globalConfig?: any;
  flashMessage?: any;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ heroSlides, statsData, students, finance, globalFinance, notices, setActiveTab, reunions, globalConfig, flashMessage }) => {
  const [selectedReunionId, setSelectedReunionId] = React.useState<string>('');
  const [activeFinance, setActiveFinance] = React.useState<any>(null);
  const { isBulkExporting, handleBulkDownloadCards, exporterOverlay } = useIdCardExporter({
    globalConfig,
    flashMessage,
  });

  React.useEffect(() => {
    const fetchFinance = async () => {
      if (selectedReunionId) {
        try {
          const data = await apiService.getFinance(selectedReunionId);
          setActiveFinance(data);
        } catch (err) {
          console.error(err);
        }
      } else {
        setActiveFinance(null); // Show global if none selected
      }
    };
    fetchFinance();
  }, [selectedReunionId]);


  React.useEffect(() => {
    if (!selectedReunionId && reunions?.length > 0) {
      const active = reunions.find((r: any) => r.isActive);
      if (active) setSelectedReunionId(active.id);
    }
  }, [reunions]);

  const filteredStudents = selectedReunionId
    ? students.filter((s: any) => s.reunionId === selectedReunionId)
    : students;

  const approvedStudents = filteredStudents.filter(
    (s: any) => s.status === 'approved' || (!s.status && s.status !== 'pending' && s.status !== 'rejected')
  );
  const pendingCount = filteredStudents.filter((s: any) => s.status === 'pending').length;

  const registrationIncome = approvedStudents.reduce((sum: number, s: any) => sum + (Number(s.registrationFee) || 0), 0);

  return (
    <>
      
            <div className="space-y-6">
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-800">ইভেন্ট নির্বাচন করুন</h2>
          <p className="text-xs text-slate-500 mt-0.5">নিবন্ধিত শিক্ষার্থী এবং নিবন্ধন থেকে আয় ফিল্টার করুন</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleBulkDownloadCards(approvedStudents)}
            disabled={isBulkExporting || approvedStudents.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            title="একটি ফোল্ডারে সকল শিক্ষার্থীর ছবি-সহ আইডি কার্ড ডাউনলোড করুন"
          >
            {isBulkExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <IdCard className="w-4 h-4" />
            )}
            <span>সকল আইডি কার্ড ডাউনলোড ({toBengaliNumber(approvedStudents.length)} জন)</span>
          </button>

          <select
            value={selectedReunionId}
            onChange={(e) => setSelectedReunionId(e.target.value)}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-[#00732A] focus:ring-2 focus:ring-[#00732A]/20 transition-all min-w-[230px]"
          >
            <option value="">সকল ইভেন্ট (Global)</option>
            {reunions?.map((r: any) => (
              <option key={r.id} value={r.id}>{r.title} ({r.year})</option>
            ))}
          </select>
        </div>
      </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                <div className="bg-white p-7 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-emerald-100 hover:-translate-y-1 transition-all duration-300 min-h-[150px] flex flex-col justify-center relative overflow-hidden group">
                  <span className="text-[13px] text-slate-500 font-bold mb-1 relative z-10">অনুমোদিত শিক্ষার্থী</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-3xl font-extrabold text-[#00732A]">
                      {toBengaliNumber(approvedStudents.length)}
                    </span>
                    <Users className="w-8 h-8 text-emerald-600 opacity-80 group-hover:scale-110 transition-transform" />
                  </div>
                  {pendingCount > 0 && (
                    <span className="text-[11px] text-amber-600 font-semibold mt-1">
                      অপেক্ষমান: {toBengaliNumber(pendingCount)} জন
                    </span>
                  )}
                </div>



                {(() => {
                  let manualRegIncome = 0;
                  let manualDonationIncome = 0;
                  let manualOtherIncome = 0;
                  let totalDonationSoFar = 0;
                  let grandTotalIncome = 0;
                  let grandTotalExpense = 0;
                  let grandBalance = 0;
                  let totalRegIncome = 0;
                  let onlineRegIncome = 0;

                  if (selectedReunionId && activeFinance) {
                    let donExp = 0;
                    let regExp = 0;
                    let othExp = 0;

                    if (activeFinance.transactions) {
                      activeFinance.transactions.forEach((t: any) => {
                        if (t.type === 'income') {
                          if (t.source === 'Registration' || t.source === 'Donation') return; // Handled by verified breakdown

                          const isReg = t.fundSource === 'registration' || 
                                        /নিবন্ধন|registration/i.test(t.category || '') ||
                                        /নিবন্ধন|registration/i.test(t.title || '');
                          const isDon = t.fundSource === 'donation' || 
                                        /অনুদান|donation/i.test(t.category || '') ||
                                        /অনুদান|donation/i.test(t.title || '');

                          if (isReg) manualRegIncome += Number(t.amount || 0);
                          else if (isDon) manualDonationIncome += Number(t.amount || 0);
                          else manualOtherIncome += Number(t.amount || 0);
                        }
                        if (t.type === 'expense') {
                          if (t.fundSource === 'donation') donExp += Number(t.amount);
                          else if (t.fundSource === 'registration') regExp += Number(t.amount);
                          else othExp += Number(t.amount);
                        }
                      });
                    }

                    onlineRegIncome = activeFinance.breakdown?.onlineRegistrationFees !== undefined
                      ? Number(activeFinance.breakdown?.onlineRegistrationFees)
                      : (Number(activeFinance.breakdown?.registrationFees) || 0);

                    totalRegIncome = activeFinance.breakdown?.manualRegistrationFees !== undefined
                      ? Number(activeFinance.breakdown?.registrationFees || 0)
                      : (onlineRegIncome + manualRegIncome);

                    totalDonationSoFar = (activeFinance.globalTotalDonationIncome || activeFinance.totalDonationIncome || activeFinance.breakdown?.donations || 0);
                    grandTotalIncome = totalRegIncome + totalDonationSoFar + manualOtherIncome;
                    grandTotalExpense = regExp + donExp + othExp;
                    grandBalance = grandTotalIncome - grandTotalExpense;
                  } else {
                    onlineRegIncome = globalFinance?.totalOnlineRegistrationIncome || globalFinance?.totalRegistrationIncome || 0;
                    manualRegIncome = globalFinance?.totalManualRegistrationIncome || 0;
                    totalRegIncome = globalFinance?.totalRegistrationIncome || (onlineRegIncome + manualRegIncome);
                    totalDonationSoFar = globalFinance?.globalTotalDonationIncome || globalFinance?.totalDonationIncome || 0;
                    grandTotalIncome = globalFinance?.grandTotalIncome || (totalRegIncome + totalDonationSoFar);
                    grandTotalExpense = globalFinance?.grandTotalExpense || 0;
                    grandBalance = grandTotalIncome - grandTotalExpense;
                  }

                  return (
                    <>
                      <div className="bg-white p-7 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-emerald-100 hover:-translate-y-1 transition-all duration-300 min-h-[150px] flex flex-col justify-center relative overflow-hidden group">
                        <span className="text-[13px] text-slate-500 font-bold mb-1 relative z-10">নিবন্ধন থেকে আয়</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-2xl font-extrabold text-blue-600">
                            {formatTaka(totalRegIncome)}
                          </span>
                          <BdtIcon className="w-8 h-8 text-blue-600 opacity-80 group-hover:scale-110 transition-transform" />
                        </div>
                        <span className="text-[10px] text-blue-600/70 font-medium mt-1">
                          অনলাইন: {formatTaka(onlineRegIncome)} + ভাউচার: {formatTaka(manualRegIncome)}
                        </span>
                      </div>

                      <div className="bg-white p-7 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-emerald-100 hover:-translate-y-1 transition-all duration-300 min-h-[150px] flex flex-col justify-center relative overflow-hidden group">
                        <span className="text-[13px] text-slate-500 font-bold mb-1 relative z-10">মোট অনুদান (এ যাবৎ)</span>
                        <div className="flex items-baseline justify-between mt-2">
                          <span className="text-2xl font-extrabold text-[#00732A]">
                            {formatTaka(totalDonationSoFar)}
                          </span>
                          <BdtIcon className="w-8 h-8 text-emerald-600 opacity-80 group-hover:scale-110 transition-transform" />
                        </div>
                        <span className="absolute bottom-3 right-7 text-[10px] text-emerald-600/70">খরচ সহ মোট প্রাপ্তি</span>
                      </div>

                      <div className="bg-white p-7 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-blue-100 hover:-translate-y-1 transition-all duration-300 min-h-[150px] flex flex-col justify-center relative overflow-hidden group">
                        <span className="text-[13px] text-slate-500 font-bold mb-1 relative z-10">সর্বমোট আয়</span>
                        <div className="flex items-baseline justify-between mt-2">
                          <span className="text-2xl font-extrabold text-blue-600">
                            {formatTaka(grandTotalIncome)}
                          </span>
                          <BdtIcon className="w-8 h-8 text-blue-600 opacity-80 group-hover:scale-110 transition-transform" />
                        </div>
                        <span className="absolute bottom-3 right-7 text-[10px] text-blue-500/70">নিবন্ধন + অনুদান</span>
                      </div>

                      <div className="bg-white p-7 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-rose-100 hover:-translate-y-1 transition-all duration-300 min-h-[150px] flex flex-col justify-center relative overflow-hidden group">
                        <span className="text-[13px] text-slate-500 font-bold mb-1 relative z-10">মোট ব্যয়</span>
                        <div className="flex items-baseline justify-between mt-2">
                          <span className="text-2xl font-extrabold text-[#CA0000]">
                            {formatTaka(grandTotalExpense)}
                          </span>
                          <BdtIcon className="w-8 h-8 text-[#CA0000] opacity-80 group-hover:scale-110 transition-transform" />
                        </div>
                      </div>

                      <div className="bg-white p-7 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-amber-100 hover:-translate-y-1 transition-all duration-300 min-h-[150px] flex flex-col justify-center relative overflow-hidden group">
                        <span className="text-[13px] text-slate-500 font-bold mb-1 relative z-10">উদ্বৃত্ত</span>
                        <div className="flex items-baseline justify-between mt-2">
                          <span className={`text-2xl font-extrabold ${grandBalance >= 0 ? 'text-amber-600' : 'text-[#CA0000]'}`}>
                            {formatTaka(grandBalance)}
                          </span>
                          <BdtIcon className={`w-5 h-5 ${grandBalance >= 0 ? 'text-amber-600' : 'text-[#CA0000]'}`} />
                        </div>
                        <span className="absolute bottom-3 right-7 text-[10px] text-slate-400">সর্বমোট আয় − ব্যয়</span>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Quick Jump Grid */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                <h3 className="text-sm font-bold text-slate-900 mb-4">দ্রুত কন্টেন্ট সম্পাদনা</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    onClick={() => setActiveTab('hero')}
                    className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-[#00732A] text-left transition-all"
                  >
                    <Sliders className="w-5 h-5 text-[#00732A] mb-2" />
                    <span className="text-xs font-bold text-slate-800 block">হিরো ব্যানার</span>
                    <span className="text-[11px] text-slate-400">{toBengaliNumber(heroSlides.length)} টি স্লাইড</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('notices')}
                    className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-[#00732A] text-left transition-all"
                  >
                    <Bell className="w-5 h-5 text-[#CA0000] mb-2" />
                    <span className="text-xs font-bold text-slate-800 block">নোটিশ বোর্ড</span>
                    <span className="text-[11px] text-slate-400">{toBengaliNumber(notices.length)} টি নোটিশ</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('students')}
                    className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-[#00732A] text-left transition-all"
                  >
                    <Users className="w-5 h-5 text-amber-600 mb-2" />
                    <span className="text-xs font-bold text-slate-800 block">ছাত্র-ছাত্রী ডিরেক্টরি</span>
                    <span className="text-[11px] text-slate-400">{toBengaliNumber(students.length)} জন নিবন্ধিত</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('settings')}
                    className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-[#00732A] text-left transition-all"
                  >
                    <Settings className="w-5 h-5 text-slate-700 mb-2" />
                    <span className="text-xs font-bold text-slate-800 block">সাইট ও ডাটাবেজ</span>
                    <span className="text-[11px] text-slate-400">কনফিগারেশন</span>
                  </button>
                </div>
              </div>

              {/* Recent registered students preview table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex justify-between items-center">
                  <h3 className="text-sm font-bold text-slate-900">সর্বশেষ নিবন্ধিত শিক্ষার্থী</h3>
                  <button
                    onClick={() => setActiveTab('students')}
                    className="text-xs font-bold text-[#00732A] hover:underline"
                  >
                    সকল দেখুন →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">শিক্ষার্থী</th>
                        <th className="px-4 py-3">ব্যাচ</th>
                        <th className="px-4 py-3">রক্তের গ্রুপ</th>
                        <th className="px-4 py-3">অবস্থান</th>
                        <th className="px-4 py-3">মোবাইল</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.slice(0, 5).map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 flex items-center gap-2">
                            <img src={s.image} alt={s.name} className="w-7 h-7 rounded-full object-cover" />
                            <span className="font-bold text-slate-900">{s.name}</span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#CA0000]">{s.batch}</td>
                          <td className="px-4 py-3 font-bold">{s.bloodGroup}</td>
                          <td className="px-4 py-3 text-slate-600">{s.location}</td>
                          <td className="px-4 py-3 font-mono">{s.phone || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            {exporterOverlay}
    </>
  );
};
