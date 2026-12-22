/**
 * The home page: Sitslot's waitlist page, a demand test for an app that isn't built. Its copy is approved word for word
 * in the test's plan (autonomy repo): change it there first. With PRICE_CLICK_PLANS set, plan cards sit above the form
 * (app/components/price-click.tsx); Sitslot leaves it off and states the planned price as text.
 */
import { data, Form, Link, useNavigation, useRouteLoaderData } from "react-router";

import { FormAlert } from "~/components/form-alert";
import { HolidayMockup } from "~/components/holiday-mockup";
import { PlanCards } from "~/components/price-click";
import { Turnstile } from "~/components/turnstile";
import { WhoRunsThis } from "~/components/who-runs-this";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { NativeSelect, NativeSelectOption } from "~/components/ui/native-select";
import { Textarea } from "~/components/ui/textarea";
import { getApp } from "~/lib/app-context.server";
import { site } from "~/lib/site";
import { trafficSource } from "~/lib/traffic";
import { BOOKING_TOOLS, HONEYPOT_FIELD, PRIVACY_EMAIL, WAITLIST_LIMITS, WAITLIST_QUESTION } from "~/lib/waitlist";
import { joinWaitlist } from "~/lib/waitlist.server";

import type { loader as rootLoader } from "../root";
import type { Route } from "./+types/home";

const STEPS = [
  {
    title: "Set your limit.",
    body: "Say how many visits you can take each day over a holiday. Share one request page with your clients; they see which days are open and which are full.",
  },
  {
    title: "Requests line up in your order.",
    body: "Regulars first, then by when they asked. You can move anyone by hand. You approve every booking; nothing is booked until you say yes.",
  },
  {
    title: "A cancellation offers itself.",
    body: "When a slot frees, the next client gets an email offer. If they say yes, you approve the booking. If they don't answer in time, it goes to the next one.",
  },
];

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    { title: site.name },
    { name: "description", content: site.description },
    // What a link to the page shows when it is pasted into a message. No og:url: some apps would swap the pasted link
    // for it and drop `?utm_source=`.
    { property: "og:title", content: `${site.name}: a holiday waitlist for pet sitters` },
    { property: "og:description", content: site.description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: site.name },
    { name: "twitter:card", content: "summary" },
    // Search engines may list the deployed page (it is the whole site), never a local copy.
    ...(loaderData?.indexable ? [] : [{ name: "robots", content: "noindex" }]),
  ];
}

export function loader({ request, context }: Route.LoaderArgs) {
  const { config } = getApp(context);
  const waitlist = config.features.waitlist
    ? {
        source: trafficSource(new URL(request.url).searchParams.get("utm_source")),
        turnstileSiteKey: config.turnstile?.siteKey ?? null,
        // The disclosed price click: only while PRICE_CLICK_PLANS is set (config refuses it beside checkout).
        ...(config.priceClick ? { plans: config.priceClick.plans } : {}),
      }
    : null;
  return { waitlist, indexable: config.appEnv !== "local" };
}

export async function action({ request, context }: Route.ActionArgs) {
  const app = getApp(context);
  if (!app.config.features.waitlist) throw data(null, { status: 404 });
  const result = await joinWaitlist(app, request, await request.formData());
  return result.joined ? result : data(result, { status: result.status });
}

export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  const { waitlist } = loaderData;
  const root = useRouteLoaderData<typeof rootLoader>("root");
  const signedIn = Boolean(root?.user);
  const publicSignup = root?.publicSignup !== false;
  return (
    <div className="flex flex-col gap-12 py-10 sm:py-16">
      <section className="flex flex-col items-start gap-6" aria-labelledby="home-heading">
        <h1 id="home-heading" className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Your holiday waitlist: regulars first, cancellations offered in order.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          For pet sitters: when you&apos;re full for Christmas, every cancellation turns into texts and callbacks.
          Sitslot will keep one list for each holiday and email a freed slot to the right client, in your order, while
          you work.
        </p>
        <Badge variant="secondary" className="h-auto rounded-sm py-1 text-sm whitespace-normal">
          Not built yet. Join the early list to shape it.
        </Badge>
        <div className="flex flex-wrap gap-3">
          {signedIn ? (
            <Button asChild size="lg">
              <Link to="/dashboard">Go to your dashboard</Link>
            </Button>
          ) : publicSignup ? (
            <>
              <Button asChild size="lg">
                <Link to="/sign-up">Create an account</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/sign-in">Sign in</Link>
              </Button>
            </>
          ) : null}
          {waitlist && !signedIn ? (
            <Button asChild size="lg" variant={publicSignup ? "ghost" : "default"}>
              <a href="#waitlist">Join the list</a>
            </Button>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-5" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-xl font-semibold">
          How it will work
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <Card className="h-full gap-2">
                <CardHeader>
                  <CardTitle>
                    <h3 className="font-semibold">
                      {index + 1}. {step.title}
                    </h3>
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-base">{step.body}</CardContent>
              </Card>
            </li>
          ))}
        </ol>
        <div className="mt-4">
          <HolidayMockup />
        </div>
      </section>

      <section className="flex max-w-xl flex-col gap-3" aria-labelledby="beside-heading">
        <h2 id="beside-heading" className="text-xl font-semibold">
          Works beside your booking tool
        </h2>
        <p>
          Keep using Time To Pet, Precise Petcare or whatever you use now. Sitslot will hold the holiday list; you enter
          the confirmed booking in your own tool as you do today.
        </p>
      </section>

      <section className="flex max-w-xl flex-col gap-3" aria-labelledby="price-heading">
        <h2 id="price-heading" className="text-xl font-semibold">
          Planned price
        </h2>
        <p>
          <strong className="text-2xl font-semibold">$8 a month</strong> for your business. Nothing to pay now.
        </p>
      </section>

      {waitlist ? (
        <>
          {waitlist.plans ? <PlanCards plans={waitlist.plans} waitlistFieldId="email" /> : null}
          <section
            id="waitlist"
            className="flex max-w-xl scroll-mt-4 flex-col gap-5"
            aria-labelledby="waitlist-heading"
          >
            <h2 id="waitlist-heading" className="text-xl font-semibold">
              Join the early-access list
            </h2>
            {actionData?.joined ? (
              <FormAlert tone="success" title="You're on the list">
                Thank you. {site.name} isn&apos;t built yet. If it gets built, we&apos;ll email you when it&apos;s
                ready.
              </FormAlert>
            ) : (
              <WaitlistForm waitlist={waitlist} actionData={actionData} />
            )}
            <WhoRunsThis />
          </section>
          <PrivacyNote priceClick={Boolean(waitlist.plans)} />
        </>
      ) : null}
    </div>
  );
}

function WaitlistForm({
  waitlist,
  actionData,
}: {
  waitlist: NonNullable<Route.ComponentProps["loaderData"]["waitlist"]>;
  actionData: Route.ComponentProps["actionData"];
}) {
  const navigation = useNavigation();
  const submitting = navigation.state !== "idle" && navigation.formMethod === "POST";
  const failed = actionData && !actionData.joined ? actionData : null;
  return (
    <Form method="post" preventScrollReset className="flex flex-col gap-6">
      {failed ? (
        <FormAlert tone="error" title="Couldn't add you yet">
          {failed.error}
        </FormAlert>
      ) : null}
      <input type="hidden" name="utmSource" value={waitlist.source} />
      {/* Honeypot: off screen, out of the tab order and hidden from screen readers. */}
      <div className="absolute -left-[10000px]" aria-hidden="true">
        <label htmlFor={HONEYPOT_FIELD}>Leave this empty</label>
        <input id={HONEYPOT_FIELD} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Business email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            spellCheck={false}
            maxLength={WAITLIST_LIMITS.email}
            defaultValue={failed?.values.email}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="name">Business name (optional)</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="organization"
            maxLength={WAITLIST_LIMITS.name}
            defaultValue={failed?.values.name}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="city">City (optional)</FieldLabel>
          <Input
            id="city"
            name="city"
            autoComplete="address-level2"
            maxLength={WAITLIST_LIMITS.city}
            defaultValue={failed?.values.city}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="bookingTool">Which booking tool do you use? (optional)</FieldLabel>
          <NativeSelect
            id="bookingTool"
            name="bookingTool"
            className="w-full"
            defaultValue={failed?.values.bookingTool}
          >
            <NativeSelectOption value="">Choose one</NativeSelectOption>
            {BOOKING_TOOLS.map((tool) => (
              <NativeSelectOption key={tool} value={tool}>
                {tool}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="answer">{WAITLIST_QUESTION} (optional)</FieldLabel>
          <Textarea
            id="answer"
            name="answer"
            aria-describedby="answer-hint"
            maxLength={WAITLIST_LIMITS.answer}
            defaultValue={failed?.values.answer}
          />
          <FieldDescription id="answer-hint">
            A sentence or two is plenty. Leave out other people&apos;s names and any card numbers.
          </FieldDescription>
        </Field>
      </FieldGroup>
      {waitlist.turnstileSiteKey ? <Turnstile siteKey={waitlist.turnstileSiteKey} attempt={actionData} /> : null}
      <Button type="submit" size="lg" className="w-full sm:w-fit" disabled={submitting}>
        {submitting ? "Joining…" : "Join the list"}
      </Button>
      <p className="text-sm text-muted-foreground">
        See{" "}
        <a className="font-medium text-primary underline underline-offset-4" href="#privacy">
          what we store and why
        </a>
        .
      </p>
    </Form>
  );
}

/** What the waitlist and the page-view counts store. It must match the code: change them together. */
function PrivacyNote({ priceClick }: { priceClick: boolean }) {
  return (
    <section id="privacy" className="flex max-w-xl scroll-mt-4 flex-col gap-3" aria-labelledby="privacy-heading">
      <h2 id="privacy-heading" className="text-xl font-semibold">
        Privacy
      </h2>
      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>
          We store your business email and the answers you give here, with the date and which link brought you, to tell
          you if and when {site.name} is ready and to learn how sitters handle holiday bookings. No tracking pixels, and
          we never share it. Ask us to delete it any time at{" "}
          <a className="font-medium text-primary underline underline-offset-4" href={`mailto:${PRIVACY_EMAIL}`}>
            {PRIVACY_EMAIL}
          </a>
          .
        </p>
        <p>
          We also count page views by day and source, without cookies. To stop spam, we keep a scrambled form of your
          network address when you use the form, and delete it at the next visit to this site after a day. Cloudflare
          hosts this site and runs the spam check.
        </p>
        {priceClick ? (
          <p>
            <strong className="font-semibold text-foreground">Plans:</strong> when you choose a plan, we count the click
            by plan and day. To count you once a day, we keep a scrambled form of your network address and browser, and
            delete it the next day. Nothing is sold and no payment details are asked for.
          </p>
        ) : null}
      </div>
    </section>
  );
}
