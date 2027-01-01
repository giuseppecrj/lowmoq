import { z } from "zod";

const linkSchema = z
  .object({
    href: z.string().regex(/^\/(?:[a-z0-9][a-z0-9/-]*)?$/),
    label: z.string().min(2).max(80),
  })
  .strict();

const sourceSchema = z
  .object({
    href: z.string().url(),
    label: z.string().min(2).max(120),
  })
  .strict();

const fieldNoteSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().min(12).max(140),
    dek: z.string().min(40).max(320),
    published: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sourceHref: z.string().url().optional(),
    sourceLabel: z.string().min(2).max(120).optional(),
    sources: z.array(sourceSchema).max(4).optional(),
    links: z.array(linkSchema).min(1),
    sections: z
      .array(
        z
          .object({
            heading: z.string().min(2).max(80),
            paragraphs: z.array(z.string().min(40)).min(1),
          })
          .strict(),
      )
      .min(2),
  })
  .strict()
  .superRefine((note, ctx) => {
    const blob = JSON.stringify(note);
    if (blob.includes("@")) {
      ctx.addIssue({ code: "custom", message: `${note.slug} contains an email` });
    }
  });

export type FieldNote = z.infer<typeof fieldNoteSchema>;

export const fieldNotes = [
  {
    slug: "starship-stainless",
    title: "Why Starship switched from carbon fiber to 300-series stainless steel",
    dek: "Revision frequency comes first. A vehicle that still changes shape favors plate you can cut and weld over a laminate you have to lay up and cure.",
    published: "2026-12-18",
    sourceHref: "https://x.com/elonmusk/status/2133993902692548961",
    sourceLabel: "Elon Musk on the stainless switch",
    links: [
      { href: "/process/sheet-metal", label: "Sheet metal" },
      { href: "/process/cnc-machining", label: "CNC machining" },
    ],
    sections: [
      {
        heading: "Revision rate comes first",
        paragraphs: [
          "The useful question is how often the geometry will change before the next flight article. Carbon fiber structure is a layup. Cloth goes into a mold, resin wets it out, and a cure cycle locks the shape. A mistake is a scarf repair or scrap. Stainless structure is plate: cut, form, weld. A bad weld can be ground out and run again on the same stand, which matters while the vehicle outline is still moving.",
          "300-series stainless is a commodity sheet product. The labor sits in cutting, forming, and welding, which are ordinary shop operations. Composite labor sits in the ply book, the bag, and the oven. For a prototype that will be cut apart next month, the weldable plate is the process that matches the revision rate.",
        ],
      },
      {
        heading: "Cold propellant and the hot side",
        paragraphs: [
          "Liquid oxygen and liquid methane are cryogenic. 300-series stainless gains strength as it gets cold and stays tough enough to weld into a tank. A carbon-fiber and epoxy laminate is limited by the resin: the matrix is what turns brittle in the cold and what gives up first when the windward skin gets hot.",
          "Steel can run hotter before the skin itself is the thermal limit, so the heat-shield stack can be argued down. That is not a claim that a steel ship needs no protection. It is the trade between a resin that sets the temperature window and a metal that moves that window. Public materials notes from NASA and the switch post linked above are the sources used here. No thickness, alloy temper, or shop quote is invented on this page.",
        ],
      },
      {
        heading: "What transfers to a short run",
        paragraphs: [
          "The lesson is not that every enclosure should be stainless. It is that the process has to match how often the geometry will change and what temperature the part actually sees. Sheet cutting, forming, and welding are the catalog path for a metal shell that is still being revised. Machined fixtures, weld fixtures, and the parts that must be round or flat to a number are the CNC half.",
          "Ask the shop which of those they will do in-house. A sheet house that outsources machining, and a machine shop that outsources the brake, will quote different lead times for the same weldment.",
        ],
      },
    ],
  },
  {
    slug: "small-batch-plastics",
    title: "Small-batch plastics: 3D printing vs. urethane casting vs. bridge tooling",
    dek: "There is no universal piece count where one process wins. Break-even is tooling cost divided by the difference in unit cost, using the quantity you will actually ship.",
    published: "2026-12-18",
    links: [
      { href: "/moq/1-10", label: "MOQ 1–10" },
      { href: "/moq/11-50", label: "MOQ 11–50" },
      { href: "/moq/50-plus", label: "MOQ 50+" },
      { href: "/process/3d-printing", label: "3D printing" },
      { href: "/process/urethane-casting", label: "Urethane casting" },
      { href: "/process/injection-molding", label: "Injection molding" },
    ],
    sections: [
      {
        heading: "One to ten",
        paragraphs: [
          "In the 1–10 band the geometry is usually still moving. A printed part, or one cast pulled from a printed pattern, spends the money on the piece. There is no steel tool to amortize and no reason to freeze a parting line. Printing wins when you need the shape this week and the material can be a print resin. It loses when the buyer needs the production plastic, a cosmetic surface, or several copies that match.",
        ],
      },
      {
        heading: "Eleven to fifty",
        paragraphs: [
          "In the 11–50 band, ask for a silicone-tool quote and a per-piece cast quote beside the printed piece price. Urethane and silicone casting exist so a short run can use a resin that is closer to the product, with a tool you can cut again when the CAD moves. Break-even quantity is the tool cost divided by the difference in unit cost, assuming comparable scope and no other fixed cost. A $600 tool, a $45 printed part, and a $15 cast part break even at 20 units: $600 / ($45 − $15) = 20. Do not borrow someone else's crossover quantity. The shops in this index publish different floors, and an unpublished floor is not a price.",
        ],
      },
      {
        heading: "Fifty and up",
        paragraphs: [
          "Past 50 pieces, a silicone tool may wear out before the run is done, and the cast piece price often stays high because each part is still poured. That is when an aluminum or other soft-metal bridge tool belongs in the comparison: tool charge divided by the follow-on quantity, against another round of casts or prints. Injection houses in the catalog will say whether they will cut that tool for a short run or only for production. Get the number in writing. The band is a filter, not a law.",
        ],
      },
    ],
  },
  {
    slug: "forty-eight-hour-rfq",
    title: "What to send a machine shop for a faster quote",
    dek: "A small-batch quote stalls on missing geometry, a tolerance on every surface, and a ship date that says ASAP. Send the package a programmer can start from.",
    published: "2026-12-18",
    links: [
      { href: "/", label: "Directory RFQ builder" },
      { href: "/process/cnc-machining", label: "CNC machining" },
    ],
    sections: [
      {
        heading: "Geometry",
        paragraphs: [
          "Send one STEP model and one unit system, inch or millimeter, and say which one governs. Add a 2D drawing that calls out only the tolerances that matter: a bore, a mating face, a true position. A title block full of a general tolerance on every edge forces the shop to assume the tight number everywhere, and the quote either inflates or waits for a question.",
        ],
      },
      {
        heading: "Quantity, material, date",
        paragraphs: [
          "State the quantity you will buy now and the follow-on band you might buy next. A one-off and a possible run of fifty are different fixtures. Name the alloy or resin and the finish, including as-machined if that is acceptable. Give a calendar ship date. ASAP is not a date a scheduler can promise against, and it is the line that pushes a small shop's quote to the bottom of the pile.",
          "Copy the checklist below into the shop form, or build the same request from the directory. A house that already publishes a one-piece minimum and a lead in days can answer this list without a meeting. If they cannot, the listing is the wrong process, not a slow inbox. The 48-hour figure is a target for a complete package, not a promise that every shop will reply on that clock.",
        ],
      },
    ],
  },
  {
    slug: "us-cnc-backlog-margin",
    title: "US CNC backlog is up while shops absorb cost increases",
    dek: "November machining backlog hit the high for the year while employment slipped. A busy shop that is also eating cost increases is a poor place to squeeze a rush quote.",
    published: "2026-12-21",
    sources: [
      { href: "https://x.com/BuyTheNumbers_/status/2134623189749596261", label: "Buy the Numbers on November machining backlog" },
      { href: "https://x.com/BuyTheNumbers_/status/2134976901210943684", label: "Buy the Numbers on Fed price and cost surveys" },
    ],
    links: [
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/compare/xometry-alternatives", label: "Xometry alternatives" },
      { href: "/blog/forty-eight-hour-rfq", label: "What to send a machine shop" },
    ],
    sections: [
      {
        heading: "Backlog up, employment down",
        paragraphs: [
          "The Gardner Business Index for precision machining put November backlog at 59.4, the strongest reading of the year. Employment in the same index fell 6.2 points to 52.6. New orders and production stayed in expansion. The useful reading for a buyer is narrower: more work is sitting in the queue, and fewer shops are adding people to clear it.",
          "Those index numbers are diffusion readings, not a promise that every job shop is late. They do say the labor constraint is real enough to show up in a national machining survey. A shop that is hiring, or that already publishes a day-count lead, is a different quote from a shop that is only saying it is busy.",
        ],
      },
      {
        heading: "Who is eating the cost increase",
        paragraphs: [
          "The Kansas City Fed's December Tenth District survey asked how plants had responded to customer price sensitivity over the past 12 months. 58 percent said they had absorbed a greater share of input-cost increases. That is a regional factory survey, not a CNC-only census, and it is the figure the cited post used.",
          "The same post set that against the New York Fed. December Empire State prices received rose to 35.5, the highest reading since June 2022. One district is passing more of the increase through. Another is reporting that most plants ate more of it. A buyer should not assume every quote already includes this year's material and wage move.",
        ],
      },
      {
        heading: "What to send, and where",
        paragraphs: [
          "Lead times tighten first where the backlog is up and the bench is thin. Send one STEP file and a 2D drawing that marks only the tolerances that matter. A clean package is what lets a loaded programmer start without a week of questions.",
          "If the first shops you know are in an overloaded metro, quote a second floor outside that cluster. The directory lists US CNC shops by published minimum and lead. Do not ask a shop that is already absorbing material and wage increases to also absorb an incomplete RFQ.",
        ],
      },
    ],
  },
  {
    slug: "instant-quote-tolerance-trap",
    title: "The ±0.005\" instant-quote dropdown trap",
    dek: "On an instant CNC portal, the tolerance dropdown can override a tighter number on the drawing. The PDF does not win unless the quote option says the shop will read it.",
    published: "2026-12-21",
    sourceHref: "https://www.reddit.com/r/Machinists/comments/1tkyjw5/amateur_designer_questions_about_xometry_and/",
    sourceLabel: "Machinists thread quoting the Xometry tolerance dropdown",
    links: [
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/shop/xometry", label: "Xometry" },
      { href: "/compare/xometry-alternatives", label: "Xometry alternatives" },
    ],
    sections: [
      {
        heading: "The dropdown overrides the print",
        paragraphs: [
          "A designer asked how to get a few features held to half a thousandth on an Xometry quote. The thread quotes the portal's Precision Tolerance options. The ±0.010 inch and ±0.005 inch choices both say they override tighter tolerances on the drawing, except reamed holes under ø1 inch, which stay on the drawing.",
          "That is the trap. Uploading a PDF with a tight bore does not change a quote that was priced to the dropdown. The ±0.010 inch option also limits inspection to Standard. If the quote was placed on either of those two lines, the tighter callout on the print is not the contract.",
        ],
      },
      {
        heading: "When the drawing is actually read",
        paragraphs: [
          "The third option is the one that sends the shop to the drawing: the part requires tolerances tighter than ±0.005 inch, and those critical features and their tolerances have to be marked on the drawing. Reamed holes under ø1 inch are still held to the drawing even on the looser options.",
          "The same thread asks whether every unmarked surface then has to be fully toleranced. The quoted portal text does not say that. It says the critical features and their required tolerance have to be indicated. A general title-block tolerance is a different document from two marked bearing bores.",
        ],
      },
      {
        heading: "How to quote two tight bores",
        paragraphs: [
          "If only two bearing bores need ±0.0005 inch, do not request a blanket tight tolerance on the whole part, and do not assume the PDF overrides the dropdown. Select the option for tolerances tighter than ±0.005 inch, and call out only those two or three critical features on the print.",
          "A direct machine shop that quotes from the drawing is the other path. Ask them to confirm the marked features in the quote. The directory's CNC list is the place to find those floors. The portal is still usable when the dropdown and the print say the same thing.",
        ],
      },
    ],
  },
  {
    slug: "5052-vs-6061-vs-7075-press-brake",
    title: "5052-H32 vs. 6061-T6 vs. 7075-T6 on the press brake",
    dek: "5052-H32 is the sheet that bends. 6061-T6 and 7075-T6 are stronger alloys that belong on a machined billet more often than on a tight formed enclosure.",
    published: "2026-12-21",
    sourceHref: "https://sendcutsend.com/blog/aluminum-alloy-comparison/",
    sourceLabel: "SendCutSend aluminum alloy comparison",
    links: [
      { href: "/process/sheet-metal", label: "Sheet metal" },
      { href: "/process/laser-cutting", label: "Laser cutting" },
      { href: "/compare/sendcutsend-alternatives", label: "SendCutSend alternatives" },
    ],
    sections: [
      {
        heading: "What the three tempers actually are",
        paragraphs: [
          "SendCutSend's alloy note puts 5052-H32 at about 220 MPa tensile. The H32 temper is cold-worked, and the note says the sheet is ductile enough to bend without cracking. Weldability is listed as excellent, and 5052 is the grade they call out for saltwater corrosion resistance.",
          "6061-T6 is about 310 MPa. T6 means the alloy was heat treated and artificially aged. 7075-T6 is about 572 MPa, the strongest of the three, and the same note gives it the lowest toughness of the three because of that strength and stiffness.",
        ],
      },
      {
        heading: "Bending and welding are not the same job",
        paragraphs: [
          "Formability follows the temper. 5052 has excellent formability for bending, shaping, or drawing. 6061 is described as good, with more effort than 5052. SendCutSend also says it does not currently bend 6061, because that alloy wants a larger inside bend radius and is tricky at larger die ratios. 7075-T6 was made for hardness, and they say it is almost never a good idea to bend it near a typical sheet-metal radius.",
          "Welding splits the same way. 5052 welds well. 6061 can be welded, and the note says preheat and post-weld heat treatment may be needed for the best result. 7075 is generally not recommended for welding because it cracks.",
        ],
      },
      {
        heading: "Default the bent part to 5052-H32",
        paragraphs: [
          "For a bent enclosure or bracket, start with 5052-H32 unless the load case actually needs the stronger alloy. Keep 6061-T6 and 7075-T6 for machined billet parts, where the extra strength is used and nobody is asking the sheet to take a tight brake radius.",
          "If a drawing already calls 6061 and a bend, ask the shop for the minimum inside radius before you freeze the flange length. A laser-and-bend portal and a local sheet shop can both cut the blank. The alloy choice is what decides whether that blank survives the brake.",
        ],
      },
    ],
  },
  {
    slug: "why-die-casters-add-silicon",
    title: "Why you can't die-cast wrought aluminum scrap",
    dek: "Molten 6061 chips are not a die-casting alloy. Thin cavities need silicon for fluidity, and a foundry should be able to say how it watches each shot.",
    published: "2026-12-21",
    sources: [
      { href: "https://x.com/Tyler_Plummer/status/2134757568988012950", label: "Tyler Plummer on silicon, magnesium, and auto scrap" },
      { href: "https://x.com/Tyler_Plummer/status/2134997843769426094", label: "Tyler Plummer on Visi-Trak process monitoring" },
    ],
    links: [
      { href: "/process/casting", label: "Casting" },
      { href: "/process/cnc-machining", label: "CNC machining" },
    ],
    sections: [
      {
        heading: "Silicon is what fills the cavity",
        paragraphs: [
          "A shop cutting 6061 asked what to do with hundreds of pounds of chips an hour. The reply from a die caster was direct: add magnesium and silicon. Without silicon, the melt does not have the fluidity to fill the mold. Wrought billet and machining scrap are not already that alloy.",
          "The same reply said automotive scrap is different. It already carries what the melt needs, and the smelter's job is to add the silicon. That is a recycling path through a smelter, not a recipe for pouring chips from a machine shop into a die.",
        ],
      },
      {
        heading: "Watch the shot, not only the last part",
        paragraphs: [
          "A later post from the same caster named Visi-Trak and said a die-casting floor that is not monitoring the process is guessing. Shot monitoring is how a foundry sees plunger motion and fill while the run is happening, instead of finding porosity after the parts are already cast.",
          "The catalog's casting rows are investment and prototype foundries, plus one shop that lists graphite die casting among several routes. None of those listings is a substitute for asking the quoting foundry which alloy it will pour and what shot record it keeps.",
        ],
      },
      {
        heading: "Change the alloy before you change the process",
        paragraphs: [
          "Moving a machined 6061 part to low-volume casting means switching to a cast alloy, such as A380 or A356, and redesigning walls, draft, and radii for that pour. Keeping the wrought alloy name on the casting drawing is how a quote comes back as a no.",
          "Ask the foundry what shot monitoring it runs, and ask for that answer in the quote. A prototype casting can still be the right short-run path. It is a different metal and a different process record from the billet part you machined last month.",
        ],
      },
    ],
  },
  {
    slug: "mold-quote-tooling-lock-in",
    title: "Tooling lock-in behind a $3.4k–$5.4k mold quote",
    dek: "A low mold price can still leave the tool at one factory. At short-run quantities, the cost of moving that tool belongs next to the upfront quote.",
    published: "2026-12-21",
    sourceHref: "https://www.reddit.com/r/hwstartups/comments/1x3wy4e/what_do_molds_and_tooling_actually_cost_in_china/",
    sourceLabel: "Hardware founder on Shenzhen mold quotes",
    links: [
      { href: "/process/injection-molding", label: "Injection molding" },
      { href: "/process/silicone", label: "Silicone" },
      { href: "/process/urethane-casting", label: "Urethane casting" },
      { href: "/blog/small-batch-plastics", label: "Small-batch plastics" },
    ],
    sections: [
      {
        heading: "The quote, and the catch after it",
        paragraphs: [
          "A hardware founder posted real numbers for a small consumer electronics accessory: two custom injection molds plus one silicone gasket mold. Three Shenzhen factories quoted $3,400 to $5,400 total. That is a tooling price, not a piece price, and it is one project's quote, not a market average.",
          "The catch in the same post is the one that does not show up in the total. The molds stay at the factory, and moving them is complicated. The shop you pick to cut the tool is, in practice, the shop you are tied to for the parts that tool produces.",
        ],
      },
      {
        heading: "Lock-in is a design cost",
        paragraphs: [
          "While the geometry is still moving, a tool that cannot leave the building makes the next revision a negotiation with one supplier. Freight, export paperwork, and a tool that was built to that factory's press are the usual reasons a move is messy and expensive. The founder's note does not price those steps. It does say the move is the problem.",
          "A silicone gasket mold in the same quote has the same ownership question. Ask who holds the tool, whether you can take it, and what the factory charges to release it. If those answers are missing, the low number is only the first invoice.",
        ],
      },
      {
        heading: "Buy iteration before you marry a factory",
        paragraphs: [
          "At 10 to 500 units, weigh supplier lock-in beside the upfront mold price. US bridge tooling, or urethane casting from a silicone tool, often buys another design loop before you commit a production mold to one plant. The small-batch plastics note is the quantity math for that choice.",
          "US injection and silicone shops in the directory publish their own floors and lead times. Get the tool-ownership line in writing from any factory, domestic or overseas. A cheap mold that cannot move is a different purchase from a mold you can carry to the next quote.",
        ],
      },
    ],
  },
  {
    slug: "upfront-payment-small-batch-leverage",
    title: "Why offering upfront payment gets small-batch parts quoted faster",
    dek: "Big OEMs stretch NET30 invoices to 60 or 90 days, and US machine shops price that delay back into their quotes. Small-batch buyers can use fast payment as real leverage.",
    published: "2026-12-23",
    sourceHref: "https://x.com/MFG_SMB/status/2135433212931580353",
    sourceLabel: "Russell Winters / MFG_SMB on X, Dec 22, 2026",
    links: [
      { href: "/shop/center-tool-co", label: "Center Tool Co." },
      { href: "/shop/meer-precision", label: "Meer Precision" },
      { href: "/shop/approved-sheet-metal", label: "Approved Sheet Metal" },
      { href: "/shop/partsbadger", label: "PartsBadger" },
      { href: "/shop/osh-cut", label: "OSH Cut" },
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/process/sheet-metal", label: "Sheet metal" },
      { href: "/moq/1-10", label: "Published minimum 1 to 10" },
      { href: "/compare/xometry-alternatives", label: "Xometry alternatives" },
    ],
    sections: [
      {
        heading: "The hidden tax inside \"NET30+\"",
        paragraphs: [
          "Hardware founders ordering 5 to 50 pieces usually assume they have zero leverage with a US machine shop. Next to a 5,000-unit blanket purchase order from an aerospace or automotive prime, a short-run prototype looks like an annoyance.",
          "A thread this week from Russell Winters (MFG_SMB on X), a Chicago machine shop owner, pointed at the opposite problem sitting on the shop's receivables ledger: \"The terms are NET30 not NET30+.\" In the replies, other US shop owners and advisors laid out what happens next. Large buyers routinely turn NET30 into 45, 60, or 90 days. Shops do not ignore it—they track each customer's actual days paid and quietly pad future quotes to cover the working capital they are forced to finance.",
        ],
      },
      {
        heading: "Why small buyers hold an advantage they rarely use",
        paragraphs: [
          "A 10-person job shop has to buy bar stock, pay machinists, and keep spindles running long before a big OEM's accounts-payable department clears an invoice. On a small prototype run, asking a shop to open a credit account and wait 45 days for payment is often enough to push your RFQ to the bottom of the stack—or trigger a steep minimum-lot charge.",
          "Small-batch buyers do not have corporate procurement committees in the way. You can pay by credit card at order confirmation, wire 50% down on material release and 50% on shipment, or clear ACH on delivery. Saying that explicitly in the first RFQ email removes the shop's credit risk before they even open your STEP file.",
          "That matters most at direct shops that still quote by email or web form rather than instant checkout. On LOWMOQ, direct US floors with a published MOQ of 1—like Center Tool Co. in Hampshire, Illinois (ISO 9001, email-only quoting, most jobs completed within two weeks), Meer Precision in Brooklyn, New York (email-only quoting, most waterjet work in 2–3 business days), and Approved Sheet Metal in Hudson, New Hampshire (ISO 9001, prototype parts in as little as 2–5 business days)—price real shop-floor work directly. Removing payment friction makes a small job easier to slot between larger production runs.",
        ],
      },
      {
        heading: "How to put it in your next RFQ",
        paragraphs: [
          "If you want instant card checkout with zero term negotiation, direct instant-quote shops like PartsBadger in Cedarburg, Wisconsin (AS9100 and ISO 9001, published MOQ 1, expedited CNC as fast as 7 days) or OSH Cut in Spanish Fork, Utah (published MOQ 1, standard prototype laser work about 3 business days) already build upfront payment into the quote flow.",
          "When you go direct to an email-quoted shop, add one line right under quantity and alloy: \"Happy to pay by card or ACH upfront on PO confirmation; no NET terms needed.\" Pair that with a clean drawing and realistic tolerances, and you stop looking like a low-margin headache and start looking like fast, clean cash flow.",
          "Explore direct US shops on CNC machining, Sheet metal, Published minimum 1 to 10, or our Xometry alternatives comparison.",
        ],
      },
    ],
  },
  {
    slug: "fifteen-person-machine-shops",
    title: "Why America’s best short-run CNC shops are 15-person floors",
    dek: "Capital structure—not a lack of demand—shapes the size of the US machine shops willing to run your 1-to-50 piece batch.",
    published: "2026-12-23",
    sources: [
      { href: "https://x.com/MatthewChang/status/2135406502902976863", label: "Matthew Chang on US industrial financing" },
      { href: "https://matthewachang.substack.com/p/two-structural-reforms-that-will", label: "Matthew Chang on SBA financing and a 15-person shop" },
    ],
    links: [
      { href: "/shop/partsbadger", label: "PartsBadger" },
      { href: "/shop/center-tool-co", label: "Center Tool Co." },
      { href: "/shop/mrs-machining", label: "MRS Machining Co." },
      { href: "/shop/technology-house", label: "The Technology House" },
      { href: "/shop/poeller-precision", label: "Poeller Precision LLC" },
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/find/cnc-machining", label: "CNC machining quote matcher" },
    ],
    sections: [
      {
        heading: "The financing ceiling",
        paragraphs: [
          "Matthew Chang wrote on X about a constraint most hardware founders only notice after three cold RFQs go unanswered: American bankers no longer know how to underwrite manufacturing the way they once did. The people who lent against industrial equipment retired, and a new generation was not trained to replace them.",
          "SBA’s 7(a) program currently caps a loan at $5 million. Since July 2026 a borrower can combine 7(a) and 504 for up to $10 million in SBA-backed financing. Chang’s own example is a $7.5 million package, often personally guaranteed, which he says buys roughly 15 CNC machines and a 15-person shop. If you are trying to finance a steel mill, that ceiling is a structural problem. If you are a hardware team ordering 1 to 50 machined parts, it quietly explains why the best domestic options are independent floors rather than giant tier-one plants.",
        ],
      },
      {
        heading: "Why a short run lands on a small floor",
        paragraphs: [
          "Large facilities amortize long setup times across thousands of units; a 10-piece aluminum bracket is a distraction they price out of the room. A 10-to-30 person owner-operated shop is built around quick changeovers, direct engineer-to-machinist feedback, and small production runs that actually move their weekly schedule.",
          "The CNC machining directory lists 26 US shops. Twenty-four are direct floors. Xometry and Fictiv are manufacturing networks. The five shops below are direct Midwest floors from that catalog.",
        ],
      },
      {
        heading: "Five direct Midwest CNC floors",
        paragraphs: [
          "PartsBadger in Cedarburg, Wisconsin publishes a minimum of 1, claims AS9100 and ISO 9001, and lists expedited work as fast as 7 days. Center Tool Co. in Hampshire, Illinois publishes a minimum of 1, claims ISO 9001, completes most jobs within two weeks, and runs in-house Wire EDM to 0.0002 in.",
          "MRS Machining Co. in Augusta, Wisconsin claims ISO 9001 and accepts one-off prototypes across 4140, 8620, Inconel, titanium, and aluminum. The piece minimum is not published. The Technology House in Streetsboro, Ohio publishes a minimum of 1 across CNC, urethane casting, and injection molding, with a machining plant in Solon. Poeller Precision LLC in Lake City, Minnesota accepts one-off prototypes in metals, G10/FR4, and ULTEM, and a quote comes back within one business day. The piece minimum is not published.",
        ],
      },
      {
        heading: "What to send with the RFQ",
        paragraphs: [
          "When you send an RFQ to a small US floor, treat the machinist’s setup time like the scarce resource it is: attach a clean STEP file, call out only the tolerances that actually matter, and state whether this is a one-off or a repeat batch.",
          "Need quotes from three direct US CNC floors without digging through brokers? Start with the CNC machining quote matcher or browse all verified Midwest and national CNC shops.",
        ],
      },
    ],
  },
  {
    slug: "published-minimums-74-shops",
    title: "What published minimums look like across 74 US small-batch shops",
    dek: "40 of the 74 shops on LOWMOQ publish a minimum order, and 34 of those publish 1. The other 34 publish no minimum at all, and 28 of them still say they take one-off prototypes.",
    published: "2026-12-24",
    sources: [
      {
        href: "https://www.reddit.com/r/CNCmachining/comments/1x5m0ml/would_your_machine_shop_take_an_order_for_just/",
        label: "CNCmachining thread on a one-piece student RFQ",
      },
      {
        href: "https://www.practicalmachinist.com/forum/threads/minimum-job-size.227688/",
        label: "Practical Machinist thread on minimum job size",
      },
    ],
    links: [
      { href: "/shop/poeller-precision", label: "Poeller Precision" },
      { href: "/shop/mrs-machining", label: "MRS Machining Co." },
      { href: "/shop/mack-molding", label: "Mack Molding" },
      { href: "/shop/seaway-plastics", label: "Seaway Plastics Engineering" },
      { href: "/shop/titan-works-manufacturing", label: "Titan Works Manufacturing" },
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/process/injection-molding", label: "Injection molding" },
      { href: "/moq/1-10", label: "MOQ 1–10" },
    ],
    sections: [
      {
        heading: "A minimum is three different facts",
        paragraphs: [
          "A minimum order quantity looks like a simple filter. On a directory of small-batch shops it turns out to be three different facts: a number the shop prints, a prototype offer with no number attached, and a floor the shop only names once it sees the job.",
          "LOWMOQ lists 74 US shops, checked between Dec 18 and Dec 23, 2026. This is what their published minimums say, and what they leave out.",
        ],
      },
      {
        heading: "40 publish a number, and 34 of those publish 1",
        paragraphs: [
          "Of the 74 shops, 34 publish a minimum of 1. One shop each publishes 5, 25, 40, 50, 100, and 250. The other 34 publish no minimum.",
          "When a shop on this list prints a minimum, it is almost always 1. Only six shops publish a minimum above 1, and each of those numbers belongs to a process where setup or sampling is part of the job: Mack Molding at 5, Boker's at 25, Final Row at 40, Carina at 50, Seaway Plastics Engineering at 100, and Productive Plastics at 250.",
          "The three networks in the catalog (Xometry, Fictiv, MacroFab) publish no minimum. All 40 published minimums come from direct floors.",
        ],
      },
      {
        heading: "By process, molding publishes least",
        paragraphs: [
          "Shops that list more than one process are counted in each row. CNC machining: 26 shops, 17 publish a minimum, 16 publish 1, 9 unpublished. Injection molding: 21 shops, 9 publish a minimum, 7 publish 1, 12 unpublished. 3D printing: 18 shops, 9 publish a minimum, 9 publish 1, 9 unpublished.",
          "Sheet metal: 16 shops, 10 publish a minimum, 9 publish 1, 6 unpublished. Metal fabrication: 15 shops, 11 publish a minimum, 10 publish 1, 4 unpublished. Anodizing and finishing: 9 shops, 5 publish a minimum, 5 publish 1, 4 unpublished. Urethane casting: 9 shops, 3 publish a minimum, 3 publish 1, 6 unpublished. PCB: 6 shops, 3 publish a minimum, 3 publish 1, 3 unpublished. Soft goods: 3 shops, 3 publish a minimum, 1 publishes 1, none unpublished.",
          "Injection molding is the only large process where most shops publish no minimum: 12 of 21. Urethane casting is similar, at 6 of 9. CNC and sheet metal lean the other way.",
        ],
      },
      {
        heading: "Prototypes available is not a minimum of 1",
        paragraphs: [
          "64 of the 74 shops are marked as accepting one-off prototypes. That flag is wider than the published minimum. Of the 34 shops with no published minimum, 28 still carry it.",
          "The shop pages say this directly. Poeller Precision in Lake City, Minnesota, is a CNC mill, surface grind, and turning shop run by one machinist. Its minimum reads \"Not published. Ask the shop.\" Its contact page names \"a one-off prototype or a production run.\" MRS Machining Co. in Augusta, Wisconsin, operating since 1986 and ISO 9001:2015 certified, also shows no published minimum. Its contact page prints \"specializing in precision machining, short runs, and quick turnaround.\"",
          "For a buyer, that means an unpublished minimum is usually a question, not a refusal. It also means the directory cannot promise a one-piece price until the shop answers.",
        ],
      },
      {
        heading: "Why a one-piece job is priced differently",
        paragraphs: [
          "The cost of a one-off sits mostly outside the cut. A shop posting in r/CNCmachining about a university student's RFQ for one tiny tube-shaped part put it this way: \"even for something this small, you've still got material sourcing, setup, machining, and all the other costs. Sometimes getting the material itself is already a headache because suppliers have minimum order quantities.\"",
          "The thread starter in a Practical Machinist thread on minimum job size described the same overhead from the quoting side: \"I find I spend as long or longer pricing material, typing up the quote, getting material, thinking about the best way to do the job, delivering or calling for pickup and then billing the job, than I do making the job.\"",
          "That is why a published minimum of 1 tells you the shop will take the order. It does not tell you what one piece costs.",
        ],
      },
      {
        heading: "Published minimums above 1 are about the process",
        paragraphs: [
          "Mack Molding in Arlington, Vermont, publishes injection volumes \"from 5 to 5 million.\" Seaway Plastics Engineering in Port Richey, Florida, publishes a minimum of 100. Its low-volume page defines low volume as about 100–10,000 pieces, with an average lot around 1,000, and contrasts that with 3D printing for runs under 100.",
          "A published floor can also sit next to a one-piece offer. Titan Works Manufacturing in Lansing, Michigan, publishes a minimum of 1, and its FAQ says there is no minimum order. Its listed best fit is \"1-200 cast polyurethane prototypes, multi-durometer test pours, and low-volume bridge runs.\"",
        ],
      },
      {
        heading: "Lead times are published less often than minimums",
        paragraphs: [
          "38 of the 74 listings fall in the days or weeks lead band. The other 36 are quoted. The two disclosures travel together. Of the 38 listings with a days or weeks lead, 29 publish a minimum. Of the 36 with a quoted lead, 11 do.",
          "Quote intake shows the same split. 12 of the 16 instant-quote shops publish a minimum, all of them 1. Among the 31 shops that quote by email or web form, 17 publish one.",
        ],
      },
      {
        heading: "How to read a minimum on a listing",
        paragraphs: [
          "A published 1 means the shop says it will take one piece. Ask for the price of one and the price of a small lot in the same RFQ. \"Not published\" plus \"prototypes available\" means ask. Name the quantity you need now and any follow-on.",
          "A published minimum above 1 usually reflects tooling or sampling. Ask what the shop does below that number, such as a printed or cast prototype.",
          "The catalog is a record of what shops publish, not an audit of what they will accept. If a listing for your shop is wrong or thin, the claim link on the shop page is the fastest way to correct it.",
        ],
      },
    ],
  },
  {
    slug: "lot-charge-step-only-rfq",
    title: "The lot charge, and the STEP file with no drawing",
    dek: "Small shops rarely turn down a one-off because of the piece count. They price the quoting, setup, and paperwork around it, and they slow down when the RFQ leaves tolerances undefined.",
    published: "2026-12-24",
    sources: [
      {
        href: "https://www.practicalmachinist.com/forum/threads/minimum-job-size.227688/",
        label: "Practical Machinist thread on minimum job size",
      },
      {
        href: "https://www.reddit.com/r/Machinists/comments/1g9qcvf/minimum_po_amount/",
        label: "Machinists thread on minimum PO amount",
      },
      {
        href: "https://www.practicalmachinist.com/forum/threads/minimum-charge.440389/",
        label: "Practical Machinist thread on minimum charges",
      },
      {
        href: "https://www.practicalmachinist.com/forum/threads/dealing-with-a-drawing-with-no-tolerances-noted.441723/",
        label: "Practical Machinist thread on drawings with no tolerances",
      },
    ],
    links: [
      { href: "/shop/center-tool-co", label: "Center Tool Co." },
      { href: "/shop/poeller-precision", label: "Poeller Precision" },
      { href: "/shop/approved-sheet-metal", label: "Approved Sheet Metal" },
      { href: "/shop/titan-works-manufacturing", label: "Titan Works Manufacturing" },
      { href: "/shop/xcentric", label: "Xcentric Mold & Engineering" },
      { href: "/blog/forty-eight-hour-rfq", label: "What to send a machine shop" },
      { href: "/process/cnc-machining", label: "CNC machining" },
    ],
    sections: [
      {
        heading: "Two things that slow a small-batch quote",
        paragraphs: [
          "Two things slow down a small-batch quote more than the part itself: a quantity of one with no follow-on named, and a model with no drawing that says which dimensions matter. Both are easy to fix before the RFQ goes out.",
        ],
      },
      {
        heading: "The minimum is often a charge, not a count",
        paragraphs: [
          "On LOWMOQ, 40 of 74 shops publish a minimum order, and 34 of those publish 1. The other 34 publish nothing. That gap does not mean those shops have no floor. It often means the floor is a dollar amount set per job.",
          "Shops describe it openly. In a Practical Machinist thread on minimum job size, a buyer wrote that when a quote does come back, it arrives \"either of two ways: 1) 'LOT charge'. In other words, a minimum job charge. 2) Price quotation of work + 'Tooling Charge'.\" The same buyer named what is worse than either: \"complete non-response\" and \"a 'we don't want this job' quote,\" adding, \"I would rather receive a clear, quick, no-nonsense 'no quote' reply.\"",
          "A small shop owner in r/Machinists asked other owners for their minimum PO amount after \"a sub $400 job,\" noting that \"once you factor in quoting and material ordering and invoicing it almost doesn't seem worth it.\" In a 2025 Practical Machinist thread on minimum charges, one respondent wrote: \"I charge a minimum of 2 hours, I need to raise an invoice etc.\"",
          "None of this is a reason to avoid a small shop. It is a reason to ask about the floor directly instead of reading silence as a no.",
        ],
      },
      {
        heading: "Ask for one, and for a small lot",
        paragraphs: [
          "One reply in that minimum-job-size thread is a useful tactic for buyers. A shop wrote: \"if I plan to do it on the cnc, and could make 2 or more for very little more trouble than the price of 1, I quote them the prices for a lot of 1 or 2, and typically, this makes the price of each item in the lot of 2 about half of what it would otherwise have been.\"",
          "So ask for both prices. \"Please quote 1, and quote 5\" costs the shop little extra to answer and tells you where setup stops dominating the unit price. Add the follow-on quantity if there is one.",
          "Direct email-quoted shops are where this line matters most. Center Tool Co. in Hampshire, Illinois, is a family-owned machine shop since 1977, ISO 9001:2015, with email-only quoting and a published minimum of 1. Its homepage prints \"one-off components through high volume production.\" Poeller Precision in Lake City, Minnesota, lists DXF, PDF, and STEP as accepted files, publishes no minimum, and says a quote comes back within one business day.",
        ],
      },
      {
        heading: "A STEP file is geometry, not requirements",
        paragraphs: [
          "A buyer on r/Machinists sent STEP files for a one-off frame and was told the shop would have to send back \"a drawing with measurements for me to sign off before I can pay for the work to be done.\" The buyer asked: \"if i send you STEP files and it doesn't work it's on me not on you right?\"",
          "From the shop side, the problem is what the model leaves out. In a Practical Machinist thread on drawings with no tolerances, one machinist wrote that \"make it to the model\" sounds simple, but \"the big problem comes with establishing the datums,\" and that without them \"we artificially reduce tolerances and make the part as close as we can possibly get it which is just a huge waste of time and money.\" Another shop's standard quoting clause in the same thread: \"All tolerances as per supplied drawing.\"",
          "The drawing does not need to be fully dimensioned. It needs to mark the features that matter, the datums they are measured from, the material and finish, and the revision.",
          "Only 23 of the 74 catalog listings record accepted file formats, so the catalog cannot say which shops require a drawing. Of those 23, 11 include PDF. Approved Sheet Metal in Hudson, New Hampshire, lists DXF, IGES, PDF, SLDPRT, and STEP, publishes a minimum of 1, and says prototype parts ship in as little as 2–5 business days. Titan Works Manufacturing in Lansing, Michigan, lists PDF, STEP, IGES, DXF, and DWG, and publishes a minimum of 1 for cast polyurethane parts.",
        ],
      },
      {
        heading: "From prototype to bridge run",
        paragraphs: [
          "Tell the shop what comes after the prototype. A molder's published numbers show why. Xcentric Mold & Engineering in Clinton Township, Michigan, publishes no minimum on prototype molding, 25 sample parts with a new tool, and production from 25 upward. The same geometry can be a one-piece prototype, a 25-piece sample, or a production run, and each is quoted differently.",
        ],
      },
      {
        heading: "The one-page RFQ",
        paragraphs: [
          "The base checklist is in What to send a machine shop for a faster quote. Add these lines for a small-batch job: part name, revision, and one unit system; a STEP model plus a PDF drawing that marks the critical features and their datums; material and temper or resin, and finish, including as-machined if acceptable.",
          "Quantity now: \"Please quote 1 and quote [small lot].\" Follow-on quantity, if any. \"Is there a minimum lot charge? If so, please list it separately.\" Target ship date as a calendar date. Payment: card or ACH on PO confirmation, if that is how you will pay.",
          "Each shop page on LOWMOQ builds an RFQ checklist with that shop's published minimum, lead time, and process notes. Use it as the starting page, then add the lot-charge and 1-vs-lot lines above.",
        ],
      },
    ],
  },
  {
    slug: "anodizing-masking-small-batch-cnc",
    title: 'Why "black anodized" on a STEP file stalls small-batch assemblies',
    dek: "Writing a finish name on a 3D model without a 2D masking callout shrinks tight bores, insulates ground pads, and puts rack marks on cosmetic faces.",
    published: "2026-12-25",
    sourceHref: "https://x.com/zesmirfab/status/2136073721421107368",
    sourceLabel: "zesmirfab on X, Dec 24, 2026",
    links: [
      { href: "/shop/anoplate", label: "Anoplate" },
      { href: "/shop/aotco", label: "AOTCO" },
      { href: "/shop/sendcutsend", label: "SendCutSend" },
      { href: "/shop/front-panel-express", label: "Front Panel Express" },
      { href: "/shop/emachineshop", label: "eMachineShop" },
      { href: "/process/anodizing", label: "Anodizing & finishing" },
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/compare/sendcutsend-alternatives", label: "SendCutSend alternatives" },
      { href: "/agents", label: "Agent directory" },
    ],
    sections: [
      {
        heading: "Three failures from a one-line finish note",
        paragraphs: [
          'A Dec 24 note from zesmirfab on X summed up a common prototype delay: sending a CNC STEP file labeled "black anodized" with no masking drawing stalls assembly in three ways.',
          "First, anodizing grows an oxide layer roughly half into the aluminum and half above the machined surface. Standard Type II sulfuric anodize adds about 0.0002 to 0.001 in per surface, and Type III hardcoat adds about 0.001 to 0.002 in. Inside a bore, that buildup acts on both walls of the diameter. A press-fit bearing bore closes up, and fine internal threads bind on assembly.",
          "Second, anodized aluminum oxide is an electrical insulator. Any EMI shield seam or chassis ground pad left unmasked stops conducting once it leaves the bath.",
          "Third, every part hangs from titanium or aluminum rack clips to carry current in the tank. Without a designated contact point, the operator clips wherever the part balances, leaving bare rack marks on cosmetic A-faces.",
        ],
      },
      {
        heading: "What to put on the 2D drawing before quoting",
        paragraphs: [
          "Attach a one-page 2D PDF alongside the STEP file with four callouts. First, state the exact spec and class, such as MIL-A-8625 Type II Class 2 black or Type III hardcoat. Second, specify whether critical tolerances apply before or after finish. Third, add shaded mask zones for bearing bores, tapped holes, and ground pads, plus any selective chromate conversion callout on conductive surfaces. Fourth, mark an approved rack location, usually an internal tapped hole or a hidden B-face.",
          "Dedicated US finishers often quote straight from 2D prints rather than 3D models. In LOWMOQ's catalog, Anoplate (/shop/anoplate) in Syracuse, NY lists DWG and PDF as its accepted quote formats.",
        ],
      },
      {
        heading: "One-stop machining vs. separate US finishing floors",
        paragraphs: [
          "The 19 US shops on LOWMOQ's anodizing and finishing (/process/anodizing) page split into two lanes.",
          "For flat brackets, panels, and early prototypes with no masking, one-stop floors cut out a second vendor handoff. SendCutSend (/shop/sendcutsend) in Reno, NV starts at a 1-piece MOQ with ±0.005 in laser and CNC-routed tolerance; cutting runs about 1 to 4 business days, and anodizing adds 1 to 7 business days. Front Panel Express (/shop/front-panel-express) in Kent, WA also starts at 1 piece, with 5 business days on orders up to $2,000 and paid 1-day or 3-day expedites. eMachineShop (/shop/emachineshop) in Mahwah, NJ pairs CNC machining (/process/cnc-machining) and anodizing at a 1-piece MOQ, publishing ±0.005 in linear tolerance with localized features down to a 0.002 in span.",
          "When a housing needs masked bores, conductive ground pads, or MIL-spec hardcoat, split the job. Machine the raw parts at a local CNC shop, then send the lot to a dedicated US finisher that takes prototype runs, such as Anoplate (/shop/anoplate) (ISO 9001, DFM support, quoted per lot) or AOTCO (/shop/aotco) in Billerica, MA (prototype and production lines, DFM support, quoted per lot). Compare flat-part anodize options on SendCutSend alternatives (/compare/sendcutsend-alternatives), or filter all verified US floors through LOWMOQ's agent directory (/agents).",
        ],
      },
    ],
  },
  {
    slug: "clean-drc-not-fab-ready-pcb",
    title: "A clean DRC isn't a buildable board: where small-batch PCBA actually stalls",
    dek: "A routing pass with zero DRC and ERC errors is not a buildable board. For 5 to 50 assembled boards, the stall is often a part MOQ, a consignment wait, or a 50-ohm antenna path.",
    published: "2026-12-28",
    sourceHref: "https://x.com/MattiaFiumara/status/2137473636009488663",
    sourceLabel: "Mattia Fiumara on 28 AI routing attempts",
    links: [
      { href: "/shop/screaming-circuits", label: "Screaming Circuits" },
      { href: "/shop/cyber-city-circuits", label: "Cyber City Circuits" },
      { href: "/shop/cusack-electronics", label: "Cusack Electronics" },
      { href: "/shop/advanced-pcb", label: "AdvancedPCB" },
      { href: "/shop/sierra-circuits", label: "Sierra Circuits" },
      { href: "/shop/circuithub", label: "CircuitHub" },
      { href: "/find/no-minimum-us-pcb-assembly", label: "No-minimum US PCB assembly" },
      { href: "/process/pcb", label: "PCB" },
      { href: "/agents", label: "Agent directory" },
    ],
    sections: [
      {
        heading: "Zero DRC errors, still not fab-ready",
        paragraphs: [
          "Mattia Fiumara, a founding engineer at Schematik, ran 28 AI routing attempts on a system-on-module board. The winner passed with zero DRC and ERC errors. It still wasn't ready to fab. His fix list works as a checklist for anyone ordering 5 to 50 assembled boards.",
          "Pin numbers were swapped on an IC. Vias were smaller than they needed to be, and making them bigger cut a little cost. An antenna path was not matched to 50 ohms, which took a copper simulation to fix. A flash chip was low on stock and was swapped for one with the same footprint and specs. A modem the assembler does not stock, with an MOQ of 400, was bought from Digi-Key and shipped in on consignment.",
          "The first three are layout problems. The last two are supply problems, and those decide when your boards ship.",
        ],
      },
      {
        heading: "The board minimum is 1. The part minimum isn't.",
        paragraphs: [
          "Several US assembly shops publish a minimum of one: Screaming Circuits (/shop/screaming-circuits) in Canby, OR, Cyber City Circuits (/shop/cyber-city-circuits) in North Augusta, SC, and Cusack Electronics (/shop/cusack-electronics) in Holland, MI. On the bare-board side, AdvancedPCB (/shop/advanced-pcb) in Aurora, CO publishes standard-technology quantities from 1 to 1,000 and up.",
          "None of that helps if one BOM line only ships in reels of 400. The board minimum belongs to the shop. The part minimum belongs to the distributor, and it lands on your quote as extra cost or a consignment step.",
        ],
      },
      {
        heading: "The clock starts when the parts land",
        paragraphs: [
          "Read the turn-time fine print. Screaming Circuits offers 24-hour, 48-hour, 5-day, and 10-day assembly turns, and the clock starts when the materials are in. Cyber City Circuits quotes 3, 5, and 10 business-day turns that start after parts, boards, and stencil arrive. So a 48-hour turn on a consigned build means 48 hours after your distributor box clears receiving, not 48 hours after you place the order.",
          "Screaming Circuits also doesn't fabricate bare boards, so the boards are a second shipment to track.",
        ],
      },
      {
        heading: "A pre-RFQ pass that catches this",
        paragraphs: [
          "Before you send a BOM anywhere, check stock and MOQ for every line at two distributors. Flag any part with an MOQ above your build quantity or thin stock. Pick a same-footprint alternate for each flagged part now and list it on the BOM, the way Mattia did with the flash.",
          "Mark each line turnkey or consigned. Consigned lines need a ship date in the RFQ. Treat RF traces and controlled impedance as a stackup question for the fab. DRC won't catch a 50-ohm mismatch. Check drill and via sizes against the fab's standard capability. Undersized vias can cost more than they save.",
        ],
      },
      {
        heading: "Where to send it",
        paragraphs: [
          "The no-minimum US PCB assembly list (/find/no-minimum-us-pcb-assembly) covers the shops with a published minimum of one. The full PCB process page (/process/pcb) lists 11 US fabs and assemblers, including Sierra Circuits (/shop/sierra-circuits) (turnkey assembled boards in as fast as 5 days) and CircuitHub (/shop/circuithub) (prototypes and production batches from 3 days, with an MCP endpoint for quoting after sign-in; see /agents).",
          "If your layout came out of an AI router, assume nobody has checked the supply side yet. Do that before you ask for a turn time.",
        ],
      },
    ],
  },
  {
    slug: "ai-cad-quote-desk",
    title: "The model is free now. The drawing isn't.",
    dek: "AI can produce valid geometry in minutes. A small shop still has to guess which surfaces matter, and that guessing is now the slowest part of a quote.",
    published: "2026-12-29",
    sourceHref: "https://x.com/kamiloai/status/2137125917910573109",
    sourceLabel: "Kamil Ostrowski on AI CAD and quoting desks",
    links: [
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/shop/poeller-precision", label: "Poeller Precision" },
      { href: "/shop/richardson-metals", label: "Richardson Metals" },
      { href: "/shop/fathom", label: "Fathom" },
      { href: "/shop/austin-custom-cnc", label: "Austin Custom CNC" },
      { href: "/agents", label: "Agent directory" },
      { href: "/blog/lot-charge-step-only-rfq", label: "The lot charge, and the STEP file with no drawing" },
    ],
    sections: [
      {
        heading: "A valid file is not a quotable part",
        paragraphs: [
          "Kamil Ostrowski put it bluntly: Claude can generate a 3D model in minutes, and that is \"about to become a nightmare for every machine shop quoting desk.\" The replies came from estimators, engineers, and shop owners, and they mostly agreed on one point. A valid file and a part someone can quote are not the same thing.",
        ],
      },
      {
        heading: "What the model leaves out",
        paragraphs: [
          "A STEP file describes shape. It does not describe intent. Shad Gitiforooz wrote that \"the model isn't the expensive part. It's the drawing,\" and that a missed GD&T callout turns into email chains, drag, and poor fit-up at assembly. Lesya Hendrix, who prototyped Plaid console parts, said she would take a rough model with a clean drawing over the reverse every time.",
          "That guessing used to be rarer, because engineers sent drawings. Ostrowski later recalled a CNC case where the geometry was completely valid and the manufacturer had the right tools, yet the combination of size, depth, and surface finish would most likely have broken the tool. He expects anyone who can generate a CAD file in an afternoon to raise RFQ volume while documentation quality goes down.",
        ],
      },
      {
        heading: "Valid geometry, wrong process",
        paragraphs: [
          "The second failure is quieter. \"A file can be perfectly valid and still ask for a feature the process can't hold,\" wrote Shengmin Li, whose shop runs FDM at ±0.05 mm and still bounces drawings that assume a machined part. No CAD kernel warns you about tool reach, depth-to-diameter, or a finish one process can't produce.",
          "A related trap: AI tools now redraw old paper prints as clean 3D models. SP4N suggested putting the date of the field measurement next to the bolt spacing on a retrofit bracket, because \"a 30-year-old drawing can look just as precise in CAD.\" Ostrowski agreed that a clean CAD file hides outdated assumptions just as easily as missing tolerances.",
        ],
      },
      {
        heading: "What small US shops actually ask for",
        paragraphs: [
          "As of December 29, 2026, LOWMOQ lists 35 direct US floors under CNC machining (/process/cnc-machining). Eighteen take quotes by email or by email plus a form, and nine run instant quotes. Thirteen publish the file formats they accept, and eight of those name PDF next to the model.",
          "Poeller Precision (/shop/poeller-precision) in Lake City, MN prefers STEP, DXF, and PDF, and says a quote comes back within one business day. Richardson Metals (/shop/richardson-metals) in Colorado Springs, CO prints zero high minimums and accepts native SolidWorks and Inventor files along with PDF. Fathom (/shop/fathom) in Hartland, WI takes quote files through a web form, and a person still reviews those files, which only matters if the drawing goes with the model.",
          "Instant portals catch a different set of problems. Austin Custom CNC (/shop/austin-custom-cnc) runs automated DFM checks and a keyless MCP, but its own note says prices are estimates and the shop confirms before cutting. An automated check can catch geometry it can't machine. It cannot tell you which bore is a bearing fit.",
        ],
      },
      {
        heading: "A five-minute fix before you send",
        paragraphs: [
          "Attach a 2D PDF, or state a general tolerance such as ±0.005 in or ISO 2768-m. Mark only the two or three critical features, and leave the rest at the general tolerance. Name the alloy and finish: 6061-T6, bead blast, clear anodize. \"Aluminum\" is not a spec. If the geometry came from an old print or an AI tool, say so, and give the date the dimensions were last measured.",
          "If an agent built your RFQ, run it through LOWMOQ's pre-flight check (/agents) first. The check_rfq tool flags a STEP package with no 2D PDF and no stated general tolerance, vague materials such as \"aluminum,\" and file formats the named shop does not accept. For the pricing side of the same problem, see the lot charge and the STEP file with no drawing (/blog/lot-charge-step-only-rfq).",
          "The model is free now. The drawing is what gets you a quote.",
        ],
      },
    ],
  },
  {
    slug: "resin-minimum-molding-moq",
    title: "The resin minimum behind your molding minimum",
    dek: "A molder's piece minimum often starts upstream, with how the plastic gets bought. For regulated parts, the paperwork has to travel with the pellets.",
    published: "2026-12-30",
    sources: [
      {
        href: "https://x.com/lucasme_12/status/2138051947878097228",
        label: "Lucas Medal on buying raw plastics, X",
      },
      {
        href: "https://x.com/astra_weii/status/2138268832074473684",
        label: "astra_weii reply on resin MOQs and lot certs, X",
      },
    ],
    links: [
      { href: "/shop/armstrong-rm", label: "Armstrong RM" },
      { href: "/shop/harbec", label: "Harbec" },
      { href: "/shop/crescent-industries", label: "Crescent Industries" },
      { href: "/shop/allan-industries", label: "Allan Industries" },
      { href: "/shop/uniflex", label: "Uniflex" },
      { href: "/find/short-run-us-injection-molding", label: "Short-run US injection molding" },
      { href: "/process/urethane-casting", label: "Urethane casting" },
      { href: "/process/injection-molding", label: "Injection molding" },
    ],
    sections: [
      {
        heading: "Where the number comes from",
        paragraphs: [
          "Lucas Medal, who calls himself a \"purveyor of polymers\" on X, started Blue Ocean Materials this year out of what he describes as \"our own personal pain in buying raw plastics for manufacturing.\" In the replies, astra_weii on X, whose bio describes field notes on China sourcing, named the part small buyers feel: minimum order quantities \"where a factory pays for far more resin than a new product run\" needs.",
          "That is the hidden line in many short-run molding quotes. When you ask for a specific grade in a specific color, the molder buys it in whatever package the distributor sells. Your run might use a fraction of it. The rest sits on a shelf, gets written off, or gets folded into your unit price. Add the material burned while the press is purged and the process is dialed in, and a small order can pay for more plastic than it ships.",
          "So a high minimum is not always about press time or tooling. Sometimes it is just the bag.",
        ],
      },
      {
        heading: "Questions that move the number",
        paragraphs: [
          "Before you accept a molder's MOQ, ask what sets it: whether the minimum is driven by press time, tooling, or material; whether they stock a grade close to your spec, in natural or black, that you could switch to; whether you can buy and consign the resin yourself; and, if they buy it, who keeps the leftover and whether it is on your invoice.",
          "A shop that can run a resin it already has on the floor can often quote lower quantities without changing anything else. That is a spec decision you control, and it is worth making before you lock the drawing.",
        ],
      },
      {
        heading: "Certs that match the lot",
        paragraphs: [
          "The same reply names the second trap for aerospace and medical work: fast material only helps if \"the material certificate arrives with the shipment and the lot number matches the packaging.\" A fast part with a cert that cannot be traced to the bag it came from is a part you may not be able to use.",
          "Put it in the RFQ, not after the PO. Ask for a certificate of conformance that names the resin grade and lot, and say whether you need a first article report.",
        ],
      },
      {
        heading: "Where to start in the catalog",
        paragraphs: [
          "Published specs from LOWMOQ listings: Armstrong RM (/shop/armstrong-rm) in East Syracuse, NY publishes quantities from 1 to 5,000 and lists rapid injection with cast tooling. ISO 9001:2015 is claimed. Harbec (/shop/harbec) in Ontario, NY lists certifications covering injection molding of medical and aerospace components. No piece minimum is published, so LOWMOQ classifies it at 25. Crescent Industries (/shop/crescent-industries) in New Freedom, PA claims ISO 13485 and ITAR and lists cleanroom work. No piece minimum is published; classified at 100.",
          "If the run is small enough that molding does not pay yet, Allan Industries (/shop/allan-industries) in Kansas City, MO publishes Material CoC on request and FAI/PPAP scoped per job for printed parts. Uniflex (/shop/uniflex) in Brighton, MI prints no strict minimum for cast urethane and lists 2-4 weeks for runs of 1 to 10 units.",
          "Compare the rest on short-run US injection molding (/find/short-run-us-injection-molding) and urethane casting (/process/urethane-casting). Whoever you pick, ask what sets the minimum before you negotiate it.",
        ],
      },
    ],
  },
  {
    slug: "copper-tariff-small-batch-quote",
    title: "What the Jan. 1 copper tariff changes on a small-batch quote",
    dek: "A 15% tariff on imported refined copper starts January 1, 2027 and doubles in 2028. US shops don't import cathode, but their copper and brass quotes can still move. What to ask before you sign.",
    published: "2026-12-31",
    sources: [
      {
        href: "https://www.whitehouse.gov/presidential-actions/2026/12/further-strengthening-actions-taken-to-adjust-imports-of-copper-into-the-united-states/",
        label: "Copper proclamation, White House (Dec 30, 2026)",
      },
      {
        href: "https://www.whitehouse.gov/fact-sheets/2026/12/fact-sheet-president-donald-j-trump-addresses-national-security-risks-by-protecting-the-american-copper-refining-industry/",
        label: "Copper fact sheet, White House",
      },
      {
        href: "https://x.com/Bobo_Hao_X/status/2138636687907430880",
        label: "Bobo_Hao_X market recap flagging the tariff, X",
      },
    ],
    links: [
      { href: "/shop/sendcutsend", label: "SendCutSend" },
      { href: "/shop/osh-cut", label: "OSH Cut" },
      { href: "/shop/fotofab", label: "Fotofab" },
      { href: "/shop/tech-etch", label: "Tech-Etch" },
      { href: "/shop/bokers", label: "Boker's" },
      { href: "/process/laser-cutting", label: "Laser cutting" },
      { href: "/process/photochemical", label: "Photochemical" },
      { href: "/process/stamping", label: "Stamping" },
      { href: "/compare/sendcutsend-alternatives", label: "SendCutSend alternatives" },
    ],
    sections: [
      {
        heading: "What was signed",
        paragraphs: [
          "On December 30, 2026, the White House published a Section 232 proclamation that puts a 15 percent tariff on imported refined copper products listed in its Annex. It covers goods entered for consumption on or after 12:01 a.m. eastern time on January 1, 2027, and rises to 30 percent on January 1, 2028. The fact sheet says the scope includes copper alloys. The proclamation says the tariff is in addition to any other duties, and the fact sheet says Commerce will propose more copper derivative inclusions \"in the coming weeks.\" Certain copper products have carried a 50% Section 232 rate since July 2025.",
        ],
      },
      {
        heading: "Why a US shop's quote can move",
        paragraphs: [
          "A domestic laser house or machine shop is not importing cathode. It buys sheet, plate, and bar from mills and distributors, and their feedstock is refined copper and alloy. When the import price of that feedstock rises, domestic prices have room to follow. Nothing in the proclamation sets what your shop pays for copper sheet next week. It does mean a copper or brass quote dated in December may not hold in January, and a 2027 quote may not hold in 2028.",
        ],
      },
      {
        heading: "What to ask before you sign the PO",
        paragraphs: [
          "Ask how long the quote is valid, and whether material is priced at quote or at order. Ask whether your alloy and gauge are already on the floor, because stock in the building was bought before the tariff. Ask whether there is a material escalation clause, and what it is tied to.",
          "If you need the same part all of 2027, ask whether one larger lot now beats two runs on either side of the 30 percent step. Weigh that against the cash it ties up. Ask whether the part needs copper at all. If it is structure, not a current or heat path, ask the shop if aluminum or steel would do the job.",
        ],
      },
      {
        heading: "Copper and brass shops in the catalog",
        paragraphs: [
          "In a December 31, 2026 snapshot, 20 of 110 LOWMOQ listings name copper, brass, bronze, or beryllium copper in materials or notes. Five of those rows:",
          "SendCutSend (/shop/sendcutsend) in Reno, NV lists brass and copper. The listing records no minimum and a published floor of 1. Cutting runs about 1–4 business days. OSH Cut (/shop/osh-cut) in Spanish Fork, UT lists copper and brass, with no minimum on the listing, and standard prototype laser work in about 3 business days.",
          "Fotofab (/shop/fotofab) in Chicago etches copper alloys. The listing says the minimum order is two sheets, not two pieces, and 10 business days is standard. No piece minimum is published, so LOWMOQ classifies the floor. Tech-Etch (/shop/tech-etch) in Plymouth, MA lists beryllium copper. Its Innovation Center quotes flat parts in 2–5 days. A piece number was not published, so that floor is classified as well.",
          "Boker's (/shop/bokers) in Minneapolis stamps brass and copper washers and shims. The listing records a published minimum run of 25 from the stamping page, and notes that the washer FAQ prints a minimum of 100, with smaller deliveries on request.",
          "For more, browse laser cutting (/process/laser-cutting), photochemical etching (/process/photochemical), stamping (/process/stamping), or SendCutSend alternatives (/compare/sendcutsend-alternatives).",
        ],
      },
    ],
  },
  {
    slug: "blanket-po-vs-extra-stock",
    title: "The extra parts on the shelf aren't free",
    dek: "A machine shop owner scrapped about $80k of aluminum manifolds nobody had ordered. Here is how to buy the setup savings without owning the shelf.",
    published: "2027-01-01",
    sourceHref: "https://x.com/MFG_SMB/status/2138696684192358529",
    sourceLabel: "Russell Winter on extra stock and blanket POs, X",
    links: [
      { href: "/shop/partsbadger", label: "PartsBadger" },
      { href: "/shop/armstrong-rm", label: "Armstrong RM" },
      { href: "/shop/front-panel-express", label: "Front Panel Express" },
      { href: "/shop/poeller-precision", label: "Poeller Precision" },
      { href: "/process/cnc-machining", label: "CNC machining" },
      { href: "/compare/xometry-alternatives", label: "Xometry alternatives" },
      { href: "/blog/lot-charge-step-only-rfq", label: "The lot charge, and the STEP file with no drawing" },
    ],
    sections: [
      {
        heading: "$80k of parts nobody ordered",
        paragraphs: [
          'On Dec. 31, Russell Winter (MFG_SMB on X), who describes himself as a small machine shop owner and 3rd gen tool & die maker, posted a photo of a scrap pile: "about $80k of aluminum manifolds that we scrapped." His lesson was blunt: "The idea of running out a bit of extra stock and holding parts on your shelf that are not on a blanket PO is just adding risk and overhead." Asked what happened, he said he thinks it was "a product line that they stopped making."',
          "That is a shop-side story, but the buyer is half of it.",
        ],
      },
      {
        heading: 'Why "run a few extra" feels free',
        paragraphs: [
          'On a small-batch job most of the cost is setup: programming, fixturing, first article. Once the part is dialed in, the next 50 pieces are cheap. So running 200 when the PO says 50 looks like a win for both sides. The shop fills idle spindle time and the buyer gets a lower unit price next time. Winter admits it "fills down time" and that "sometimes it works for 5 or 10 years."',
          "The failure mode is a revision or a cancellation. Parts cut to rev B are scrap the day rev C ships, and parts with no PO behind them belong to nobody on paper. The shop eats it, or the next quote quietly prices that risk in.",
        ],
      },
      {
        heading: "Ask for a blanket PO instead",
        paragraphs: [
          "A blanket PO commits to a total quantity and a unit price over a period, then releases parts in scheduled lots. The shop can buy material and plan setups against a real number. You only own what the paper says you own.",
          'Winter\'s rule for how much to commit: "how much you can work an agreement out with your customer that they will buy before any revisions or product line cancellations." Put these five lines in the RFQ: Expected total quantity over 12 months, and the release size you want. The revision status, and whether a change is likely. Who owns finished parts if the revision changes mid-blanket. What you pay for material already bought or cut if you cancel. Whether the shop may run ahead of releases at all. If yes, how many, and whose shelf.',
          "If the design is still moving, don't commit. Buy the release you need and pay the setup. That is what the lot charge (/blog/lot-charge-step-only-rfq) is for.",
        ],
      },
      {
        heading: "Where to quote it",
        paragraphs: [
          "Published specs from LOWMOQ listings (catalog snapshot, Jan. 1, 2027):",
          "PartsBadger (/shop/partsbadger) in Cedarburg, WI publishes quantities from 1 to 100,000 or more. ISO 9001:2015 and AS9100D are claimed. Big enough to quote a 12-month blanket.",
          "Armstrong RM (/shop/armstrong-rm) in East Syracuse, NY publishes quantities from 1 to 5,000 across casting, RIM, and CNC. Useful if a manifold could become a casting plus finish machining later.",
          "Front Panel Express (/shop/front-panel-express) in Kent, WA publishes no production minimum, volume discounts starting at five of the same design, and 5 business days for orders up to $2,000. Small releases stay cheap without a shelf.",
          "Poeller Precision (/shop/poeller-precision) in Lake City, MN is run by one machinist and names both one-off prototypes and production runs. A quote comes back within one business day. With one person's capacity, a release schedule matters more, not less.",
          "Compare more on CNC machining (/process/cnc-machining) and Xometry alternatives (/compare/xometry-alternatives).",
          "Price the release schedule, not the shelf.",
        ],
      },
    ],
  },
] satisfies FieldNote[];

export function fieldNoteBySlug(slug: string): FieldNote | undefined {
  return fieldNotes.find((note) => note.slug === slug);
}

export function noteSources(note: FieldNote): { href: string; label: string }[] {
  if (note.sources?.length) return note.sources;
  if (note.sourceHref) return [{ href: note.sourceHref, label: note.sourceLabel || note.sourceHref }];
  return [];
}

export function validateFieldNotes(notes: readonly FieldNote[] = fieldNotes): string[] {
  const parsed = z.array(fieldNoteSchema).safeParse(notes);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${issue.path.join(".") || "notes"}: ${issue.message}`);
  }
  const slugs = new Set<string>();
  const errors: string[] = [];
  for (const note of parsed.data) {
    if (slugs.has(note.slug)) errors.push(`${note.slug}: duplicate slug`);
    slugs.add(note.slug);
  }
  if (parsed.data.length < 10) errors.push("expected at least 10 field notes");
  return errors;
}
