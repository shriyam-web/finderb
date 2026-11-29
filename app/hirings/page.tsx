import Link from 'next/link';
import { LEGAL_COMPANY } from '@/lib/legalContent';

const reasons = [
  {
    title: 'Work people actually use',
    text: 'FinderB is how people in India look up a nearby shop or service. The work shows up on a public listing, a search, or a review.',
  },
  {
    title: 'Room to own a problem',
    text: 'Teams are small. A person can take a piece of the product from the first version through to the people who use it.',
  },
  {
    title: 'A clear product',
    text: 'The job is local discovery: help a customer find the right business, and help that business be found.',
  },
] as const;

const benefits = [
  { title: 'Work from anywhere', text: 'Remote-friendly roles, with some jobs based in an Indian city.' },
  { title: 'Health cover', text: 'Medical cover for you and your family on eligible roles.' },
  { title: 'Learning budget', text: 'A yearly amount for courses, books, and conferences.' },
  { title: 'Leave', text: 'A trust-based leave policy. The work matters more than a fixed number of days.' },
] as const;

export default function HiringsPage() {
  return (
    <div className="finderb-single-font min-h-[calc(100dvh-6.75rem)] bg-[#fafaf9] lg:min-h-screen">
      <main className="mx-auto max-w-3xl px-5 pt-28 pb-20 sm:px-6 lg:pt-32">
        <header className="border-b border-neutral-200 pb-8">
          <p className="text-sm font-medium text-[#215481]">Careers</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
            Jobs at FinderB
          </h1>
          <p className="mt-4 text-base leading-7 text-neutral-600">
            FinderB is a local business directory for India. {LEGAL_COMPANY.name} lists open roles on this page when it is hiring.
          </p>
        </header>

        <section className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900">Why people join</h2>
          <div className="mt-4 divide-y divide-neutral-200 border-y border-neutral-200">
            {reasons.map((item) => (
              <div key={item.title} className="py-5">
                <h3 className="text-[15px] font-semibold text-neutral-900">{item.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-neutral-700">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="open-roles" className="mt-12 scroll-mt-28">
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900">Open roles</h2>
          <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-6">
            <p className="text-base font-semibold text-neutral-900">No openings currently</p>
            <p className="mt-2 text-[15px] leading-7 text-neutral-700">
              FinderB is not hiring for any role right now. Check this page again when a new role is posted.
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900">What a role includes</h2>
          <ul className="mt-4 space-y-4 text-[15px] leading-7 text-neutral-700">
            {benefits.map((item) => (
              <li key={item.title}>
                <span className="font-medium text-neutral-900">{item.title}.</span> {item.text}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 rounded-xl border border-neutral-200 bg-white p-6">
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900">No matching role</h2>
          <p className="mt-3 text-[15px] leading-7 text-neutral-700">
            You can still write. Send a short note and your CV through the contact page, and say which kind of work you want. We keep it for a later opening.
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex text-sm font-medium text-[#215481] underline underline-offset-2"
          >
            Send your CV
          </Link>
        </section>
      </main>
    </div>
  );
}
