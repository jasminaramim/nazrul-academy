import React, { useState, useRef, useEffect } from 'react';
import * as htmlToImage from 'html-to-image';
import JSZip from 'jszip';
import { Loader2 } from 'lucide-react';
import { GlobalConfig, Student } from '../../shared/types';
import { StudentCardTemplate } from './StudentCardTemplate';
import {
  buildPreloadedCardConfig,
  buildUniqueCardFilename,
  createInitialsAvatarDataUrl,
  dataUrlToUint8Array,
  imageUrlToDataUrl,
  isApprovedStudent,
  waitForCardReady,
} from '../utils/idCardExporter';

interface UseIdCardExporterOptions {
  globalConfig: GlobalConfig | null | undefined;
  flashMessage?: (msg: string, isError?: boolean) => void;
}

interface BulkProgressState {
  current: number;
  total: number;
  studentName: string;
  phase: 'preparing' | 'rendering' | 'zipping';
}

const enToBnNumber = (en: number | string) => {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(en)
    .split('')
    .map((d) => (/\d/.test(d) ? bnDigits[Number(d)] : d))
    .join('');
};

export function useIdCardExporter({ globalConfig, flashMessage }: UseIdCardExporterOptions) {
  const exportCardRef = useRef<HTMLDivElement>(null);
  const cancelBulkRef = useRef(false);
  const mountedRef = useRef(true);

  const [downloadingSingleId, setDownloadingSingleId] = useState<string | null>(null);
  const [exportRenderStudent, setExportRenderStudent] = useState<Student | null>(null);
  const [exportRenderConfig, setExportRenderConfig] = useState<GlobalConfig | null>(null);
  const [isBulkExporting, setIsBulkExporting] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<BulkProgressState | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelBulkRef.current = true;
    };
  }, []);

  const handleDownloadSingleCard = async (student: Student) => {
    if (!globalConfig) {
      flashMessage?.('সাইট কনফিগারেশন এখনো লোড হয়নি। অনুগ্রহ করে অপেক্ষা করুন।', true);
      return;
    }
    if (!student || !student.name) {
      flashMessage?.('শিক্ষার্থীর তথ্য সঠিক নয়।', true);
      return;
    }
    if (isBulkExporting || downloadingSingleId) return;

    setDownloadingSingleId(student.id);
    try {
      const [safeConfig, safeStudentImg] = await Promise.all([
        buildPreloadedCardConfig(globalConfig),
        imageUrlToDataUrl(student.image, createInitialsAvatarDataUrl(student.name)),
      ]);
      if (!mountedRef.current) return;

      setExportRenderConfig(safeConfig);
      setExportRenderStudent({ ...student, image: safeStudentImg });
      await waitForCardReady(() => exportCardRef.current);

      if (!exportCardRef.current) {
        throw new Error('আইডি কার্ড টেমপ্লেট প্রস্তুত হয়নি');
      }

      const dataUrl = await htmlToImage.toJpeg(exportCardRef.current, {
        quality: 0.95,
        pixelRatio: 2,
      });

      const fileName = buildUniqueCardFilename(student, 0);
      const link = document.createElement('a');
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      flashMessage?.(`${student.name}-এর আইডি কার্ড ডাউনলোড হয়েছে`);
    } catch (err: any) {
      flashMessage?.('আইডি কার্ড ডাউনলোড করতে সমস্যা হয়েছে: ' + (err?.message || 'অজানা ত্রুটি'), true);
    } finally {
      if (mountedRef.current) {
        setDownloadingSingleId(null);
        setExportRenderStudent(null);
      }
    }
  };

  const handleBulkDownloadCards = async (studentsList: Student[]) => {
    if (isBulkExporting || downloadingSingleId) return;
    if (!globalConfig) {
      flashMessage?.('সাইট কনফিগারেশন এখনো লোড হয়নি। অনুগ্রহ করে অপেক্ষা করুন।', true);
      return;
    }
    if (!Array.isArray(studentsList) || studentsList.length === 0) {
      flashMessage?.('ডাউনলোড করার মতো কোনো শিক্ষার্থী পাওয়া যায়নি।', true);
      return;
    }

    const approvedList = studentsList.filter(isApprovedStudent);
    if (approvedList.length === 0) {
      flashMessage?.('ডাউনলোড করার মতো কোনো অনুমোদিত শিক্ষার্থী পাওয়া যায়নি।', true);
      return;
    }

    cancelBulkRef.current = false;
    setIsBulkExporting(true);
    setBulkProgress({
      current: 0,
      total: approvedList.length,
      studentName: 'কার্ড টেমপ্লেট ও ছবি প্রস্তুত হচ্ছে...',
      phase: 'preparing',
    });

    try {
      const safeConfig = await buildPreloadedCardConfig(globalConfig);
      if (!mountedRef.current || cancelBulkRef.current) return;
      setExportRenderConfig(safeConfig);

      const zip = new JSZip();
      // Save ALL ID cards directly inside ONE single folder: ID_Cards/
      const folder = zip.folder('ID_Cards') || zip;
      const usedFileNames = new Set<string>();
      const CHUNK_SIZE = 8;
      let exportedCount = 0;
      const failedNames: string[] = [];

      for (let i = 0; i < approvedList.length; i += CHUNK_SIZE) {
        if (cancelBulkRef.current || !mountedRef.current) break;

        const chunk = approvedList.slice(i, i + CHUNK_SIZE);
        const preloadedImages = await Promise.all(
          chunk.map((s) =>
            imageUrlToDataUrl(s.image, createInitialsAvatarDataUrl(s.name || 'NA'))
          )
        );

        for (let j = 0; j < chunk.length; j++) {
          if (cancelBulkRef.current || !mountedRef.current) break;

          const student = chunk[j];
          const index = i + j;
          setBulkProgress({
            current: index + 1,
            total: approvedList.length,
            studentName: student.name || `শিক্ষার্থী ${index + 1}`,
            phase: 'rendering',
          });

          try {
            setExportRenderStudent({ ...student, image: preloadedImages[j] });
            await waitForCardReady(() => exportCardRef.current);

            if (!exportCardRef.current) {
              throw new Error('Card container unavailable');
            }

            const dataUrl = await htmlToImage.toJpeg(exportCardRef.current, {
              quality: 0.88,
              pixelRatio: 2,
            });
            const bytes = dataUrlToUint8Array(dataUrl);
            const fileName = buildUniqueCardFilename(student, index, usedFileNames);
            folder.file(fileName, bytes);
            exportedCount++;
          } catch (cardErr) {
            console.error(`Failed rendering card for ${student.name} (${student.id}):`, cardErr);
            failedNames.push(`${student.name || 'Unknown'} (${student.id || index + 1})`);
          }
        }
      }

      if (!mountedRef.current) return;

      if (cancelBulkRef.current) {
        flashMessage?.(`ডাউনলোড বাতিল করা হয়েছে (${enToBnNumber(exportedCount)} টি কার্ড প্রসেস হয়েছিল)`, true);
        return;
      }

      if (exportedCount === 0) {
        flashMessage?.('কোনো আইডি কার্ড তৈরি করা সম্ভব হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।', true);
        return;
      }

      if (failedNames.length > 0) {
        folder.file(
          '_failed_cards_log.txt',
          `যেসব কার্ড তৈরি করতে সমস্যা হয়েছে:\n${failedNames.join('\n')}`
        );
      }

      setBulkProgress({
        current: approvedList.length,
        total: approvedList.length,
        studentName: 'একটি ফোল্ডারে ZIP ফাইল তৈরি হচ্ছে...',
        phase: 'zipping',
      });

      // JPEG images are already compressed, so STORE avoids CPU bottlenecks on 700+ cards
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      link.href = url;
      link.download = `nazrul_academy_id_cards_${dateStr}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      if (failedNames.length > 0) {
        flashMessage?.(
          `⚠️ ${enToBnNumber(exportedCount)} টি আইডি কার্ড ডাউনলোড হয়েছে (${enToBnNumber(failedNames.length)} টি ব্যর্থ)`,
          true
        );
      } else {
        flashMessage?.(`🎉 সকল ${enToBnNumber(exportedCount)} টি আইডি কার্ড ছবি-সহ একসাথে ডাউনলোড হয়েছে!`);
      }
    } catch (err: any) {
      flashMessage?.('বাল্ক আইডি কার্ড ডাউনলোডে সমস্যা হয়েছে: ' + (err?.message || 'অজানা ত্রুটি'), true);
    } finally {
      if (mountedRef.current) {
        setIsBulkExporting(false);
        setBulkProgress(null);
        setExportRenderStudent(null);
      }
    }
  };

  const exporterOverlay = (
    <>
      {exportRenderStudent && exportRenderConfig && (
        <div
          style={{
            position: 'fixed',
            left: '-9999px',
            top: 0,
            pointerEvents: 'none',
            zIndex: -1,
          }}
          aria-hidden="true"
        >
          <StudentCardTemplate
            ref={exportCardRef}
            student={exportRenderStudent}
            globalConfig={exportRenderConfig}
            isAdminDownload={true}
          />
        </div>
      )}

      {isBulkExporting && bulkProgress && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 space-y-5 text-center">
            <div className="w-16 h-16 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {bulkProgress.phase === 'preparing'
                  ? 'ছবি ও টেমপ্লেট প্রস্তুত হচ্ছে...'
                  : bulkProgress.phase === 'zipping'
                  ? 'ZIP ফাইল তৈরি হচ্ছে...'
                  : 'আইডি কার্ড তৈরি ও ডাউনলোড হচ্ছে'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 font-medium truncate">
                {bulkProgress.studentName}
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-emerald-600 transition-all duration-200"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((bulkProgress.current / Math.max(1, bulkProgress.total)) * 100)
                    )}%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>
                  {enToBnNumber(bulkProgress.current)} / {enToBnNumber(bulkProgress.total)} টি কার্ড
                </span>
                <span>
                  {enToBnNumber(
                    Math.round((bulkProgress.current / Math.max(1, bulkProgress.total)) * 100)
                  )}
                  %
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                cancelBulkRef.current = true;
              }}
              disabled={bulkProgress.phase === 'zipping'}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              বাতিল করুন
            </button>
          </div>
        </div>
      )}
    </>
  );

  return {
    downloadingSingleId,
    isBulkExporting,
    handleDownloadSingleCard,
    handleBulkDownloadCards,
    exporterOverlay,
  };
}
