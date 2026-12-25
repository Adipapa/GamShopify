import Image from "next/image";
import Link from "next/link";

type LoginPageProps = { searchParams: Promise<{ error?: string; message?: string; next?: string; reason?: string }> };
const errorMessages: Record<string, string> = {
  missing: "Enter your email address and password.",
  invalid: "The email address or password is incorrect.",
  setup: "We could not complete login because authentication is not configured correctly. Please try again later.",
  callback: "The email confirmation link is invalid, expired or already used. Please request a new confirmation email."
};
const authReasonMessages: Record<string, string> = {
  invalid_credentials: "Supabase rejected this email/password combination. Confirm that this account exists in the Supabase project configured for this environment and that the password is correct.",
  email_not_confirmed: "Supabase says this email address has not been confirmed.",
  user_not_found: "Supabase could not find this account in the configured project.",
  auth_rejected: "Supabase rejected the sign-in. Check the server log for the detailed reason."
};
function safeNextPath(value?: string) { return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard"; }

const heroImage = "https://drive.google.com/thumbnail?id=1XXs3-6viKLUUZCIAZD7GFeVeViQ1D3Ej&sz=w1800";

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const error = params.error ? errorMessages[params.error] : undefined;
  const authReason = params.reason ? authReasonMessages[params.reason] ?? `Supabase sign-in error code: ${params.reason}` : undefined;

  return <main className="min-h-screen bg-white text-[#071746]">
    <header className="border-b border-[#e5eaf3] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Link href="/" aria-label="Vendora home"><Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className="h-12 w-auto object-contain"/></Link>
        <div className="flex items-center gap-2 text-sm"><Link href="/" className="rounded-lg px-3 py-2 font-medium text-[#53617d] hover:bg-[#f4f7ff]">Home</Link><Link href="/signup" className="rounded-lg bg-[#0755e8] px-4 py-2.5 font-semibold text-white hover:bg-[#0647c5]">Create a store</Link></div>
      </div>
    </header>

    <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-16">
      <div className="min-w-0">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#edf3ff] px-4 py-2 text-xs font-semibold uppercase tracking-[.1em] text-[#0755e8]"><span aria-hidden="true">🇬🇲</span> Made for businesses in The Gambia</div>
        <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-[1.06] tracking-[-.04em] sm:text-5xl lg:text-6xl">Your business. Your brand. <span className="text-[#0755e8]">Your online store.</span></h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[#53617d] sm:text-lg sm:leading-8">Log in to manage products, review customer orders and keep your business moving from one simple dashboard.</p>
        <div className="relative mt-8 aspect-[5/3] overflow-hidden rounded-xl bg-[#edf3ff]">
          <Image src={heroImage} alt="Gambian entrepreneur and local retail business" fill priority sizes="(max-width: 1024px) 100vw, 55vw" unoptimized className="object-cover"/>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071746]/75 to-transparent px-5 pb-5 pt-16 sm:px-7 sm:pb-7"><p className="text-sm font-semibold text-white">Made for local businesses. Built to grow with you.</p></div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md rounded-xl border border-[#e5eaf3] bg-white p-6 shadow-[0_20px_60px_-42px_rgba(7,23,70,.35)] sm:p-8">
        <div className="inline-flex rounded-full bg-[#edf3ff] px-3 py-1.5 text-xs font-semibold text-[#0755e8]">MERCHANT PORTAL</div>
        <h2 className="mt-5 text-3xl font-semibold tracking-tight text-[#071746]">Welcome back.</h2>
        <p className="mt-2 text-sm leading-6 text-[#68758d]">Log in to continue managing your online store.</p>
        {params.message === "account-created" && <div role="status" className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">Your account is ready. Log in to continue your saved store setup.</div>}
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}{authReason && <p className="mt-2">{authReason}</p>}</div>}
        <form action="/auth/login" method="post" className="mt-7 space-y-5">
          <input type="hidden" name="next" value={next}/>
          <label className="block text-sm font-semibold text-[#243657]">Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-lg border border-[#dce3f0] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
          <label className="block text-sm font-semibold text-[#243657]">Password<input name="password" type="password" required autoComplete="current-password" placeholder="Enter your password" className="mt-2 w-full rounded-lg border border-[#dce3f0] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
          <button className="w-full rounded-lg bg-[#0755e8] py-4 text-sm font-semibold text-white transition hover:bg-[#0647c5]">Log in to Vendora <span aria-hidden="true">→</span></button>
        </form>
        <p className="mt-7 text-center text-sm text-[#68758d]">New to Vendora? <Link href="/signup" className="font-semibold text-[#0755e8] hover:underline">Create an account</Link></p>
      </div>
    </section>
    <footer className="border-t border-[#e9edf5] py-6"><div className="mx-auto flex max-w-7xl justify-between px-5 text-xs font-semibold text-[#748099] sm:px-8"><span>© {new Date().getFullYear()} Vendora.gm</span><span>Made for businesses in The Gambia.</span></div></footer>
  </main>;
}
