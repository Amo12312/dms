import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Lock,
  Send,
  RotateCcw,
  LogIn,
  X,
  CreditCard,
  FileText,
  User,
  Phone,
  Mail,
  FolderPlus,
  Copy,
  Check,
  Printer,
  Sparkles,
  ExternalLink,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { documentsAPI } from '../../api';
import Spinner from '../../components/common/Spinner';

export default function PublicUploadPage() {
  // ─── Submitter Profile State ───
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // ─── Document Uploads ───
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState(null);

  const [panNumber, setPanNumber] = useState('');
  const [panFile, setPanFile] = useState(null);

  const [otherTitle, setOtherTitle] = useState('');
  const [otherFile, setOtherFile] = useState(null);
  const [notes, setNotes] = useState('');

  // ─── Drag & Drop Visual State ───
  const [dragActiveField, setDragActiveField] = useState(null);

  // ─── UI & Processing State ───
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submissionResult, setSubmissionResult] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // Hidden file input references
  const aadhaarInputRef = useRef(null);
  const panInputRef = useRef(null);
  const otherInputRef = useRef(null);

  // Format Aadhaar Input (XXXX XXXX XXXX)
  const handleAadhaarChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 12);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAadhaarNumber(formatted);
  };

  // Format Phone Input
  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/[^0-9+]/g, '').slice(0, 13);
    setPhone(raw);
  };

  // Format PAN Input (ABCDE1234F)
  const handlePanChange = (e) => {
    const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setPanNumber(raw);
  };

  // Validate File Specs
  const validateFile = (file) => {
    if (!file) return false;
    const ext = file.name.split('.').pop().toLowerCase();
    const allowed = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];
    if (!allowed.includes(ext)) {
      setErrorMessage(`Invalid format (.${ext}). Only PDF, JPG, PNG, and DOC files are accepted.`);
      return false;
    }
    if (file.size > 25 * 1024 * 1024) {
      setErrorMessage(`File "${file.name}" exceeds the maximum 25 MB limit.`);
      return false;
    }
    setErrorMessage('');
    return true;
  };

  // Drag and drop handlers
  const handleDrag = (e, field) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActiveField(field);
    } else if (e.type === 'dragleave') {
      setDragActiveField(null);
    }
  };

  const handleDrop = (e, field) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActiveField(null);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (validateFile(droppedFile)) {
        if (field === 'aadhaar') setAadhaarFile(droppedFile);
        if (field === 'pan') setPanFile(droppedFile);
        if (field === 'other') setOtherFile(droppedFile);
      }
    }
  };

  // Copy tracking ID
  const handleCopyTrackingId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // 1. Validate Profile
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage('Please enter your full legal name (minimum 2 characters).');
      return;
    }

    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile phone number.');
      return;
    }

    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    // 2. Ensure at least one file is attached
    if (!aadhaarFile && !panFile && !otherFile) {
      setErrorMessage('Please attach at least one document (Aadhaar Card, PAN Card, or Supporting Document).');
      return;
    }

    // 3. Assemble Multipart Payload
    const payload = new FormData();
    payload.append('fullName', fullName.trim());
    payload.append('phone', phone.trim());
    if (email.trim()) payload.append('email', email.trim());
    if (notes.trim()) payload.append('description', notes.trim());

    if (aadhaarFile) {
      payload.append('aadhaarFile', aadhaarFile);
      if (aadhaarNumber.trim()) payload.append('aadhaarNumber', aadhaarNumber.replace(/\s+/g, ''));
    }

    if (panFile) {
      payload.append('panFile', panFile);
      if (panNumber.trim()) payload.append('panNumber', panNumber.trim());
    }

    if (otherFile) {
      payload.append('otherFile', otherFile);
      if (otherTitle.trim()) payload.append('otherTitle', otherTitle.trim());
    }

    try {
      setIsSubmitting(true);
      const res = await documentsAPI.publicUpload(payload);
      setSubmissionResult(res.data);
    } catch (err) {
      console.error('Submission failed:', err);
      const msg =
        err.response?.data?.message ||
        'Submission failed. Please verify your files and try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const handleReset = () => {
    setSubmissionResult(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setAadhaarNumber('');
    setAadhaarFile(null);
    setPanNumber('');
    setPanFile(null);
    setOtherTitle('');
    setOtherFile(null);
    setNotes('');
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans antialiased text-slate-800">
      {/* ─── Top Brand Navbar ─── */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo & Platform Name */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-semibold text-sm">
              D
            </div>
            <div>
              <div className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                DMS Portal
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  Direct Upload
                </span>
              </div>
            </div>
          </div>

          {/* Admin Gateway Action */}
          <Link
            to="/login"
            className="inline-flex items-center text-xs font-medium text-slate-700 hover:text-slate-900 transition px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
          >
            <LogIn className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Admin Login
          </Link>
        </div>
      </header>

      {/* ─── Main Content Canvas ─── */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8 sm:px-6">
        {submissionResult ? (
          /* ─── Minimal Confirmation Receipt ─── */
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-xl mx-auto text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-200">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <h2 className="text-xl font-semibold text-slate-900 mb-1">
              Documents Submitted Successfully
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-6">
              Your files have been uploaded to the review queue for verification.
            </p>

            {/* Tracking Details */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 text-left space-y-3 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-200 gap-2">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Tracking Reference ID
                  </span>
                  <span className="text-base font-semibold text-slate-900">
                    #{submissionResult.trackingId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyTrackingId(submissionResult.trackingId)}
                  className="inline-flex items-center text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition w-fit"
                >
                  {copiedId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 mr-1.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1.5 text-slate-400" /> Copy ID
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <span className="text-slate-500 block mb-0.5">Full Name</span>
                  <span className="font-medium text-slate-800">{fullName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Phone</span>
                  <span className="font-medium text-slate-800">{phone}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs border-t border-slate-200/70 pt-3">
                <div>
                  <span className="text-slate-500 block mb-0.5">Files Submitted</span>
                  <span className="font-medium text-slate-800">
                    {submissionResult.submittedCount || 1} Document(s)
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Status</span>
                  <span className="inline-flex items-center gap-1 font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                    <Clock className="w-3 h-3" /> Awaiting Review
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium transition"
              >
                <Printer className="w-3.5 h-3.5 mr-2 text-slate-500" />
                Print Confirmation
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-2" />
                Submit Another Document
              </button>
            </div>
          </div>
        ) : (
          /* ─── Minimal Submission Form ─── */
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 bg-white">
              <h1 className="text-xl font-semibold text-slate-900">
                Submit Your Documents
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Upload your identity documents directly for review. No login required.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
              {/* Dynamic Error Alert */}
              {errorMessage && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-3 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                  <div className="leading-snug font-medium">{errorMessage}</div>
                </div>
              )}

              {/* ─── SECTION 1: Submitter Profile ─── */}
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                      1
                    </div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Submitter Information
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">* Required fields</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Full Legal Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Alexander Pierce"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition bg-slate-50/40 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mobile Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9876543210"
                        value={phone}
                        onChange={handlePhoneChange}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Email Address (Optional) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Address <span className="text-slate-400 font-normal">(Optional — for receipt delivery)</span>
                  </label>
                  <div className="relative sm:w-1/2">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="e.g. alex@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition bg-slate-50/40 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* ─── SECTION 2: Identity Documents (Aadhaar & PAN) ─── */}
              <div className="space-y-5 pt-2">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Identity Verification Documents
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Card A: Aadhaar Card */}
                  <div
                    onDragEnter={(e) => handleDrag(e, 'aadhaar')}
                    onDragLeave={(e) => handleDrag(e, 'aadhaar')}
                    onDragOver={(e) => handleDrag(e, 'aadhaar')}
                    onDrop={(e) => handleDrop(e, 'aadhaar')}
                    className={`rounded-2xl border p-5 transition relative flex flex-col justify-between ${
                      dragActiveField === 'aadhaar'
                        ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20'
                        : aadhaarFile
                        ? 'border-blue-200 bg-blue-50/30'
                        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
                            <CreditCard className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-sm text-slate-900 block leading-tight">
                              Aadhaar Card
                            </span>
                            <span className="text-[10px] text-slate-500">Government ID Proof</span>
                          </div>
                        </div>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          PDF, JPG, PNG
                        </span>
                      </div>

                      {/* Aadhaar Number Input */}
                      <div className="mb-4">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Aadhaar Number (12 Digits)
                        </label>
                        <input
                          type="text"
                          maxLength={14}
                          placeholder="XXXX XXXX XXXX"
                          value={aadhaarNumber}
                          onChange={handleAadhaarChange}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-white"
                        />
                      </div>
                    </div>

                    {/* Aadhaar Upload Box */}
                    <input
                      ref={aadhaarInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          if (validateFile(e.target.files[0])) setAadhaarFile(e.target.files[0]);
                        }
                      }}
                    />

                    {!aadhaarFile ? (
                      <button
                        type="button"
                        onClick={() => aadhaarInputRef.current && aadhaarInputRef.current.click()}
                        className="w-full py-4 px-3 border border-dashed border-slate-300 rounded-xl hover:border-blue-500 hover:bg-white transition text-center flex flex-col items-center justify-center gap-1.5 group cursor-pointer"
                      >
                        <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition" />
                        <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-600">
                          Click to browse or drop file here
                        </span>
                        <span className="text-[10px] text-slate-400">Max size up to 25 MB</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-blue-200 shadow-2xs">
                        <div className="flex items-center gap-2.5 truncate">
                          <FileCheck2 className="w-5 h-5 text-blue-600 shrink-0" />
                          <div className="truncate text-left">
                            <span className="text-xs font-bold text-slate-900 block truncate">
                              {aadhaarFile.name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {(aadhaarFile.size / 1024 / 1024).toFixed(2)} MB
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAadhaarFile(null);
                            if (aadhaarInputRef.current) aadhaarInputRef.current.value = '';
                          }}
                          className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition ml-2"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Card B: PAN Card */}
                  <div
                    onDragEnter={(e) => handleDrag(e, 'pan')}
                    onDragLeave={(e) => handleDrag(e, 'pan')}
                    onDragOver={(e) => handleDrag(e, 'pan')}
                    onDrop={(e) => handleDrop(e, 'pan')}
                    className={`rounded-2xl border p-5 transition relative flex flex-col justify-between ${
                      dragActiveField === 'pan'
                        ? 'border-purple-500 bg-purple-50/60 ring-2 ring-purple-500/20'
                        : panFile
                        ? 'border-purple-200 bg-purple-50/30'
                        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold shadow-xs">
                            <CreditCard className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-sm text-slate-900 block leading-tight">
                              PAN Card
                            </span>
                            <span className="text-[10px] text-slate-500">Tax Identification</span>
                          </div>
                        </div>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          PDF, JPG, PNG
                        </span>
                      </div>

                      {/* PAN Number Input */}
                      <div className="mb-4">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          PAN Number (10 Characters)
                        </label>
                        <input
                          type="text"
                          maxLength={10}
                          placeholder="ABCDE1234F"
                          value={panNumber}
                          onChange={handlePanChange}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs uppercase focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-white"
                        />
                      </div>
                    </div>

                    {/* PAN Upload Box */}
                    <input
                      ref={panInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          if (validateFile(e.target.files[0])) setPanFile(e.target.files[0]);
                        }
                      }}
                    />

                    {!panFile ? (
                      <button
                        type="button"
                        onClick={() => panInputRef.current && panInputRef.current.click()}
                        className="w-full py-4 px-3 border border-dashed border-slate-300 rounded-xl hover:border-purple-500 hover:bg-white transition text-center flex flex-col items-center justify-center gap-1.5 group cursor-pointer"
                      >
                        <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-purple-600 transition" />
                        <span className="text-xs font-semibold text-slate-700 group-hover:text-purple-600">
                          Click to browse or drop file here
                        </span>
                        <span className="text-[10px] text-slate-400">Max size up to 25 MB</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-purple-200 shadow-2xs">
                        <div className="flex items-center gap-2.5 truncate">
                          <FileCheck2 className="w-5 h-5 text-purple-600 shrink-0" />
                          <div className="truncate text-left">
                            <span className="text-xs font-bold text-slate-900 block truncate">
                              {panFile.name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {(panFile.size / 1024 / 1024).toFixed(2)} MB
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPanFile(null);
                            if (panInputRef.current) panInputRef.current.value = '';
                          }}
                          className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition ml-2"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ─── SECTION 3: Additional / Supporting Document (Optional) ─── */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Additional Supporting Document <span className="text-slate-400 font-normal">(Optional)</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Document Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Utility Bill, Bank Passbook, GST Certificate"
                      value={otherTitle}
                      onChange={(e) => setOtherTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50/40 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Attach Document File
                    </label>

                    <input
                      ref={otherInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          if (validateFile(e.target.files[0])) setOtherFile(e.target.files[0]);
                        }
                      }}
                    />

                    {!otherFile ? (
                      <button
                        type="button"
                        onClick={() => otherInputRef.current && otherInputRef.current.click()}
                        className="w-full py-2.5 px-3 border border-dashed border-slate-300 rounded-xl hover:border-slate-400 hover:bg-slate-50 transition text-center flex items-center justify-center gap-2 text-xs font-medium text-slate-600"
                      >
                        <UploadCloud className="w-4 h-4 text-slate-400" />
                        Choose Document File (PDF, DOCX, JPG)
                      </button>
                    ) : (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center gap-2 truncate">
                          <FileCheck2 className="w-4 h-4 text-slate-600 shrink-0" />
                          <span className="font-semibold text-slate-800 truncate">{otherFile.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setOtherFile(null);
                            if (otherInputRef.current) otherInputRef.current.value = '';
                          }}
                          className="text-slate-400 hover:text-red-500 ml-2"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Optional Remarks Note */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Notes or Special Remarks <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Provide any additional reference number or notes for the reviewing officer..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 bg-slate-50/40 focus:bg-white"
                  />
                </div>
              </div>

              {/* ─── Bottom Actions & Verification Guarantee ─── */}
              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Encrypted transmission • Direct routing to Admin Review Queue</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Spinner size="sm" color="white" className="mr-1" />
                      Uploading Securely...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-1" />
                      Submit Documents for Review
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* ─── Global Footer ─── */}
      <footer className="py-6 border-t border-slate-200/80 bg-white/60 text-center text-xs text-slate-400 space-y-1">
        <p className="font-medium text-slate-500">
          © {new Date().getFullYear()} DocuVault Centralized Document Management System.
        </p>
        <p className="text-[11px] text-slate-400">
          All submitted identity records are protected under enterprise-grade cryptographic encryption.
        </p>
      </footer>
    </div>
  );
}
