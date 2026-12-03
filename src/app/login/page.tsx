import Image from "next/image";
import Link from "next/link";

type LoginPageProps = { searchParams: Promise<{ error?: string; message?: string; next?: string }> };
const errorMessages: Record<string, string> = {
  missing: "Enter your email address and password.",
  invalid: "The email address or password is incorrect.",
  setup: "We could not complete login because authentication is not configured correctly. Please try again later.",
  callback: "The email confirmation link is invalid, expired or already used. Please request a new confirmation email."
};
function safeNextPath(value?: string) { return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard"; }

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const error = params.error ? errorMessages[params.error] : undefined;
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" aria-label="Vendora home" className="inline-flex"><Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className="h-14 w-auto object-contain" /></Link>
        <h1 className="mt-8 text-2xl font-black">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-500">Log in to continue managing your online store.</p>
        {params.message === "account-created" && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Your account is ready. Log in to continue your saved store setup.</div>}
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
        <form action="/auth/login" method="post" className="mt-7 space-y-4">
          <input type="hidden" name="next" value={next}/>
          <label className="block text-sm font-semibold">Email address<input name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-600"/></label>
          <label className="block text-sm font-semibold">Password<input name="password" type="password" required autoComplete="current-password" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-600"/></label>
          <button className="w-full rounded-xl bg-emerald-700 py-3.5 font-bold text-white">Log in</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">New to Vendora? <Link href="/signup" className="font-bold text-emerald-700">Create an account</Link></p>
      </section>
    </main>
  );
}
