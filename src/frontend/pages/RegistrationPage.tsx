import React, { useState, useEffect, useRef } from 'react';
import { UserPlus, CheckCircle2, Droplet, MapPin, Briefcase, Phone, Mail, Shirt, Users, AlertCircle, ArrowRight, CreditCard, Copy, Check, Building2, AlertTriangle, Sparkles, ShieldCheck, Lock, Send, RefreshCw, Store, CalendarX2, Home, Search } from 'lucide-react';
import { useAuth } from '../../shared/context/AuthContext';
import { ImageUploader } from '../../shared/components/ImageUploader';
import { apiService } from '../../shared/services/api';
import { BatchDropdown } from '../../shared/components/BatchDropdown';
import { PaymentMethodDropdown } from '../../shared/components/PaymentMethodDropdown';
import { PaymentLimitModal } from '../../shared/components/PaymentLimitModal';

interface RegistrationPageProps {
  onSuccessNavigate: (page: string) => void;
  initialConfig?: any;
  onOpenStatusModal?: () => void;
}

export const RegistrationPage: React.FC<RegistrationPageProps> = ({
  onSuccessNavigate,
  initialConfig,
  onOpenStatusModal,
}) => {
  const { register } = useAuth();

  const [config, setConfig] = useState<any>(initialConfig || null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [limitModal, setLimitModal] = useState<{ isOpen: boolean; methodName: string; methodId: string } | null>(null);
  const [imageAlertModal, setImageAlertModal] = useState(false);

  // 🛡️ Security & Anti-Spam States
  const [hpWebsite, setHpWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileContainerRef = useRef<HTMLDivElement>(null);

  // 📧 Email OTP Verification States
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const turnstileWidgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (config?.registrationOpen === false) {
      turnstileWidgetIdRef.current = null;
      return;
    }

    const siteKey = (import.meta as any).env?.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY || '0x4AAAAAAFtEBOpuiQ60Vb6U';
    
    const renderWidget = () => {
      if (siteKey && (window as any).turnstile && turnstileContainerRef.current) {
        try {
          if (!turnstileWidgetIdRef.current && turnstileContainerRef.current.innerHTML === '') {
            const widgetId = (window as any).turnstile.render(turnstileContainerRef.current, {
              sitekey: siteKey,
              action: 'signup',
              callback: (token: string) => setTurnstileToken(token),
              'expired-callback': () => setTurnstileToken(''),
              'error-callback': () => setTurnstileToken(''),
            });
            turnstileWidgetIdRef.current = widgetId;
          }
        } catch (e) {
          console.error('Turnstile render error', e);
        }
      }
    };

    if ((window as any).turnstile) {
      renderWidget();
    } else {
      const interval = setInterval(() => {
        if ((window as any).turnstile) {
          renderWidget();
          clearInterval(interval);
        }
      }, 300);
      return () => clearInterval(interval);
    }
  }, [config?.registrationOpen]);

  const handleSendOtp = async () => {
    if (!formData.email || !formData.email.includes('@')) {
      setOtpError('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা প্রদান করুন।');
      return;
    }
    setOtpError(null);
    setOtpSuccess(null);
    setIsSendingOtp(true);
    try {
      const res = await apiService.sendVerificationCode(formData.email);
      if (res.success) {
        setOtpSent(true);
        setResendTimer(60);
        setOtpSuccess('আপনার ইমেইলে ৬-সংখ্যার ভেরিফিকেশন কোড পাঠানো হয়েছে।');
      } else {
        setOtpError(res.message || 'কোড পাঠাতে ব্যর্থ হয়েছে।');
      }
    } catch (err: any) {
      setOtpError(err.message || 'কোড পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.trim().length !== 6) {
      setOtpError('অনুগ্রহ করে ৬-সংখ্যার কোডটি লিখুন।');
      return;
    }
    setOtpError(null);
    setOtpSuccess(null);
    setIsVerifyingOtp(true);
    try {
      const res = await apiService.verifyOtp(formData.email, otpCode.trim());
      if (res.success) {
        setIsEmailVerified(true);
        setOtpSuccess('✓ আপনার ইমেইল সফলভাবে যাচাই হয়েছে!');
      } else {
        setOtpError(res.message || 'ভুল বা মেয়াদোত্তীর্ণ কোড প্রদান করেছেন।');
      }
    } catch (err: any) {
      setOtpError(err.message || 'কোড যাচাই করতে ত্রুটি হয়েছে।');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  useEffect(() => {
    apiService.getGlobalConfig().then((res) => setConfig(res));
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    nameEn: '',
    email: '',
    password: '',
    phone: '',
    bloodGroup: 'B+',
    batch: '২০১০',
    location: 'ত্রিশাল, ময়মনসিংহ',
    school: 'ত্রিশাল সরকারি নজরুল একাডেমি',
    currentJob: '',
    company: '',
    image: '',
    tshirtSize: 'L',
    registrationFee: 1500,
    paymentMethod: 'bkash',
    transactionId: '',
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const getActionMeta = (action?: string, providerName: string = '') => {
    switch (action) {
      case 'payment':
        return {
          key: 'payment',
          badge: 'Make Payment (পেমেন্ট)',
          shortBadge: 'পেমেন্ট',
          instruction: `${providerName} অ্যাপের "Make Payment" অপশন ব্যবহার করে ফি প্রদান সম্পন্ন করুন।`,
          tagBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        };
      case 'cash_out':
        return {
          key: 'cash_out',
          badge: 'Cash Out (ক্যাশ আউট)',
          shortBadge: 'ক্যাশ আউট',
          instruction: `${providerName} অ্যাপ বা USSD ডায়াল করে "Cash Out" অপশন ব্যবহার করে ফি প্রেরণ করুন।`,
          tagBg: 'bg-blue-100 text-blue-800 border-blue-300',
        };
      case 'send_money':
      default:
        return {
          key: 'send_money',
          badge: 'Send Money (সেন্ড মানি)',
          shortBadge: 'সেন্ড মানি',
          instruction: `${providerName} অ্যাপ বা USSD ডায়াল করে "Send Money" অপশন ব্যবহার করে ফি প্রেরণ করুন।`,
          tagBg: 'bg-purple-100 text-purple-800 border-purple-300',
        };
    }
  };

  // Only include payment methods that are configured/saved in backend
  const availableMethods = React.useMemo(() => {
    const list: any[] = [];
    if (config) {
      ['bkash', 'nagad', 'rocket'].forEach(gateway => {
        const accounts = config[`${gateway}Accounts`] || [];
        accounts.forEach((acc: any, index: number) => {
          if (!acc.number) return;
          const labelPrefix = gateway === 'bkash' ? 'বিকাশ (bKash)' : gateway === 'nagad' ? 'নগদ (Nagad)' : 'রকেট (Rocket)';
          const nameBn = gateway === 'bkash' ? 'বিকাশ' : gateway === 'nagad' ? 'নগদ' : 'রকেট';
          const actionMeta = getActionMeta(acc.action || (acc.type === 'মার্চেন্ট' ? 'payment' : 'send_money'), nameBn);
          const color = gateway === 'bkash' ? '#e2136e' : gateway === 'nagad' ? '#d9381e' : '#8c3077';

          list.push({
            id: `${gateway}-${index}`,
            gatewayId: gateway,
            label: `${labelPrefix} ${accounts.length > 1 ? `(${index + 1})` : ''}`,
            number: acc.number,
            type: acc.type || 'পার্সোনাল',
            action: acc.action || 'send_money',
            actionMeta,
            isLimitOut: !!acc.isLimitOut,
            color,
            instructions: `${nameBn} অ্যাকাউন্টে ${actionMeta.instruction} এবং প্রাপ্ত TrxID সংগ্রহ করুন।`,
          });
        });
      });

      if (config.bankAccountNumber && config.bankAccountNumber.trim() !== '') {
        list.push({
          id: 'bank',
          gatewayId: 'bank',
          label: 'ব্যাংক হিসাব (Bank Deposit / Transfer)',
          bankName: config.bankName || 'সোনালী ব্যাংক লিমিটেড',
          accountName: config.bankAccountName || 'ত্রিশাল নজরুল একাডেমি অ্যালামনাই অ্যাসোসিয়েশন',
          accountNumber: config.bankAccountNumber,
          branch: config.bankBranch || 'ত্রিশাল শাখা, ময়মনসিংহ',
          routingNumber: config.bankRoutingNumber || '200271234',
          color: '#00732A',
          instructions: 'অনলাইন ব্যাংক ট্রান্সফার (BEFTN / NPSB / RTGS) অথবা সরাসরি ব্যাংকে ডিপোজিট করে ডিপোজিট স্লিপ নম্বর TrxID ঘরে লিখুন।',
        });
      }
    }
    return list;
  }, [config]);

  // Sync initial paymentMethod when availableMethods are resolved (prioritize active methods)
  useEffect(() => {
    if (availableMethods.length > 0) {
      const activeMethod = availableMethods.find((m) => !m.isLimitOut) || availableMethods[0];
      const exists = availableMethods.some((m) => m.id === formData.paymentMethod);
      const isCurrentLimitOut = availableMethods.find((m) => m.id === formData.paymentMethod)?.isLimitOut;
      if (!exists || isCurrentLimitOut) {
        setFormData((prev) => ({ ...prev, paymentMethod: activeMethod.id }));
      }
    }
  }, [availableMethods]);

  const handleMethodChange = async (selectedId: string) => {
    setFormData((prev) => ({ ...prev, paymentMethod: selectedId }));
    const selectedM = availableMethods.find((m) => m.id === selectedId);

    // Immediate local check
    if (selectedM?.isLimitOut) {
      setLimitModal({
        isOpen: true,
        methodName: selectedM.label,
        methodId: selectedId,
      });
    }

    // Live background check with server
    try {
      const latest = await apiService.getGlobalConfig();
      if (latest) {
        setConfig(latest);
        let isOut = false;
        const [gateway, idx] = selectedId.split('-');
        if (gateway && idx && latest[`${gateway}Accounts`]) {
          isOut = !!latest[`${gateway}Accounts`][parseInt(idx)]?.isLimitOut;
        }

        if (isOut) {
          setLimitModal({
            isOpen: true,
            methodName: selectedM?.label || selectedId,
            methodId: selectedId,
          });
        }
      }
    } catch (err) { }
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [registeredData, setRegisteredData] = useState<any>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const successCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (success) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const timer = setTimeout(() => {
        if (successCardRef.current) {
          successCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const data: any = {};
      if (formData.email && formData.email.includes('@')) data.email = formData.email;
      if (formData.phone && formData.phone.length >= 11) data.phone = formData.phone;
      if (formData.transactionId && formData.transactionId.length >= 6) data.transactionId = formData.transactionId;

      if (Object.keys(data).length > 0) {
        const res = await apiService.checkAvailability(data);
        if (res.success && res.errors) {
          setValidationErrors(res.errors);
        } else {
          setValidationErrors({});
        }
      } else {
        setValidationErrors({});
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [formData.email, formData.phone, formData.transactionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 🔒 1. Mandatory Email OTP Verification Check
    if (!isEmailVerified) {
      setError('নিবন্ধন সম্পন্ন করতে অনুগ্রহ করে প্রথমে আপনার ইমেইল ওটিপি (OTP) দিয়ে যাচাই করুন।');
      return;
    }

    // 🔒 2. Strict BD Phone Number Check
    const bdPhoneRegex = /^01[3-9]\d{8}$/;
    const cleanPhone = formData.phone.replace(/[-\s+]/g, '').replace(/^88/, '');
    if (!bdPhoneRegex.test(cleanPhone)) {
      setError('অনুগ্রহ করে সঠিক ১১-সংখ্যার বাংলাদেশী মোবাইল নম্বর প্রদান করুন (যেমন: 017xxxxxxxx)।');
      return;
    }

    // 🔒 3. Strict Transaction ID Check
    const cleanTrx = formData.transactionId.trim().toUpperCase();
    if (!cleanTrx || cleanTrx.length < 6 || cleanTrx.length > 25 || !/^[A-Z0-9]+$/.test(cleanTrx)) {
      setError('অনুগ্রহ করে সঠিক আলফানিউমেরিক ট্রানজ্যাকশন আইডি (Transaction ID) প্রদান করুন।');
      return;
    }

    if (!formData.image) {
      setImageAlertModal(true);
      return;
    }

    const currentMethodObj = availableMethods.find((m) => m.id === formData.paymentMethod);

    // 4. Local limit out check
    if (currentMethodObj?.isLimitOut) {
      setLimitModal({
        isOpen: true,
        methodName: currentMethodObj.label,
        methodId: currentMethodObj.id,
      });
      setError(`বর্তমানে ${currentMethodObj.label} অ্যাকাউন্টের লেনদেনের সীমা শেষ! অনুগ্রহ করে অন্য মাধ্যমে ফি পরিশোধ করুন।`);
      return;
    }

    // 5. Background live check with server before submitting
    try {
      const latest = await apiService.getGlobalConfig();
      if (latest) {
        setConfig(latest);
        let isOut = false;
        const [gateway, idx] = formData.paymentMethod.split('-');
        if (gateway && idx && latest[`${gateway}Accounts`]) {
          isOut = !!latest[`${gateway}Accounts`][parseInt(idx)]?.isLimitOut;
        }

        if (isOut) {
          setLimitModal({
            isOpen: true,
            methodName: currentMethodObj?.label || formData.paymentMethod,
            methodId: formData.paymentMethod,
          });
          setError(`বর্তমানে ${currentMethodObj?.label || formData.paymentMethod} অ্যাকাউন্টের লেনদেনের সীমা শেষ! অনুগ্রহ করে অন্য মাধ্যমে ফি পরিশোধ করুন।`);
          return;
        }
      }
    } catch (err) { }

    setLoading(true);

    try {
      const res = await register({
        ...formData,
        phone: cleanPhone,
        transactionId: cleanTrx,
        hp_website_url: hpWebsite,
        turnstileToken,
        'cf-turnstile-response': turnstileToken,
      });
      if (res.success) {
        setSuccess(true);
        setRegisteredData({ ...formData, phone: cleanPhone, transactionId: cleanTrx });
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } else {
        if ((window as any).turnstile && turnstileWidgetIdRef.current) {
          try { (window as any).turnstile.reset(turnstileWidgetIdRef.current); } catch (e) {}
        }
        if ((res as any).isLimitOut) {
          setLimitModal({
            isOpen: true,
            methodName: currentMethodObj?.label || formData.paymentMethod,
            methodId: formData.paymentMethod,
          });
        }
        setError(res.message || 'নিবন্ধন সম্পন্ন করতে ব্যর্থ হয়েছে।');
      }
    } catch (err: any) {
      if ((window as any).turnstile && turnstileWidgetIdRef.current) {
        try { (window as any).turnstile.reset(turnstileWidgetIdRef.current); } catch (e) {}
      }
      setError(err.message || 'সার্ভার সমস্যা দেখা দিয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const bnToEnNumber = (bnStr: string) => {
    const bnToEnMap: Record<string, string> = {
      '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
      '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
    };
    return bnStr.replace(/[০-৯]/g, (match) => bnToEnMap[match]);
  };

  const handleBatchChange = (val: string) => {
    const enVal = bnToEnNumber(val);
    const yearMatch = enVal.match(/\d{4}/);
    let fee = formData.registrationFee;

    if (yearMatch && config) {
      const year = parseInt(yearMatch[0], 10);
      if (year <= 2015) {
        fee = config.feeOldBatch || 1500;
      } else {
        fee = config.feeNewBatch || 1000;
      }
    } else if (!yearMatch) {
      fee = config?.feeOldBatch || 1500;
    }

    setFormData({ ...formData, batch: val, registrationFee: fee });
  };

  if (success && registeredData) {
    return (
      <div className="py-16 bg-slate-50 min-h-[85vh] flex items-center justify-center px-4">
        <div ref={successCardRef} className="bg-white max-w-xl w-full rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#00732A] flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold text-[#00732A] bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              নিবন্ধন সাবমিট হয়েছে
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              ধন্যবাদ, {registeredData.name}!
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 font-medium">
              আপনার নিবন্ধনটি সফলভাবে সাবমিট হয়েছে। আমরা আপনার পেমেন্ট ভেরিফাই করে আপনাকে ম্যাসেজের মাধ্যমে জানাবো। ভেরিফিকেশনের পর আপনার প্রোফাইলটি অ্যালামনাই ডিরেক্টরিতে যুক্ত করা হবে।
            </p>
          </div>

          {/* Identity Slip */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-left space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between border-b border-slate-200/60 pb-2">
              <span className="text-slate-500">ব্যাচ:</span>
              <span className="font-bold text-slate-900">{registeredData.batch}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/60 pb-2">
              <span className="text-slate-500">পরিশোধিত ফি:</span>
              <span className="font-bold text-[#00732A]">৳{registeredData.registrationFee}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/60 pb-2">
              <span className="text-slate-500">TrxID:</span>
              <span className="font-mono text-slate-800">{registeredData.transactionId}</span>
            </div>
            <div className="flex justify-between pt-1">
              <span className="text-slate-500">রক্তের গ্রুপ:</span>
              <span className="font-bold text-[#CA0000]">{registeredData.bloodGroup}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => onSuccessNavigate('alumni')}
              className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#00732A] hover:bg-[#005c21] shadow-md cursor-pointer flex items-center gap-2"
            >
              <span>অ্যালামনাই তালিকা দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onSuccessNavigate('home')}
              className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              হোমে ফিরে যান
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Registration closed empty state (when admin disables online registration)
  if (config && config.registrationOpen === false) {
    const isOfflineRunning = config.offlineRegistrationOpen !== false;
    const offlineMessage =
      config.offlineRegistrationInfo?.trim() ||
      'ত্রিশাল সরকারি নজরুল একাডেমি অ্যালামনাই বুথ / নির্ধারিত প্রতিনিধির মাধ্যমে সরাসরি অফলাইনে নিবন্ধন সম্পন্ন করতে পারবেন।';

    return (
      <div className="py-14 px-4 bg-gradient-to-b from-slate-50 via-white to-slate-50 min-h-[82vh] flex items-center justify-center">
        <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
          {/* Top Accent Strip */}
          <div
            className={`h-2 w-full ${
              isOfflineRunning
                ? 'bg-gradient-to-r from-[#CA0000] via-amber-500 to-[#00732A]'
                : 'bg-gradient-to-r from-red-600 via-rose-500 to-slate-400'
            }`}
          />

          <div className="p-7 sm:p-10 text-center space-y-6">
            {/* Status Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full bg-red-50 text-[#CA0000] border border-red-200">
                <Lock className="w-3.5 h-3.5" />
                অনলাইন নিবন্ধন বন্ধ রয়েছে
              </span>
              {isOfflineRunning ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full bg-emerald-50 text-[#00732A] border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  অফলাইন নিবন্ধন চলমান
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  অফলাইন নিবন্ধনও বন্ধ
                </span>
              )}
            </div>

            {/* Hero Illustration Icon */}
            <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
              <div
                className={`absolute inset-0 rounded-full blur-xl opacity-25 ${
                  isOfflineRunning ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              <div
                className={`relative w-20 h-20 rounded-2xl flex items-center justify-center border shadow-sm ${
                  isOfflineRunning
                    ? 'bg-gradient-to-br from-emerald-50 to-amber-50 border-emerald-200 text-[#00732A]'
                    : 'bg-gradient-to-br from-red-50 to-slate-100 border-red-200 text-[#CA0000]'
                }`}
              >
                {isOfflineRunning ? (
                  <Store className="w-10 h-10" />
                ) : (
                  <CalendarX2 className="w-10 h-10" />
                )}
              </div>
            </div>

            {/* Title & Description */}
            <div className="space-y-2.5 max-w-lg mx-auto">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                {isOfflineRunning
                  ? 'অনলাইন নিবন্ধন বর্তমানে বন্ধ রয়েছে'
                  : 'নিবন্ধন কার্যক্রম বর্তমানে বন্ধ রয়েছে'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                {isOfflineRunning
                  ? 'ওয়েবসাইটের মাধ্যমে অনলাইন নিবন্ধন আপাতত বন্ধ করা হয়েছে। তবে আগ্রহী প্রাক্তন শিক্ষার্থীরা এখনো সরাসরি অফলাইনের মাধ্যমে নিবন্ধন সম্পন্ন করতে পারবেন।'
                  : 'পুনর্মিলনী উৎসবের অনলাইন ও অফলাইন সকল নিবন্ধন প্রক্রিয়া আপাতত বন্ধ রয়েছে। পরবর্তী ঘোষণা বা তথ্যের জন্য আমাদের সাথেই থাকুন।'}
              </p>
            </div>

            {/* Offline Registration Details Box */}
            {isOfflineRunning && (
              <div className="bg-gradient-to-br from-emerald-50/90 to-teal-50/50 border border-emerald-200 rounded-2xl p-5 text-left space-y-3.5 shadow-2xs">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#00732A]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>অফলাইন নিবন্ধন চলমান — কীভাবে নিবন্ধন করবেন?</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {offlineMessage}
                </p>

                {(config.address || config.contactPhone1 || config.contactPhone2) && (
                  <div className="pt-3 border-t border-emerald-200/70 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {config.address && (
                      <div className="flex items-start gap-2 text-slate-700 sm:col-span-2">
                        <MapPin className="w-4 h-4 text-[#00732A] shrink-0 mt-0.5" />
                        <span className="font-medium">{config.address}</span>
                      </div>
                    )}
                    {config.contactPhone1 && (
                      <a
                        href={`tel:${config.contactPhone1}`}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-emerald-200/80 text-slate-800 hover:border-emerald-400 transition-colors font-mono font-bold"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#00732A] shrink-0" />
                        <span>{config.contactPhone1}</span>
                      </a>
                    )}
                    {config.contactPhone2 && (
                      <a
                        href={`tel:${config.contactPhone2}`}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-emerald-200/80 text-slate-800 hover:border-emerald-400 transition-colors font-mono font-bold"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#00732A] shrink-0" />
                        <span>{config.contactPhone2}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Contact hint when both online & offline are closed */}
            {!isOfflineRunning && (config.contactPhone1 || config.contactPhone2) && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600">
                <span className="font-semibold">জরুরি যোগাযোগ:</span>
                {config.contactPhone1 && (
                  <a
                    href={`tel:${config.contactPhone1}`}
                    className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-800 hover:text-[#00732A]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#00732A]" />
                    {config.contactPhone1}
                  </a>
                )}
                {config.contactPhone2 && (
                  <a
                    href={`tel:${config.contactPhone2}`}
                    className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-800 hover:text-[#00732A]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#00732A]" />
                    {config.contactPhone2}
                  </a>
                )}
              </div>
            )}

            {/* Helpful Navigation Actions */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {onOpenStatusModal && (
                <button
                  type="button"
                  onClick={onOpenStatusModal}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#00732A] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  <span>স্ট্যাটাস চেক করুন</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSuccessNavigate('alumni')}
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#00732A] hover:bg-[#005c21] shadow-md transition-colors cursor-pointer flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                <span>অ্যালামনাই তালিকা দেখুন</span>
              </button>

              <button
                type="button"
                onClick={() => onSuccessNavigate('home')}
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                <span>হোমে ফিরে যান</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-14 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-10">
          <span className="text-xs sm:text-sm font-bold tracking-widest text-[#00732A] uppercase bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            অনলাইন ফর্ম
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            প্রাক্তন শিক্ষার্থী পুনর্মিলনী নিবন্ধন
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl mx-auto">
            ত্রিশাল সরকারি নজরুল একাডেমির সকল প্রাক্তন ছাত্র-ছাত্রীদের এই ফর্মের মাধ্যমে নিবন্ধন সম্পন্ন করার জন্য অনুরোধ করা হচ্ছে।
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Container */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-md space-y-8"
        >
          {/* 🛡️ Honeypot Bot Trap (Invisible to humans, traps automated spam scripts) */}
          <div style={{ display: 'none', position: 'absolute', left: '-9999px', opacity: 0 }} aria-hidden="true">
            <input
              type="text"
              name="hp_website_url"
              tabIndex={-1}
              autoComplete="off"
              value={hpWebsite}
              onChange={(e) => setHpWebsite(e.target.value)}
            />
          </div>

          {/* Group 1: Account & Basic Info */}
          <div>
            <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-200 flex items-center gap-2 mb-4">
              <UserPlus className="w-4 h-4 text-[#00732A]" />
              <span>মৌলিক ও অ্যাকাউন্টের তথ্য</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  পূর্ণ নাম (বাংলা বা ইংরেজি) *
                </label>
                <input
                  required
                  type="text"
                  placeholder="যেমন: মো. কামরুল হাসান / Md. Kamrul Hasan"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  ইমেইল ঠিকানা (লগইনের জন্য) *
                </label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    placeholder="example@gmail.com"
                    value={formData.email}
                    disabled={isEmailVerified}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      setIsEmailVerified(false);
                      setOtpSent(false);
                      setOtpSuccess(null);
                      setOtpError(null);
                    }}
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border ${isEmailVerified ? 'border-emerald-500 bg-emerald-50/50 text-slate-700 font-semibold' : 'border-slate-300'} focus:ring-2 focus:ring-[#00732A] focus:outline-none`}
                  />
                  {isEmailVerified && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsEmailVerified(false);
                        setOtpSent(false);
                        setOtpSuccess(null);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 hover:text-emerald-700 underline font-semibold"
                    >
                      পরিবর্তন
                    </button>
                  )}
                </div>

                {/* Email Verification State & OTP Box */}
                {isEmailVerified ? (
                  <div className="mt-2 flex items-center gap-1.5 text-emerald-700 text-xs font-bold bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>ইমেইল সফলভাবে ওটিপি দ্বারা যাচাইকৃত</span>
                  </div>
                ) : (
                  <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        ইমেইল যাচাইকরণ আবশ্যক
                      </span>
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={isSendingOtp || resendTimer > 0 || !formData.email || !formData.email.includes('@')}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {isSendingOtp ? (
                          <span>পাঠানো হচ্ছে...</span>
                        ) : resendTimer > 0 ? (
                          <span>পুনরায় পাঠান ({resendTimer}s)</span>
                        ) : (
                          <>
                            <Send className="w-3 h-3" />
                            <span>{otpSent ? 'পুনরায় কোড পাঠান' : 'ভেরিফিকেশন কোড পাঠান'}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {otpSent && (
                      <div className="pt-2 border-t border-slate-200 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="৬-সংখ্যার কোড দিন"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            className="w-36 px-3 py-1.5 text-xs sm:text-sm font-mono tracking-widest text-center rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-bold"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyOtp}
                            disabled={isVerifyingOtp || otpCode.trim().length !== 6}
                            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#00732A] hover:bg-[#005c21] text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          >
                            {isVerifyingOtp ? 'যাচাই হচ্ছে...' : 'যাচাই করুন'}
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          আপনার <span className="font-semibold">{formData.email}</span> ইনবক্সে প্রেরিত ৬-সংখ্যার কোডটি লিখুন।
                        </p>
                      </div>
                    )}

                    {otpSuccess && (
                      <p className="text-[11px] font-bold text-emerald-700">{otpSuccess}</p>
                    )}
                    {otpError && (
                      <p className="text-[11px] font-bold text-red-600">{otpError}</p>
                    )}
                  </div>
                )}

                {validationErrors.email && (
                  <p className="text-[10px] sm:text-xs text-red-600 mt-1.5 ml-1 font-bold">
                    * {validationErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  পাসওয়ার্ড নির্ধারণ করুন *
                </label>
                <input
                  required
                  type="password"
                  placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  মোবাইল নম্বর *
                </label>
                <input
                  required
                  type="tel"
                  placeholder="০১৭১২-৩৪৫৬৭৮"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none"
                />
                {validationErrors.phone ? (
                  <p className="text-[10px] sm:text-xs text-red-600 mt-1.5 ml-1 font-bold">
                    * {validationErrors.phone}
                  </p>
                ) : (
                  <p className="text-[10px] sm:text-xs text-slate-500 mt-1.5 ml-1">
                    * অনুগ্রহ করে সঠিক মোবাইল নম্বর দিন, যাতে ভেরিফিকেশন মেসেজ ও অন্যান্য তথ্য পাঠাতে পারি।
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  রক্তের গ্রুপ *
                </label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none font-bold text-[#CA0000]"
                >
                  <option value="A+">A+ (পজিটিভ)</option>
                  <option value="A-">A- (নেগেটিভ)</option>
                  <option value="B+">B+ (পজিটিভ)</option>
                  <option value="B-">B- (নেগেটিভ)</option>
                  <option value="O+">O+ (পজিটিভ)</option>
                  <option value="O-">O- (নেগেটিভ)</option>
                  <option value="AB+">AB+ (পজিটিভ)</option>
                  <option value="AB-">AB- (নেগেটিভ)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Group 2: School & Batch Details */}
          <div>
            <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-200 flex items-center gap-2 mb-4">
              <Shirt className="w-4 h-4 text-[#CA0000]" />
              <span>ব্যাচ ও পোশাকের পরিমাপ</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  এসএসসি পাশের ব্যাচ (সাল) *
                </label>
                <BatchDropdown
                  value={formData.batch}
                  onChange={handleBatchChange}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  টি-শার্ট সাইজ (উপহার) *
                </label>
                <select
                  value={formData.tshirtSize}
                  onChange={(e) => setFormData({ ...formData, tshirtSize: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none font-bold text-[#00732A]"
                >
                  <option value="S">S (Small - ৩৮)</option>
                  <option value="M">M (Medium - ৪০)</option>
                  <option value="L">L (Large - ৪২)</option>
                  <option value="XL">XL (Extra Large - ৪৪)</option>
                  <option value="XXL">XXL (Double Extra Large - ৪৬)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Group 3: Location & Profession */}
          <div>
            <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-200 flex items-center gap-2 mb-4">
              <Briefcase className="w-4 h-4 text-amber-600" />
              <span>বর্তমান পেশা ও অবস্থান</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  বর্তমান ঠিকানা / অবস্থান *
                </label>
                <input
                  required
                  type="text"
                  placeholder="যেমন: ত্রিশাল, ময়মনসিংহ বা ঢাকা"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  বর্তমান পেশা / পদবি
                </label>
                <input
                  type="text"
                  placeholder="যেমন: সফটওয়্যার প্রকৌশলী / শিক্ষক / চিকিৎসক"
                  value={formData.currentJob}
                  onChange={(e) => setFormData({ ...formData, currentJob: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  কর্মস্থল বা প্রতিষ্ঠানের নাম
                </label>
                <input
                  type="text"
                  placeholder="যেমন: ঢাকা মেডিকেল / ডাচ বাংলা ব্যাংক / স্বনামধন্য প্রতিষ্ঠান"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Group 4: Payment Details */}
          <div>
            <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-200 flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4 text-[#00732A]" />
              <span>পেমেন্ট তথ্য ও ফি পরিশোধ</span>
            </h3>

            {/* If no payment accounts configured in backend */}
            {availableMethods.length === 0 && (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mb-4 text-xs sm:text-sm text-amber-900 leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  বর্তমানে কোনো অনলাইন পেমেন্ট অ্যাকাউন্ট সক্রিয় নেই। সহায়তার জন্য যোগাযোগ করুন:{' '}
                  <span className="font-bold">{config?.contactPhone1 || 'হেল্পলাইন'}</span>
                </div>
              </div>
            )}

            {/* Dynamic Method Dropdown & Info Card */}
            {availableMethods.length > 0 && (() => {
              const currentMethod = availableMethods.find(m => m.id === formData.paymentMethod) || availableMethods[0];
              return (
                <div className="space-y-4 mb-5">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      পেমেন্ট মাধ্যম নির্বাচন করুন *
                    </label>
                    <PaymentMethodDropdown
                      value={formData.paymentMethod || currentMethod?.id}
                      onChange={(val) => handleMethodChange(val)}
                      options={availableMethods}
                    />
                  </div>

                  {/* Selected Method Details Card */}
                  {currentMethod && (
                    <div
                      className={`p-4 sm:p-5 rounded-2xl border transition-all ${currentMethod.id === 'bkash'
                          ? 'bg-pink-50/60 border-pink-200'
                          : currentMethod.id === 'nagad'
                            ? 'bg-orange-50/60 border-orange-200'
                            : currentMethod.id === 'rocket'
                              ? 'bg-purple-50/60 border-purple-200'
                              : 'bg-emerald-50/60 border-emerald-200'
                        }`}
                    >
                      {/* Limit Out Warning if true */}
                      {currentMethod.isLimitOut && (
                        <div className="p-3 bg-amber-100 border border-amber-300 rounded-xl flex items-start gap-2.5 text-amber-900 mb-3 animate-in fade-in duration-200">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div className="text-xs">
                            <span className="font-black">⚠️ বর্তমানে আমাদের {currentMethod.label} অ্যাকাউন্টের লেনদেনের সীমা (Limit) পূর্ণ!</span>
                            <p className="mt-0.5 text-amber-800">
                              অনুগ্রহ করে ড্রপডাউন থেকে অন্য কোনো মাধ্যম নির্বাচন করুন অথবা কিছুক্ষণ পর পুনরায় চেষ্টা করুন।
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Mobile Banking (bKash / Nagad / Rocket) */}
                      {currentMethod.id !== 'bank' ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: currentMethod.color }}
                              />
                              <span className="font-extrabold text-sm text-slate-800">
                                {currentMethod.label}
                              </span>
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                                style={{ backgroundColor: currentMethod.color }}
                              >
                                {currentMethod.type}
                              </span>
                            </div>

                            {currentMethod.actionMeta && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-slate-500">লেনদেনের ধরণ:</span>
                                <span
                                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border shadow-2xs ${currentMethod.actionMeta.tagBg}`}
                                >
                                  {currentMethod.actionMeta.badge}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex items-center justify-between shadow-2xs">
                            <div>
                              <span className="text-[10px] text-slate-400 font-bold block">
                                {currentMethod.label} অ্যাকাউন্ট নম্বর
                              </span>
                              <span className="text-base font-black text-slate-900 font-mono tracking-wider">
                                {currentMethod.number}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(currentMethod.number, currentMethod.id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              {copiedKey === currentMethod.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">কপি হয়েছে</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>কপি করুন</span>
                                </>
                              )}
                            </button>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            📌 {currentMethod.instructions}
                          </p>
                        </div>
                      ) : (
                        /* Bank Deposit Details */
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 pb-2 border-b border-emerald-200/80">
                            <Building2 className="w-4 h-4 text-[#00732A]" />
                            <span className="font-extrabold text-sm text-[#00732A]">
                              ব্যাংক একাউন্ট বিবরণী (Bank Transfer)
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                              <span className="text-slate-400 text-[10px] font-bold block">ব্যাংকের নাম</span>
                              <span className="font-bold text-slate-900">{currentMethod.bankName}</span>
                            </div>

                            <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                              <span className="text-slate-400 text-[10px] font-bold block">হিসাবের নাম (Account Name)</span>
                              <span className="font-bold text-slate-900">{currentMethod.accountName}</span>
                            </div>

                            <div className="bg-white p-2.5 rounded-xl border border-emerald-100 flex items-center justify-between">
                              <div>
                                <span className="text-slate-400 text-[10px] font-bold block">হিসাব নম্বর (Account No.)</span>
                                <span className="font-mono font-bold text-slate-900 text-sm">
                                  {currentMethod.accountNumber}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(currentMethod.accountNumber, 'reg-bank-acc')}
                                className="p-1.5 text-slate-500 hover:text-emerald-700 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                              >
                                {copiedKey === 'reg-bank-acc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </div>

                            <div className="bg-white p-2.5 rounded-xl border border-emerald-100 flex items-center justify-between">
                              <div>
                                <span className="text-slate-400 text-[10px] font-bold block">শাখা ও রাউটিং নম্বর</span>
                                <span className="font-bold text-slate-800">
                                  {currentMethod.branch} ({currentMethod.routingNumber})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(currentMethod.routingNumber, 'reg-bank-route')}
                                className="p-1.5 text-slate-500 hover:text-emerald-700 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                              >
                                {copiedKey === 'reg-bank-route' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            📌 {currentMethod.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  রেজিস্ট্রেশন ফি (টাকা) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">৳</span>
                  <input
                    type="number"
                    readOnly
                    value={formData.registrationFee}
                    className="w-full pl-8 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 bg-slate-50 font-bold text-slate-700 focus:outline-none cursor-not-allowed"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">ব্যাচ অনুযায়ী স্বয়ংক্রিয়ভাবে নির্ধারিত</p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Transaction ID (TrxID) / ডিপোজিট স্লিপ নং *
                </label>
                <input
                  required
                  type="text"
                  placeholder="যেমন: 9A7B3X8Z"
                  value={formData.transactionId}
                  onChange={(e) => setFormData({ ...formData, transactionId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#00732A] focus:outline-none font-mono uppercase font-bold"
                />
                {validationErrors.transactionId && (
                  <p className="text-[10px] sm:text-xs text-red-600 mt-1.5 ml-1 font-bold">
                    * {validationErrors.transactionId}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Group 5: Profile Image Selection */}
          <div className="space-y-3">
            <ImageUploader
              label="প্রোফাইল ছবি *"
              value={formData.image}
              onChange={(url) => setFormData({ ...formData, image: url })}
              aspectRatio="square"
              placeholder="ফাইল সিলেক্ট করুন"
            />
          </div>

          {/* Cloudflare Turnstile CAPTCHA (if configured) */}
          <div ref={turnstileContainerRef} className="my-2 flex justify-center"></div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            {availableMethods.find((m) => m.id === formData.paymentMethod)?.isLimitOut ? (
              <div className="text-xs text-red-600 font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#CA0000] shrink-0" />
                <span>বর্তমানে {availableMethods.find((m) => m.id === formData.paymentMethod)?.label} অ্যাকাউন্টের লিমিট শেষ। অনুগ্রহ করে অন্য মাধ্যম নির্বাচন করুন।</span>
              </div>
            ) : !isEmailVerified ? (
              <div className="text-xs text-amber-700 font-bold flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>নিবন্ধন জমা দেওয়ার পূর্বে উপরে আপনার ইমেইল যাচাই সম্পন্ন করুন।</span>
              </div>
            ) : <div />}

            <button
              type="submit"
              disabled={loading || !isEmailVerified || Object.keys(validationErrors).length > 0 || availableMethods.find((m) => m.id === formData.paymentMethod)?.isLimitOut}
              className={`px-8 py-3.5 rounded-xl text-sm sm:text-base font-bold text-white shadow-lg transition-all flex items-center gap-2 ${loading || !isEmailVerified || Object.keys(validationErrors).length > 0 || availableMethods.find((m) => m.id === formData.paymentMethod)?.isLimitOut
                  ? 'bg-slate-400 cursor-not-allowed opacity-75'
                  : 'bg-[#00732A] hover:bg-[#005c21] hover:shadow-xl cursor-pointer'
                }`}
            >
              {loading ? (
                <span>প্রসেসিং হচ্ছে...</span>
              ) : availableMethods.find((m) => m.id === formData.paymentMethod)?.isLimitOut ? (
                <>
                  <AlertTriangle className="w-5 h-5" />
                  <span>{availableMethods.find((m) => m.id === formData.paymentMethod)?.label} লিমিট শেষ (অন্য মাধ্যম বাছুন)</span>
                </>
              ) : !isEmailVerified ? (
                <>
                  <Lock className="w-5 h-5" />
                  <span>ইমেইল যাচাই করুন</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>নিবন্ধন সম্পন্ন করুন</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Real-time Payment Limit Alert Dialog */}
      <PaymentLimitModal
        isOpen={!!limitModal?.isOpen}
        onClose={() => setLimitModal(null)}
        methodName={limitModal?.methodName || ''}
        hasAlternative={availableMethods.some((m) => !m.isLimitOut && m.id !== limitModal?.methodId)}
        onSelectAlternative={() => {
          const alt = availableMethods.find((m) => !m.isLimitOut && m.id !== limitModal?.methodId);
          if (alt) {
            handleMethodChange(alt.id);
          }
        }}
      />

      {/* Custom Image Alert Modal */}
      {imageAlertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">প্রোফাইল ছবি আবশ্যক!</h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                ছবি আপলোড না করলে নিবন্ধন সম্পন্ন হবে না, কারণ আপনার এই ছবিটি আইডি কার্ডে প্রদর্শিত হবে।
              </p>
              <button
                type="button"
                onClick={() => setImageAlertModal(false)}
                className="w-full py-3 px-4 bg-[#00732A] hover:bg-[#005c21] text-white rounded-xl font-bold transition-colors shadow-lg hover:shadow-xl cursor-pointer"
              >
                বুঝতে পেরেছি
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
