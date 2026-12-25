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

const shopPhoto = "https://www.intracen.org/sites/default/files/styles/content_full/public/media/image/media_image/2022/07/29/shetrades_gambia1.jpg?itok=tETUjDUM";

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const error = params.error ? errorMessages[params.error] : undefined;
  const authReason = params.reason ? authReasonMessages[params.reason] ?? `Supabase sign-in error code: ${params.reason}` : undefined;
  return <main className="min-h-screen bg-white px-4 py-5 sm:px-8 sm:py-8">
    <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl overflow-hidden rounded-xl border border-[#e5eaf3] bg-white shadow-[0_20px_60px_-38px_rgba(7,23,70,.28)] sm:min-h-[calc(100vh-3.5rem)] lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden min-h-[650px] overflow-hidden bg-[#10234f] lg:block">
        <div role="img" aria-label="A welcoming modern retail store" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${shopPhoto})` }}/>
        <div className="absolute inset-0 bg-gradient-to-t from-[#071746]/95 via-[#071746]/30 to-[#071746]/10"/>
        <Link href="/" className="absolute left-9 top-8 rounded-xl bg-white/95 px-3 py-1"><Image src="/images/vendorlogo.png" alt="Vendora" width={150} height={84} className="h-12 w-auto object-contain"/></Link>
        <div className="absolute bottom-10 left-9 right-9 text-white"><p className="text-xs font-black uppercase tracking-[.2em] text-blue-200">Your business. Your brand.</p><h1 className="mt-3 max-w-lg text-4xl font-black leading-tight">Your online store is ready when you are.</h1><p className="mt-4 max-w-md text-sm leading-6 text-white/80">Log in to update your products, manage orders and keep your business moving.</p></div>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">
          <Link href="/" className="inline-flex lg:hidden"><Image src="/images/vendorlogo.png" alt="Vendora" width={180} height={101} priority className="h-14 w-auto object-contain"/></Link>
          <div className="mt-8 lg:mt-0"><div className="inline-flex rounded-full bg-[#edf3ff] px-3 py-1.5 text-xs font-semibold text-[#0755e8]">MERCHANT PORTAL</div><h2 className="mt-5 text-3xl font-black tracking-tight text-[#10234f]">Welcome back.</h2><p className="mt-2 text-sm leading-6 text-[#68758d]">Log in to continue managing your online store.</p></div>
          {params.message === "account-created" && <div role="status" className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">Your account is ready. Log in to continue your saved store setup.</div>}
          {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}{authReason && <p className="mt-2">{authReason}</p>}</div>}
          <form action="/auth/login" method="post" className="mt-8 space-y-5">
            <input type="hidden" name="next" value={next}/>
            <label className="block text-sm font-bold text-[#243657]">Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-[#dce3f0] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
            <label className="block text-sm font-bold text-[#243657]">Password<input name="password" type="password" required autoComplete="current-password" placeholder="Enter your password" className="mt-2 w-full rounded-xl border border-[#dce3f0] bg-[#fffdf9] px-4 py-3.5 text-sm outline-none transition focus:border-[#0755e8] focus:ring-4 focus:ring-blue-100"/></label>
            <button className="w-full rounded-xl bg-[#0755e8] py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0647c5]">Log in to Vendora <span aria-hidden="true">→</span></button>
          </form>
          <p className="mt-7 text-center text-sm text-[#68758d]">New to Vendora? <Link href="/signup" className="font-black text-[#0755e8] hover:underline">Create an account</Link></p>
          <p className="mt-10 text-center text-xs font-semibold text-[#98a2b5]">© {new Date().getFullYear()} Vendora.gm · Your business. Your online store.</p>
        </div>
      </section>
    </div>
  </main>;
}
