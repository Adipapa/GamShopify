import Image from "next/image";
import Link from "next/link";

type SignupPageProps = { searchParams: Promise<{ error?: string; stage?: string; reason?: string }> };
const errorMessages: Record<string, string> = {
  invalid: "Enter your name, a valid email address and a password of at least 10 characters.",
  signup: "We couldn't create your account. Review the message below and try again.",
  profile: "Your login was created, but we could not create your merchant profile. Please contact support.",
  store: "Your merchant profile was created, but your store setup failed. Please contact support.",
  setup: "Account setup failed unexpectedly. Please try again later."
};

const signupReasonMessages: Record<string, string> = {
  email_exists: "An account already uses this email address. Log in instead, or use a different email.",
  invalid_email: "That email address doesn't look valid. Check for typing errors.",
  weak_password: "Choose a stronger password with at least 10 characters.",
  rate_limited: "Too many account attempts were made. Wait a few minutes and try again.",
  signup_disabled: "New account registration is temporarily unavailable. Please contact Vendora support."
};

const heroImage = "/images/hero.jpeg";

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const message = params.error ? errorMessages[params.error] : undefined;

  return <main className="min-h-screen bg-white text-[#071746]">
    <header className="border-b border-[#e5eaf3] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Link href="/" aria-label="Vendora home"><Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className="h-12 w-auto object-contain"/></Link>
        <div className="flex items-center gap-2 text-sm"><Link href="/" className="rounded-lg px-3 py-2 font-medium text-[#53617d] hover:bg-[#f4f7ff]">Home</Link><Link href="/login" className="rounded-lg border border-[#dce3f0] px-4 py-2.5 font-semibold text-[#0755e8] hover:bg-[#f4f7ff]">Log in</Link></div>
      </div>
    </header>

    <section className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[.9fr_1.1fr] lg:gap-16 lg:py-14">
      <div className="min-w-0 lg:sticky lg:top-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#edf3ff] px-4 py-2 text-xs font-semibold uppercase tracking-[.1em] text-[#0755e8]"><span aria-hidden="true">🇬🇲</span> Made for businesses in The Gambia</div>
        <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.06] tracking-[-.04em] sm:text-5xl">Give your business a home <span className="text-[#0755e8]">online.</span></h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[#53617d]">Create your storefront, showcase your products and start building your online presence with Vendora.</p>
        <div className="relative mt-8 aspect-[5/3] overflow-hidden rounded-xl bg-[#edf3ff]">
          <Image src={heroImage} alt="Gambian entrepreneur and local retail business" fill priority sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover"/>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071746]/75 to-transparent px-5 pb-5 pt-16 sm:px-7 sm:pb-7"><p className="text-sm font-semibold text-white">Your brand. Your products. Your store.</p></div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-xl rounded-xl border border-[#e5eaf3] bg-white p-6 shadow-[0_20px_60px_-42px_rgba(7,23,70,.35)] sm:p-8">
        <div className="inline-flex rounded-full bg-[#edf3ff] px-3 py-1.5 text-xs font-semibold text-[#0755e8]">FREE TO JOIN</div>
        <h2 className="mt-5 text-3xl font-semibold tracking-tight text-[#071746]">Create your account.</h2>
        <p className="mt-2 text-sm leading-6 text-[#68758d]">A few details to get your online store started.</p>
        {message && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{message}{params.reason && signupReasonMessages[params.reason] && <p className="mt-2">{signupReasonMessages[params.reason]}</p>}{params.error === "setup" && params.stage && <p className="mt-1 text-xs">Reference stage: {params.stage}</p>}</div>}
        <form action="/auth/signup" method="post" className="mt-7 space-y-4">
          <label className="block text-sm font-semibold text-[#243657]">Your name<input name="name" required autoComplete="name" placeholder="Your full name" className="mt-2 w-full rounded-lg border border-[#dce3f0] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
          <label className="block text-sm font-semibold text-[#243657]">Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-lg border border-[#dce3f0] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
          <fieldset className="rounded-lg border border-[#dce3f0] bg-white p-4">
            <legend className="px-1 text-sm font-semibold text-[#243657]">Payment preferences (optional)</legend>
            <p className="mb-3 text-xs leading-5 text-[#68758d]">Tell us how you expect customers to pay. You can configure payment settings later; selecting an option does not activate it.</p>
            <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-[#243657]"><input type="checkbox" name="preferredPaymentMethods" value="modem_pay" defaultChecked className="h-4 w-4"/> Online payments through Modem Pay</label>
            <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-[#243657]"><input type="checkbox" name="preferredPaymentMethods" value="cash_on_delivery" className="h-4 w-4"/> Cash / direct payment on delivery</label>
            <label className="flex items-center gap-3 py-1.5 text-sm font-medium text-[#243657]"><input type="checkbox" name="preferredPaymentMethods" value="cash_on_pickup" className="h-4 w-4"/> Cash / direct payment on pickup</label>
          </fieldset>
          <label className="block text-sm font-semibold text-[#243657]">Password<input name="password" type="password" minLength={10} required autoComplete="new-password" placeholder="At least 10 characters" className="mt-2 w-full rounded-lg border border-[#dce3f0] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/><span className="mt-1.5 block text-xs font-medium text-[#8994a8]">Use at least 10 characters.</span></label>
          <button className="w-full rounded-lg bg-[#0755e8] py-4 text-sm font-semibold text-white transition hover:bg-[#0647c5]">Create account & start setup <span aria-hidden="true">→</span></button>
        </form>
        <p className="mt-7 text-center text-sm text-[#68758d]">Already registered? <Link href="/login" className="font-semibold text-[#0755e8] hover:underline">Log in</Link></p>
      </div>
    </section>
    <footer className="border-t border-[#e9edf5] py-6"><div className="mx-auto flex max-w-7xl justify-between px-5 text-xs font-semibold text-[#748099] sm:px-8"><span>© {new Date().getFullYear()} Vendora.gm</span><span>Made for businesses in The Gambia.</span></div></footer>
  </main>;
}
