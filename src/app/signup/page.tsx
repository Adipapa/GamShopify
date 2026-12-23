import Image from "next/image";
import Link from "next/link";

type SignupPageProps = { searchParams: Promise<{ error?: string; stage?: string }> };
const errorMessages: Record<string, string> = {
  invalid: "Enter your name, a valid email address and a password of at least 10 characters.",
  signup: "We could not create your account. The email may already be registered, or the signup request was rejected.",
  profile: "Your login was created, but we could not create your merchant profile. Please contact support.",
  store: "Your merchant profile was created, but your store setup failed. Please contact support.",
  setup: "Account setup failed unexpectedly. Please try again later."
};

const shopPhoto = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85";

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const message = params.error ? errorMessages[params.error] : undefined;
  return <main className="min-h-screen bg-[#fffdf9] p-4 sm:p-7">
    <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-[1.8rem] border border-[#e8edf6] bg-white shadow-[0_25px_80px_-35px_rgba(16,35,79,.35)] sm:min-h-[calc(100vh-3.5rem)] lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden min-h-[700px] overflow-hidden bg-[#10234f] lg:block">
        <div role="img" aria-label="A welcoming modern retail store" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${shopPhoto})` }}/>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c1d43]/95 via-[#0c1d43]/25 to-[#0c1d43]/10"/>
        <Link href="/" className="absolute left-9 top-8 rounded-xl bg-white/95 px-3 py-1"><Image src="/images/vendorlogo.png" alt="Vendora" width={150} height={84} className="h-12 w-auto object-contain"/></Link>
        <div className="absolute bottom-10 left-9 right-9 text-white"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">Start your 14-day free trial</p><h1 className="mt-3 max-w-lg text-4xl font-black leading-tight">Give your business a home online.</h1><p className="mt-4 max-w-md text-sm leading-6 text-white/80">Create your storefront, showcase your products and start building your online presence.</p></div>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">
          <Link href="/" className="inline-flex lg:hidden"><Image src="/images/vendorlogo.png" alt="Vendora" width={180} height={101} priority className="h-14 w-auto object-contain"/></Link>
          <div className="mt-8 lg:mt-0"><div className="inline-flex rounded-full bg-orange-50 px-3 py-1.5 text-xs font-black text-[#a75a00]">14-DAY FREE TRIAL</div><h2 className="mt-5 text-3xl font-black tracking-tight text-[#10234f]">Create your account.</h2><p className="mt-2 text-sm leading-6 text-[#68758d]">A few details to get your online store started.</p></div>
          {message && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{message}{params.error === "setup" && params.stage && <p className="mt-1 text-xs">Reference stage: {params.stage}</p>}</div>}
          <form action="/auth/signup" method="post" className="mt-8 space-y-4">
            <label className="block text-sm font-bold text-[#243657]">Your name<input name="name" required autoComplete="name" placeholder="Your full name" className="mt-2 w-full rounded-xl border border-[#dce3f0] bg-[#fffdf9] px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
            <label className="block text-sm font-bold text-[#243657]">Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-[#dce3f0] bg-[#fffdf9] px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
            <fieldset className="rounded-xl border border-[#dce3f0] bg-[#fffdf9] p-4">
              <legend className="px-1 text-sm font-bold text-[#243657]">Payment preferences (optional)</legend>
              <p className="mb-3 text-xs leading-5 text-[#68758d]">Tell us how you expect customers to pay. You can configure payment settings later; selecting an option does not activate it.</p>
              <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-[#243657]"><input type="checkbox" name="preferredPaymentMethods" value="modem_pay" defaultChecked className="h-4 w-4"/> Online payments through Modem Pay</label>
              <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-[#243657]"><input type="checkbox" name="preferredPaymentMethods" value="cash_on_delivery" className="h-4 w-4"/> Cash / direct payment on delivery</label>
              <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-[#243657]"><input type="checkbox" name="preferredPaymentMethods" value="cash_on_pickup" className="h-4 w-4"/> Cash / direct payment on pickup</label>
            </fieldset>
            <label className="block text-sm font-bold text-[#243657]">Password<input name="password" type="password" minLength={10} required autoComplete="new-password" placeholder="At least 10 characters" className="mt-2 w-full rounded-xl border border-[#dce3f0] bg-[#fffdf9] px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/><span className="mt-1.5 block text-xs font-medium text-[#8994a8]">Use at least 10 characters.</span></label>
            <button className="w-full rounded-xl bg-[#f49a16] py-4 text-sm font-black text-[#10234f] shadow-lg shadow-orange-900/10 transition hover:-translate-y-0.5 hover:bg-[#ffad35]">Create account & start setup <span aria-hidden="true">→</span></button>
          </form>
          <p className="mt-7 text-center text-sm text-[#68758d]">Already registered? <Link href="/login" className="font-black text-[#0755e8] hover:underline">Log in</Link></p>
          <p className="mt-8 text-center text-xs font-semibold text-[#98a2b5]">© {new Date().getFullYear()} Vendora.gm · Your business. Your online store.</p>
        </div>
      </section>
    </div>
  </main>;
}
