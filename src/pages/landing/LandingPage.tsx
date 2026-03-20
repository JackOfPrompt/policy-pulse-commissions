import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, CalendarCheck, IndianRupee, Target, Laptop, DoorOpen,
  Menu, X, Star, Phone, Mail, Globe, Linkedin, Twitter,
  Check, ChevronRight,
} from 'lucide-react';

/* ─── Count-up hook ─── */
function useCountUp(target: number, duration = 1500) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const start = performance.now();
      const animate = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.floor(eased * target));
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
      observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration]);
  return { count, ref };
}

/* ─── Scroll reveal hook ─── */
function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('revealed'); }),
      { threshold: 0.1 }
    );
    document.querySelectorAll('.feature-card').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

/* ─── Data ─── */
const FEATURES = [
  {
    icon: MapPin, color: 'bg-indigo-500', lightColor: 'bg-indigo-100', textColor: 'text-indigo-600',
    title: 'GPS-Powered Attendance',
    body: 'Employees punch in/out with a selfie and live GPS location via Ola Maps. No proxy punching. No buddy punching. Real-time daily reports for HR.',
    tags: ['Ola Maps', 'Selfie Verification', 'Anti-Spoofing'],
  },
  {
    icon: CalendarCheck, color: 'bg-emerald-500', lightColor: 'bg-emerald-100', textColor: 'text-emerald-600',
    title: 'Leave Management, Simplified',
    body: 'Apply, approve, reject — with sandwich rule, comp-off, carry-forward. Your team sees balances in real time. No WhatsApp groups. No Excel sheets.',
    tags: ['Sandwich Rule', 'Comp Off', 'Auto Carry-Forward'],
  },
  {
    icon: IndianRupee, color: 'bg-amber-500', lightColor: 'bg-amber-100', textColor: 'text-amber-600',
    title: 'India-Ready Payroll Engine',
    body: 'Auto-calculate PF (12%), ESIC (0.75%), TDS as per new tax regime. Generate payslips in one click. Export PF ECR, ESIC challan. Full compliance, zero stress.',
    tags: ['PF • ESIC • TDS', 'New Tax Regime', 'Payslip PDF'],
  },
  {
    icon: Target, color: 'bg-purple-500', lightColor: 'bg-purple-100', textColor: 'text-purple-600',
    title: 'Performance That Actually Works',
    body: 'Set OKRs, track progress with drag-to-update sliders. Manager reviews, self assessments, 360° feedback. See who\'s on track — and who needs support.',
    tags: ['OKR Tracking', '360° Reviews', 'Manager Insights'],
  },
  {
    icon: Laptop, color: 'bg-teal-500', lightColor: 'bg-teal-100', textColor: 'text-teal-600',
    title: 'Know Where Your Assets Are',
    body: 'Assign laptops, SIM cards, access cards to employees. Track condition, get return alerts at exit. Full assignment history. No more lost equipment.',
    tags: ['Assign & Return', 'Exit Alerts', 'Condition Tracking'],
  },
  {
    icon: DoorOpen, color: 'bg-rose-500', lightColor: 'bg-rose-100', textColor: 'text-rose-600',
    title: 'Smooth Offboarding, Every Time',
    body: 'Resignation → notice period → exit checklist → F&F settlement. Auto-create tasks for IT, HR, Finance. Exit interview recording. Attrition analytics.',
    tags: ['Notice Period', 'Exit Checklist', 'F&F Calculator'],
  },
];

const MODULES = [
  { id: 'attendance', icon: '📍', label: 'Attendance', color: '#1B4FE8', headline: 'GPS Attendance with Selfie Verification', description: 'Employees punch in/out from their phone or desktop with a real-time GPS location captured via Ola Maps and a mandatory selfie. The system validates they are within the office radius, calculates late arrivals automatically, and gives HR a live daily dashboard.', highlights: ['Ola Maps geotagging — accurate to 10 meters', 'Selfie capture with anti-spoofing detection', 'Auto late-mark after grace period', 'WFH punch support with location logging', 'Real-time HR daily report with selfie thumbnails', 'Monthly attendance register — one-click export'], mockup_color: '#EEF3FD', stat: { value: '0%', label: 'Proxy punching' } },
  { id: 'leave', icon: '🌴', label: 'Leave Management', color: '#10B981', headline: 'Leave That Manages Itself', description: 'Employees apply from any device. Managers get instant notifications and approve or reject in two clicks. Sandwich rule, comp-off, carry-forward — all automated.', highlights: ['Multiple leave types: AL, SL, CL, Comp Off, LOP', 'Sandwich rule & carry-forward automation', 'Team leave calendar for planning', 'Leave balance cards with circular progress', 'Approval workflow with rejection notes', 'Auto-fill attendance on leave approval'], mockup_color: '#ECFDF5', stat: { value: '3 clicks', label: 'to approve leave' } },
  { id: 'payroll', icon: '💰', label: 'Payroll', color: '#F5A623', headline: 'Indian Payroll, Done Right', description: 'Run payroll for your entire company in minutes. The engine automatically calculates Basic, HRA, Special Allowance, PF (12%), ESIC (0.75%), and TDS as per the new tax regime.', highlights: ['New Tax Regime FY 2025-26 TDS calculation', 'PF & ESIC auto-computation with statutory caps', 'Attendance-linked proration (LOP auto-deduction)', 'Loan & advance deductions in payslip', 'Payslip PDF generation & email delivery', 'PF ECR format export for EPFO upload'], mockup_color: '#FFFBF5', stat: { value: '< 5 min', label: 'to run payroll' } },
  { id: 'employees', icon: '👥', label: 'Employee Management', color: '#8B5CF6', headline: 'Your Complete Employee Database', description: 'One profile for everything — personal info, job details, documents, bank account, PF/ESIC numbers, emergency contacts. Org chart, department hierarchy, manager reporting structure.', highlights: ['Complete employee profile with 40+ fields', 'Document uploads (offer letter, KYC, payslips)', 'Org chart with manager-hierarchy drill-down', 'Onboarding checklist auto-assigned on joining', 'Probation tracking with auto-confirmation', 'Exit management with F&F calculator'], mockup_color: '#F5F3FF', stat: { value: '40+', label: 'employee data fields' } },
  { id: 'assets', icon: '💻', label: 'Asset Management', color: '#06B6D4', headline: 'Always Know Where Your Assets Are', description: 'Assign laptops, phones, SIM cards, access cards to employees. Track condition, warranty expiry, and assignment history.', highlights: ['Asset inventory with purchase & warranty tracking', 'One-click assign & return with condition notes', 'Acknowledgement signature from employee', 'Auto-alert on employee exit for pending assets', 'Asset history timeline per device', 'Export asset register as CSV'], mockup_color: '#ECFEFF', stat: { value: '0', label: 'assets lost' } },
  { id: 'performance', icon: '🎯', label: 'Performance', color: '#EC4899', headline: 'OKRs That Actually Get Done', description: 'Create performance cycles, set OKRs with weightages, track progress. Self-assessments, manager reviews, 360° feedback — in a structured workflow.', highlights: ['OKR/Goal setting with weightage', 'Progress tracking with drag slider', 'Self assessment + manager review workflow', '360° peer feedback (optional)', 'Rating distribution analytics', 'Cycle-based history for trends'], mockup_color: '#FDF2F8', stat: { value: '3x', label: 'better goal completion' } },
  { id: 'announcements', icon: '📢', label: 'Announcements', color: '#14B8A6', headline: 'Everyone Stays in the Loop', description: 'Post announcements to all employees, specific departments, or individuals. Pinned announcements stay at top. Track who has read what.', highlights: ['Targeted: all / department / individual', 'Pinned announcements stay visible', 'Read tracking per employee', 'Auto birthday & anniversary wishes', 'Attachment support (PDF, images)', 'Notification bell in top bar'], mockup_color: '#F0FDFA', stat: { value: '100%', label: 'read rate on urgent' } },
  { id: 'billing', icon: '🧾', label: 'Billing', color: '#6366F1', headline: 'Transparent, Honest Billing', description: 'Pay exactly ₹1 per active employee per day. Auto-calculated monthly invoice with 18% GST. Pay online via PhonePe — UPI, cards, netbanking.', highlights: ['₹1/employee/day — no hidden charges', 'Minimum billing ₹500/month', 'PhonePe payment — UPI, cards, netbanking', 'Auto-invoice on 1st of every month', 'GST-compliant invoices (18%)', 'Plan upgrades without downtime'], mockup_color: '#EEF2FF', stat: { value: '₹1', label: 'per employee per day' } },
];

const PLANS = [
  { name: 'Starter', tagline: 'Perfect for small teams', price: '₹1', unit: '/emp/day', min: '₹500/mo minimum', maxEmployees: 'Up to 50 employees', color: '#1B4FE8', highlight: false, features: ['✓ Employee management', '✓ GPS attendance + selfie', '✓ Leave management', '✓ Asset tracking', '✓ Announcements', '✓ Basic reports', '✗ Payroll engine', '✗ Performance OKRs'], cta: 'Start Free Trial' },
  { name: 'Growth', tagline: 'Most popular for SMEs', price: '₹1', unit: '/emp/day', min: '₹1,000/mo minimum', maxEmployees: 'Up to 200 employees', color: '#F5A623', highlight: true, features: ['✓ Everything in Starter', '✓ Full payroll engine', '✓ PF, ESIC, TDS auto-calc', '✓ Payslip PDF + email', '✓ Performance & OKRs', '✓ Exit management', '✓ Compliance reports', '✓ Priority support'], cta: 'Start Free Trial' },
  { name: 'Enterprise', tagline: 'For larger organisations', price: '₹0.90', unit: '/emp/day', min: '₹2,000/mo minimum', maxEmployees: 'Unlimited employees', color: '#8B5CF6', highlight: false, features: ['✓ Everything in Growth', '✓ Volume discount (₹0.90)', '✓ Dedicated account manager', '✓ Custom integrations', '✓ SLA guarantee', '✓ On-site training', '✓ Custom reports', '✓ White-label option'], cta: 'Contact Sales' },
];

const STEPS = [
  { number: '01', icon: '🏢', title: 'Register your company', body: 'Enter company name, pick a plan, start your 30-day free trial. No credit card needed.', time: '2 minutes' },
  { number: '02', icon: '⚙️', title: 'Configure your policies', body: 'Set working hours, leave policies, office locations for geo-attendance. Defaults are already set for Indian SMEs.', time: '3 minutes' },
  { number: '03', icon: '👥', title: 'Add your employees', body: 'Import via Excel or add manually. Each employee gets an invite email to set up their account.', time: '5 minutes' },
  { number: '04', icon: '🚀', title: 'Go live!', body: "Employees start punching in from day one. HR sees real-time dashboards. You're done.", time: "You're live" },
];

const TESTIMONIALS = [
  { quote: "We switched from Excel attendance to WorkNest. The GPS selfie punch-in stopped proxy attendance completely. Our HR team saves 2 days every month on payroll.", name: "Rajesh Sharma", role: "HR Manager", company: "Hyderabad Manufacturing Co.", employees: "142 employees", color: "#1B4FE8", initials: "RS" },
  { quote: "₹1 per employee per day is unbelievably affordable. We were paying ₹4,000/month for basic HRMS. WorkNest gives us 10x more features at half the price.", name: "Priya Nair", role: "Co-Founder & CEO", company: "TechServe Solutions", employees: "38 employees", color: "#10B981", initials: "PN" },
  { quote: "The payroll module saved us from a compliance nightmare. PF, ESIC, TDS — all calculated automatically. Our CA was impressed with the ECR export format.", name: "Mohammed Farooq", role: "Director — Finance", company: "Gulf Exports Pvt Ltd", employees: "87 employees", color: "#F5A623", initials: "MF" },
];

/* ═══════════════════════════════════════════════════════════ */

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [empSlider, setEmpSlider] = useState(50);

  useScrollReveal();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const scrollTo = useCallback((id: string) => {
    setMobileMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const monthlyCost = Math.max(empSlider * 30, 500);

  const stat1 = useCountUp(200);
  const stat2 = useCountUp(10);

  return (
    <div className="min-h-screen bg-white overflow-x-hidden" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* ─── NAVBAR ─── */}
      <header
        className={`fixed top-0 w-full z-50 transition-all duration-300 border-b ${
          scrolled ? 'bg-white/95 backdrop-blur-sm shadow-sm border-gray-100' : 'bg-white border-gray-100'
        }`}
        style={{ height: 68 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-full">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#1B4FE8] flex items-center justify-center text-white font-bold text-sm" style={{ fontFamily: "'Sora', sans-serif" }}>W</div>
            <span className="text-xl font-bold text-[#0D1117]" style={{ fontFamily: "'Sora', sans-serif" }}>WorkNest</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {['Features', 'Modules', 'Pricing', 'Contact'].map(l => (
              <button key={l} onClick={() => scrollTo(l.toLowerCase())} className="text-sm font-medium text-[#4A5568] hover:text-[#1B4FE8] transition-colors">
                {l}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <button onClick={() => navigate('/login')} className="text-sm font-medium text-[#4A5568] hover:text-[#1B4FE8] px-4 py-2 transition-colors">Login</button>
            <button onClick={() => navigate('/register')} className="text-sm font-semibold text-white bg-[#1B4FE8] hover:bg-[#0F2D8A] px-5 py-2.5 rounded-xl transition-all duration-200">
              Start Free Trial
            </button>
          </div>

          <button className="md:hidden p-2" onClick={() => setMobileMenu(!mobileMenu)}>
            {mobileMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-3">
            {['Features', 'Modules', 'Pricing', 'Contact'].map(l => (
              <button key={l} onClick={() => scrollTo(l.toLowerCase())} className="block w-full text-left text-sm font-medium text-[#4A5568] py-2">{l}</button>
            ))}
            <div className="flex gap-3 pt-2">
              <button onClick={() => navigate('/login')} className="flex-1 text-sm font-medium border border-gray-200 py-2.5 rounded-xl">Login</button>
              <button onClick={() => navigate('/register')} className="flex-1 text-sm font-semibold text-white bg-[#1B4FE8] py-2.5 rounded-xl">Free Trial</button>
            </div>
          </div>
        )}
      </header>

      {/* ─── HERO ─── */}
      <section className="hero-bg min-h-screen flex items-center relative overflow-hidden pt-[68px]">
        <div className="absolute top-20 right-0 w-[500px] h-[500px] rounded-full bg-white/5 blur-3xl" />
        <div className="absolute bottom-20 left-0 w-[300px] h-[300px] rounded-full bg-[#F5A623]/10 blur-3xl" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 relative z-10 grid lg:grid-cols-[55%_45%] gap-12 items-center">
          {/* Left */}
          <div>
            <div className="animate-fade-up inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/20 rounded-full px-4 py-1.5 text-white/90 text-sm mb-8">
              <span className="w-2 h-2 rounded-full bg-[#F5A623] animate-pulse" />
              Trusted by 200+ SMEs across India
            </div>

            <h1 className="animate-fade-up animate-fade-up-1 text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-white leading-[1.1] mb-6" style={{ fontFamily: "'Sora', sans-serif" }}>
              The HRMS that fits<br />every business{' '}
              <span className="relative inline-block">
                budget.
                <svg className="absolute -bottom-2 left-0 w-full" height="8" viewBox="0 0 200 8">
                  <path d="M0,6 Q50,0 100,6 Q150,12 200,6" stroke="#F5A623" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="animate-fade-up animate-fade-up-2 text-white/80 text-lg leading-relaxed mb-8 max-w-lg">
              Complete HR management — attendance, leave, payroll, assets & more. Built for Indian SMEs.
            </p>

            <div className="animate-fade-up animate-fade-up-3 flex items-baseline gap-3 my-8">
              <div className="flex items-start">
                <span className="text-[#F5A623] text-2xl mt-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>₹</span>
                <span className="font-bold text-white leading-none" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 88, letterSpacing: -3 }}>1</span>
              </div>
              <div className="text-white/70 text-lg leading-tight">
                <span className="block font-semibold text-white text-xl">per employee</span>
                <span className="block">per day</span>
                <span className="block text-sm mt-1">+ GST • No setup fee • Cancel anytime</span>
              </div>
            </div>

            <div className="animate-fade-up animate-fade-up-4 flex flex-wrap gap-4 mb-6">
              <button onClick={() => navigate('/register')} className="bg-[#F5A623] hover:bg-amber-500 text-white font-semibold px-8 py-4 rounded-2xl text-lg shadow-lg shadow-amber-500/30 transform hover:-translate-y-0.5 transition-all duration-200">
                Start Free 30-Day Trial →
              </button>
              <button className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-8 py-4 rounded-2xl text-lg backdrop-blur-sm transition-all duration-200">
                Watch Demo ▶
              </button>
            </div>

            <div className="animate-fade-up animate-fade-up-5 flex flex-wrap gap-x-6 gap-y-1 text-white/60 text-sm">
              <span>✓ No credit card required</span>
              <span>✓ 30-day free trial</span>
              <span>✓ Setup in 10 minutes</span>
            </div>
          </div>

          {/* Right — Dashboard Mockup */}
          <div className="hidden lg:block relative" style={{ transform: 'perspective(1200px) rotateY(-8deg) rotateX(3deg)' }}>
            <div className="bg-gray-800 rounded-t-2xl px-4 py-3 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <div className="flex-1 bg-gray-700 rounded-md h-6 mx-4 flex items-center px-3">
                <span className="text-gray-400 text-xs">app.worknest.in/dashboard</span>
              </div>
            </div>
            <div className="bg-white rounded-b-2xl overflow-hidden shadow-2xl" style={{ minHeight: 380 }}>
              <div className="flex h-full">
                <div className="w-12 bg-indigo-900 flex flex-col items-center py-4 gap-3">
                  {[true, false, false, false, false].map((active, i) => (
                    <div key={i} className={`w-7 h-7 rounded-lg ${active ? 'bg-indigo-500' : 'bg-white/20'}`} />
                  ))}
                </div>
                <div className="flex-1 p-5 bg-gray-50">
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {[
                      { label: 'Employees', value: '247', cls: 'bg-blue-500' },
                      { label: 'Present', value: '231', cls: 'bg-emerald-500' },
                      { label: 'On Leave', value: '9', cls: 'bg-amber-500' },
                      { label: 'Payroll', value: '₹18.4L', cls: 'bg-purple-500' },
                    ].map(s => (
                      <div key={s.label} className="bg-white rounded-xl p-3 shadow-sm">
                        <div className={`w-6 h-6 rounded-lg ${s.cls} mb-2`} />
                        <div className="text-gray-900 font-bold text-lg">{s.value}</div>
                        <div className="text-gray-400 text-xs">{s.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm mb-4">
                    <div className="text-gray-600 text-xs font-semibold mb-3">ATTENDANCE THIS WEEK</div>
                    <div className="flex items-end gap-2 h-20">
                      {[85, 92, 88, 95, 90, 87, 93].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full bg-indigo-500 rounded-t-sm" style={{ height: `${h * 0.8}%`, opacity: i === 3 ? 1 : 0.6 }} />
                          <span className="text-gray-400" style={{ fontSize: 9 }}>{['M','T','W','T','F','S','S'][i]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="text-gray-600 text-xs font-semibold mb-3">RECENT ACTIVITY</div>
                    {['Priya K. punched in', 'Rahul M. applied leave', 'Salary processed'].map((item, i) => (
                      <div key={i} className="flex items-center gap-2 py-1.5 border-b border-gray-50 last:border-0">
                        <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${i === 0 ? 'from-blue-400 to-indigo-500' : i === 1 ? 'from-amber-400 to-orange-500' : 'from-emerald-400 to-teal-500'}`} />
                        <span className="text-gray-600 text-xs">{item}</span>
                        <span className="ml-auto text-gray-300 text-xs">just now</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Floating cards */}
            <div className="absolute -right-8 top-16 bg-white rounded-2xl shadow-2xl p-3 flex items-center gap-3 w-52 animate-float">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center"><span className="text-emerald-600 text-lg">✓</span></div>
              <div><p className="text-gray-800 font-semibold text-sm">Leave Approved</p><p className="text-gray-400 text-xs">Rahul M. — 2 days AL</p></div>
            </div>
            <div className="absolute -left-10 bottom-20 bg-white rounded-2xl shadow-2xl p-3 flex items-center gap-3 w-52 animate-float-delayed">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center"><span className="text-amber-600 text-lg">₹</span></div>
              <div><p className="text-gray-800 font-semibold text-sm">Payroll Done</p><p className="text-gray-400 text-xs">247 employees • ₹18.4L</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── TRUST BAR ─── */}
      <section className="py-10 border-y border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-8">
          <div className="flex flex-wrap items-center gap-8 lg:gap-12">
            <div ref={stat1.ref} className="text-center">
              <p className="font-bold text-4xl text-[#1B4FE8]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{stat1.count}+</p>
              <p className="text-sm text-[#4A5568]">Companies</p>
            </div>
            <div className="w-px h-10 bg-gray-200 hidden sm:block" />
            <div ref={stat2.ref} className="text-center">
              <p className="font-bold text-4xl text-[#1B4FE8]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{stat2.count}</p>
              <p className="text-sm text-[#4A5568]">Modules</p>
            </div>
            <div className="w-px h-10 bg-gray-200 hidden sm:block" />
            <div className="text-center">
              <p className="font-bold text-4xl text-[#1B4FE8]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>₹1</p>
              <p className="text-sm text-[#4A5568]">/emp/day</p>
            </div>
            <div className="w-px h-10 bg-gray-200 hidden sm:block" />
            <div className="text-center">
              <p className="font-bold text-4xl text-[#1B4FE8]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>30 days</p>
              <p className="text-sm text-[#4A5568]">Free Trial</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 border border-amber-300 bg-amber-50 rounded-full px-4 py-2 text-sm font-medium text-amber-800">
            Made in India 🇮🇳 for Indian SMEs
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section id="features" className="py-24 bg-[#F7F9FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="inline-block bg-[#EEF3FD] text-[#1B4FE8] text-sm font-semibold px-4 py-1.5 rounded-full mb-4">Why teams love WorkNest</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0D1117] mb-4" style={{ fontFamily: "'Sora', sans-serif" }}>
              Everything you need to manage<br className="hidden sm:block" /> your people — nothing you don't.
            </h2>
            <p className="text-[#4A5568] max-w-2xl mx-auto">
              Built from the ground up for Indian businesses. Compliant with Indian labor laws, PF, ESIC, and TDS.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <div key={i} className="feature-card bg-white rounded-2xl p-7 border border-gray-100 shadow-sm hover:border-[#1B4FE8] hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                <div className={`w-12 h-12 rounded-xl ${f.lightColor} flex items-center justify-center mb-5`}>
                  <f.icon className={`h-6 w-6 ${f.textColor}`} />
                </div>
                <h3 className="text-lg font-bold text-[#0D1117] mb-2" style={{ fontFamily: "'Sora', sans-serif" }}>{f.title}</h3>
                <p className="text-sm text-[#4A5568] leading-relaxed mb-4">{f.body}</p>
                <div className="flex flex-wrap gap-2">
                  {f.tags.map(t => (
                    <span key={t} className="text-xs bg-gray-100 text-[#4A5568] px-2.5 py-1 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── MODULES ─── */}
      <section id="modules" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-16">
            <span className="inline-block bg-[#EEF3FD] text-[#1B4FE8] text-sm font-semibold px-4 py-1.5 rounded-full mb-4">10 Powerful Modules</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0D1117] mb-4" style={{ fontFamily: "'Sora', sans-serif" }}>
              One platform.<br />Every HR need covered.
            </h2>
            <p className="text-[#4A5568] max-w-lg">From hiring to retirement — WorkNest handles the complete employee lifecycle.</p>
          </div>

          <div className="grid lg:grid-cols-[280px_1fr] gap-8">
            {/* Tab list */}
            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 lg:sticky lg:top-24 lg:self-start">
              {MODULES.map((m, i) => (
                <button
                  key={m.id}
                  onClick={() => setActiveTab(i)}
                  className={`flex items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-left transition-all duration-200 ${
                    activeTab === i
                      ? 'bg-[#1B4FE8] text-white shadow-md'
                      : 'text-[#4A5568] hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xl">{m.icon}</span>
                  <span className="font-medium text-sm">{m.label}</span>
                  {activeTab === i && <ChevronRight className="ml-auto h-4 w-4" />}
                </button>
              ))}
            </div>

            {/* Content */}
            <div key={activeTab} className="animate-slide-in-right">
              <div className="rounded-3xl p-8 sm:p-10" style={{ background: MODULES[activeTab].mockup_color }}>
                <div className="flex items-center gap-4 mb-6">
                  <span className="text-4xl">{MODULES[activeTab].icon}</span>
                  <div>
                    <h3 className="text-2xl font-bold text-[#0D1117]" style={{ fontFamily: "'Sora', sans-serif" }}>{MODULES[activeTab].headline}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-3 h-3 rounded-full" style={{ background: MODULES[activeTab].color }} />
                      <span className="text-sm text-[#4A5568]">{MODULES[activeTab].label}</span>
                    </div>
                  </div>
                </div>

                <p className="text-[#4A5568] text-base leading-relaxed mb-8">{MODULES[activeTab].description}</p>

                <div className="grid sm:grid-cols-2 gap-3">
                  {MODULES[activeTab].highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5" style={{ background: MODULES[activeTab].color + '20' }}>
                        <div className="w-2 h-2 rounded-full" style={{ background: MODULES[activeTab].color }} />
                      </div>
                      <span className="text-sm text-gray-700">{h}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-6 border-t border-gray-200/50 flex flex-wrap items-center gap-4">
                  <div>
                    <span className="font-bold text-3xl" style={{ fontFamily: "'JetBrains Mono', monospace", color: MODULES[activeTab].color }}>{MODULES[activeTab].stat.value}</span>
                    <span className="text-[#4A5568] text-sm ml-2">{MODULES[activeTab].stat.label}</span>
                  </div>
                  <button onClick={() => navigate('/register')} className="ml-auto text-sm font-semibold px-5 py-2.5 rounded-xl text-white transition-all hover:opacity-90" style={{ background: MODULES[activeTab].color }}>
                    Try This Module →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── PRICING ─── */}
      <section id="pricing" className="py-24" style={{ background: '#FFFBF5' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 text-sm font-semibold px-4 py-1.5 rounded-full mb-4">
              <IndianRupee className="h-4 w-4" /> Simple, Honest Pricing
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0D1117] mb-4" style={{ fontFamily: "'Sora', sans-serif" }}>
              Pay for what you use.<br />Nothing more, ever.
            </h2>
            <p className="text-[#4A5568]">No setup fees. No hidden charges. Scale up as your team grows.</p>
          </div>

          {/* Price calculator */}
          <div className="bg-white rounded-3xl border-2 border-[#1B4FE8]/20 p-8 sm:p-10 shadow-xl shadow-blue-100/50 max-w-3xl mx-auto mb-16">
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-center">
              <div className="flex flex-col items-center">
                <span className="font-black text-5xl sm:text-7xl text-[#1B4FE8] leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>₹1</span>
                <span className="text-[#4A5568] text-sm mt-1">per day</span>
              </div>
              <span className="text-4xl sm:text-5xl text-gray-300 font-light">×</span>
              <div className="flex flex-col items-center">
                <span className="font-black text-5xl sm:text-7xl text-[#F5A623] leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{empSlider}</span>
                <span className="text-[#4A5568] text-sm mt-1">employees</span>
                <input type="range" min={5} max={500} step={5} value={empSlider} onChange={e => setEmpSlider(Number(e.target.value))} className="mt-3 w-40 accent-[#1B4FE8]" />
              </div>
              <span className="text-4xl sm:text-5xl text-gray-300 font-light">×</span>
              <div className="flex flex-col items-center">
                <span className="font-black text-5xl sm:text-7xl text-[#00C9A7] leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>30</span>
                <span className="text-[#4A5568] text-sm mt-1">days/month</span>
              </div>
              <span className="text-4xl sm:text-5xl text-gray-300 font-light">=</span>
              <div className="flex flex-col items-center bg-[#1B4FE8] rounded-2xl p-4 sm:p-6 text-white">
                <span className="text-sm opacity-70 mb-1">Monthly cost</span>
                <span className="font-black text-3xl sm:text-5xl leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>₹{monthlyCost.toLocaleString('en-IN')}</span>
                <span className="text-xs opacity-60 mt-1">+ 18% GST</span>
              </div>
            </div>
            <p className="text-center text-[#A0AEC0] text-sm mt-6">* Minimum billing ₹500/month regardless of team size</p>
          </div>

          {/* Plan cards */}
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 items-start max-w-5xl mx-auto">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative bg-white rounded-3xl border-2 ${
                  plan.highlight ? 'border-amber-400 shadow-2xl shadow-amber-100/50 md:-mt-4 md:scale-105' : 'border-gray-200 shadow-lg'
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-gradient-to-r from-amber-400 to-orange-400 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">MOST POPULAR</span>
                  </div>
                )}
                <div className="p-8">
                  <h3 className="text-2xl font-bold" style={{ fontFamily: "'Sora', sans-serif" }}>{plan.name}</h3>
                  <p className="text-[#4A5568] text-sm mt-1">{plan.tagline}</p>
                  <div className="my-6 flex items-baseline gap-1">
                    <span className="font-black text-5xl text-[#0D1117]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{plan.price}</span>
                    <span className="text-[#4A5568]">{plan.unit}</span>
                  </div>
                  <p className="text-xs text-[#A0AEC0] -mt-4 mb-6">{plan.min} • {plan.maxEmployees}</p>
                  <ul className="space-y-2.5 mb-8">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm">
                        <span className={f.startsWith('✓') ? 'text-emerald-500' : 'text-gray-300'}>{f.startsWith('✓') ? '✓' : '✗'}</span>
                        <span className={f.startsWith('✗') ? 'text-gray-400' : 'text-gray-700'}>{f.slice(2)}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => navigate(plan.cta === 'Contact Sales' ? '#contact' : '/register')}
                    className="w-full py-4 rounded-2xl font-semibold text-lg transition-all duration-200 text-white"
                    style={{
                      background: plan.highlight ? 'linear-gradient(90deg, #F5A623, #FF6B35)' : plan.color,
                      boxShadow: plan.highlight ? '0 8px 30px rgba(245,166,35,0.3)' : undefined,
                    }}
                  >
                    {plan.cta} →
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-[#A0AEC0] text-sm mt-10">
            30-day free trial • No credit card required • Cancel anytime<br />
            Indian data residency • 99.9% uptime SLA • GST-compliant invoicing
          </p>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0D1117]" style={{ fontFamily: "'Sora', sans-serif" }}>Up and running in 10 minutes</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((step, i) => (
              <div key={i} className="relative text-center lg:text-left">
                <span className="absolute -top-6 left-1/2 lg:left-0 -translate-x-1/2 lg:translate-x-0 text-7xl font-black text-gray-100 select-none" style={{ fontFamily: "'Sora', sans-serif" }}>{step.number}</span>
                <div className="relative z-10 pt-8">
                  <span className="text-4xl mb-4 block">{step.icon}</span>
                  <h3 className="text-lg font-bold text-[#0D1117] mb-2" style={{ fontFamily: "'Sora', sans-serif" }}>{step.title}</h3>
                  <p className="text-sm text-[#4A5568] mb-3">{step.body}</p>
                  <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1 rounded-full">{step.time}</span>
                </div>
                {i < 3 && <div className="hidden lg:block absolute top-1/2 -right-4 w-8 border-t-2 border-dashed border-gray-300" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TESTIMONIALS ─── */}
      <section className="py-20 bg-[#EEF3FD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0D1117] text-center mb-12" style={{ fontFamily: "'Sora', sans-serif" }}>
            Businesses that love WorkNest
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="bg-white rounded-2xl p-8 shadow-sm">
                <div className="flex gap-1 mb-4">
                  {Array(5).fill(0).map((_, j) => <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-[#4A5568] text-sm italic leading-relaxed mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: t.color }}>{t.initials}</div>
                  <div>
                    <p className="text-sm font-semibold text-[#0D1117]">{t.name}</p>
                    <p className="text-xs text-[#4A5568]">{t.role}, {t.company}</p>
                    <p className="text-xs text-[#A0AEC0]">{t.employees}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA BANNER ─── */}
      <section className="hero-bg py-20 relative" id="contact">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4" style={{ fontFamily: "'Sora', sans-serif" }}>Ready to modernise your HR?</h2>
          <p className="text-white/70 text-lg mb-8">
            Start your 30-day free trial today.<br />No credit card. No commitment. Cancel anytime.
          </p>
          <div className="flex flex-wrap justify-center gap-4 mb-6">
            <button onClick={() => navigate('/register')} className="bg-[#F5A623] hover:bg-amber-500 text-white font-semibold px-8 py-4 rounded-2xl text-lg shadow-lg shadow-amber-500/30 transition-all duration-200">
              Start Free Trial →
            </button>
            <button className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-8 py-4 rounded-2xl text-lg backdrop-blur-sm transition-all duration-200">
              Talk to Sales
            </button>
          </div>
          <p className="text-white/50 text-sm">₹1/employee/day • 30-day free trial • 10-minute setup</p>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="bg-[#0D1117] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-lg bg-[#1B4FE8] flex items-center justify-center text-white font-bold text-sm" style={{ fontFamily: "'Sora', sans-serif" }}>W</div>
                <span className="text-xl font-bold text-white" style={{ fontFamily: "'Sora', sans-serif" }}>WorkNest</span>
              </div>
              <p className="text-white/50 text-sm leading-relaxed mb-4">Complete HRMS for Indian SMEs</p>
              <div className="flex gap-3 mb-4">
                <a href="#" className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"><Linkedin className="h-4 w-4" /></a>
                <a href="#" className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"><Twitter className="h-4 w-4" /></a>
              </div>
              <p className="text-white/40 text-sm">Made with ❤️ in India 🇮🇳</p>
            </div>

            {/* Product */}
            <div>
              <h4 className="text-white/40 text-xs font-bold uppercase tracking-widest mb-4">Product</h4>
              <ul className="space-y-2.5">
                {['Features', 'Modules', 'Pricing', 'Changelog', 'API Docs'].map(l => (
                  <li key={l}><button onClick={() => scrollTo(l.toLowerCase())} className="text-white/60 hover:text-white text-sm transition-colors">{l}</button></li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-white/40 text-xs font-bold uppercase tracking-widest mb-4">Company</h4>
              <div className="text-white/50 text-sm leading-relaxed space-y-1">
                <p className="text-white/60 font-medium">Developed by</p>
                <p className="text-white/70 font-semibold">Lakshitha Tech Solutions Pvt Ltd</p>
                <p className="mt-2">Begumpet, Hyderabad</p>
                <p>Telangana - 500018</p>
                <div className="flex items-center gap-2 mt-3 text-white/80 hover:text-[#F5A623] transition-colors">
                  <Phone className="h-3.5 w-3.5" /> <a href="tel:8007278842">8007278842</a>
                </div>
                <div className="flex items-center gap-2 text-white/80 hover:text-[#F5A623] transition-colors">
                  <Mail className="h-3.5 w-3.5" /> <a href="mailto:info@lakshithatech.com">info@lakshithatech.com</a>
                </div>
                <div className="flex items-center gap-2 text-white/80 hover:text-[#F5A623] transition-colors">
                  <Globe className="h-3.5 w-3.5" /> <a href="https://www.lakshithatech.com" target="_blank" rel="noreferrer">www.lakshithatech.com</a>
                </div>
              </div>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-white/40 text-xs font-bold uppercase tracking-widest mb-4">Legal & Support</h4>
              <ul className="space-y-2.5">
                {['Privacy Policy', 'Terms of Service', 'Refund Policy', 'Support Center', 'Security'].map(l => (
                  <li key={l}><a href="#" className="text-white/60 hover:text-white text-sm transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 text-center">
            <p className="text-white/40 text-xs">© 2026 Lakshitha Tech Solutions Pvt Ltd. All rights reserved.</p>
            <p className="text-white/30 text-xs mt-1">WorkNest HRMS is a product of Lakshitha Tech Solutions.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
