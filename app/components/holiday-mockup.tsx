/**
 * A picture of the planned app, drawn in markup so it reads at any width and by a screen reader. Sample data only.
 * Nothing in it works: what looks like a button or a field is plain text, so it takes no focus and no clicks. It shows
 * exactly what the page's copy promises; change the two together.
 */
import { Badge } from "~/components/ui/badge";

const DAYS = [
  { day: "Mon 21", booked: "6/6", note: "Full" },
  { day: "Tue 22", booked: "6/6", note: "Full" },
  { day: "Wed 23", booked: "6/6", note: "Full" },
  { day: "Thu 24", booked: "5/6", note: "1 freed" },
  { day: "Fri 25", booked: "6/6", note: "Full" },
  { day: "Sat 26", booked: "6/6", note: "Full" },
  { day: "Sun 27", booked: "4/6", note: "2 open" },
];

const WAITING = [
  { client: "Client 11", about: "Regular · 2 cats", dates: "Dec 24", asked: "Nov 2", status: "Offer sent" },
  { client: "Client 6", about: "Regular · 1 dog", dates: "Dec 24", asked: "Nov 19", status: "Waiting" },
  { client: "Client 22", about: "1 dog, 1 cat", dates: "Dec 24 – 26", asked: "Oct 30", status: "New client" },
  { client: "Client 25", about: "2 dogs", dates: "Dec 22 – 24", asked: "Nov 8", status: "New client" },
  { client: "Client 27", about: "1 cat", dates: "Dec 25", asked: "Dec 1", status: "New client" },
];

const LOOKALIKE_BUTTON = "w-fit rounded-md border border-dashed border-primary px-3 py-1.5 font-medium text-primary";

export function HolidayMockup() {
  return (
    <figure className="flex flex-col overflow-hidden rounded-xl border border-border bg-card text-sm">
      <figcaption className="border-b border-border bg-accent px-4 py-3 font-semibold text-accent-foreground sm:px-6">
        Mockup of the planned app: not built yet. Sample data.
      </figcaption>

      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <p>
            <strong className="font-semibold">Sitslot</strong> holiday waitlist
          </p>
          <p className="text-muted-foreground">Your pet-sitting business</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold">Christmas week · Dec 21 – 27</p>
            <p className="text-muted-foreground">Daily limit: 6 visits · 14 requests · 5 on the waitlist</p>
          </div>
          <p className={LOOKALIKE_BUTTON}>Share your request page</p>
        </div>

        <ul className="grid grid-cols-3 gap-2 min-[360px]:grid-cols-4 sm:grid-cols-7">
          {DAYS.map(({ day, booked, note }) => (
            <li
              key={day}
              className={`flex flex-col gap-0.5 rounded-md border p-2 ${
                note === "Full" ? "border-border bg-muted" : "border-primary bg-accent text-accent-foreground"
              }`}
            >
              <span>{day}</span>
              <span className="text-base font-semibold tabular-nums">{booked}</span>
              <span className={note === "Full" ? "text-muted-foreground" : "font-semibold"}>{note}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-base font-semibold">Waitlist</p>
            <p className="text-muted-foreground">Regulars first, then by time of request</p>
          </div>
          <p className="rounded-md border border-primary p-3">
            Client 3 cancelled Dec 24. Offer sent to{" "}
            <strong className="font-semibold whitespace-nowrap">Client 11</strong>. If there&apos;s no answer by 8 PM,
            it goes to the next.
          </p>
          <ol className="flex flex-col divide-y divide-border rounded-md border border-border">
            {WAITING.map(({ client, about, dates, asked, status }, index) => (
              <li key={client} className="flex items-start gap-3 p-3">
                <span className="w-4 shrink-0 text-muted-foreground tabular-nums" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="grid min-w-0 flex-1 gap-x-4 gap-y-0.5 sm:grid-cols-3">
                  <p>
                    <strong className="font-semibold">{client}</strong>{" "}
                    <span className="block text-muted-foreground">{about}</span>
                  </p>
                  <p>{dates}</p>
                  <p className="text-muted-foreground">Asked {asked}</p>
                </div>
                <div className="flex w-22 shrink-0 justify-end">
                  <Badge variant={status === "Offer sent" ? "default" : "outline"}>{status}</Badge>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-muted-foreground">
            Client 11 is a regular, so they come before Client 22, who asked earlier.
          </p>
        </div>

        <div className="grid gap-x-6 gap-y-3 border-t border-border pt-6 sm:grid-cols-2 sm:grid-rows-[auto_1fr]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 sm:flex-col sm:justify-start">
            <p className="text-base font-semibold">What clients see</p>
            <p className="text-muted-foreground">Your request page</p>
          </div>
          <div className="flex flex-col gap-3 rounded-md border border-border p-4 sm:row-span-2">
            <p className="text-base font-semibold">Request holiday care</p>
            <p>
              Dec 27: <strong className="font-semibold">2 of 6 visits open</strong>
              <br />
              Dec 21 – 26: full, join the waitlist
            </p>
            <ul className="flex flex-col gap-2 text-muted-foreground">
              {["Your email", "Dates needed", "Pets"].map((field) => (
                <li key={field} className="rounded-md border border-dashed border-input px-3 py-1.5">
                  {field}
                </li>
              ))}
            </ul>
            <p className={LOOKALIKE_BUTTON}>Send request</p>
          </div>
          <p className="text-muted-foreground">You approve each booking. Nothing is booked until you say yes.</p>
        </div>
      </div>
    </figure>
  );
}
