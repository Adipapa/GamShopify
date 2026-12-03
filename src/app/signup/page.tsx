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

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const message = params.error ? errorMessages[params.error] : undefined;
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" aria-label="Vendora home" className="inline-flex"><Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className="h-14 w-auto object-contain" /></Link>
        <div className="mt-6 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">14-day free trial</div>
        <h1 className="mt-4 text-2xl font-black">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">Create your account and start building your webshop immediately. No separate login step.</p>
        {message && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{message}{params.error === "setup" && params.stage && <p className="mt-1 text-xs">Reference stage: {params.stage}</p>}</div>}
        <form action="/auth/signup" method="post" className="mt-7 space-y-4">
          <label className="block text-sm font-semibold">Your name<input name="name" required autoComplete="name" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-600"/></label>
          <label className="block text-sm font-semibold">Email address<input name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-600"/></label>
          <label className="block text-sm font-semibold">Password<input name="password" type="password" minLength={10} required autoComplete="new-password" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-600"/><span className="mt-1 block text-xs font-normal text-slate-500">Use at least 10 characters.</span></label>
          <button className="w-full rounded-xl bg-emerald-700 py-3.5 font-bold text-white">Create account & start setup</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link href="/login" className="font-bold text-emerald-700">Log in</Link></p>
      </section>
    </main>
  );
}
