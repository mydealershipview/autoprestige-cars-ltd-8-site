/**
 * Area pages (website spec section 6: local area pages with real, unique facts per town).
 * Text approved by Habib 02/12/2026. Distances and drive times: road route from BD8 9AS (Rosse Street, Bradford).
 * Served by src/app/(frontend)/[slug]/page.tsx at /<slug>; listed in the pages sitemap and the footer.
 */
export type AreaPage = {
  slug: string
  town: string
  title: string
  description: string
  heading: string
  text: string[]
  questions: { q: string; a: string }[]
}

export const AREA_PAGES: AreaPage[] = [
  {
    slug: "used-cars-leeds",
    town: "Leeds",
    title: "Used Cars near Leeds | Autoprestige Cars",
    description: "Prestige and performance used cars about 11 miles from Leeds, at Autoprestige Cars in Bradford. Finance, part exchange and warranty.",
    heading: "Used cars near Leeds",
    text: [
      "Looking for a prestige or performance car near Leeds? Autoprestige Cars is about 11 miles west, on Rosse Street in Bradford. Most Leeds customers reach us in 30 to 35 minutes along the A647.",
      "We're an independent dealer with over a decade of experience in the prestige car market, and every car on our forecourt is hand-picked. You'll find makes like BMW, Mercedes-Benz, Audi, Land Rover and Porsche in our showroom.",
      "Call us on 07725 124729 to book a viewing or test drive, so the car is ready when you arrive. We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Leeds?",
        a: "About 11 miles, 30 to 35 minutes by car."
      },
      {
        q: "Can I book a test drive?",
        a: "Yes. Call us on 07725 124729 to arrange it."
      }
    ]
  },
  {
    slug: "used-cars-halifax",
    town: "Halifax",
    title: "Used Cars near Halifax | Autoprestige Cars",
    description: "About 7.5 miles from Halifax: Autoprestige Cars, an independent prestige car dealer in Bradford with finance and part exchange.",
    heading: "Used cars near Halifax",
    text: [
      "Autoprestige Cars is about 7.5 miles from Halifax, heading north-east through Queensbury to our showroom on Rosse Street, Bradford. Allow 20 to 25 minutes.",
      "We specialise in hand-picked prestige and performance cars, and we're happy to take your current car in part exchange against anything in our stock. If you'd rather just sell it, we'll give you a free, no-obligation valuation.",
      "We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm, and closed on Sundays. Most customers collect their car from the showroom; delivery can be arranged if you can't get to us."
    ],
    questions: [
      {
        q: "How long does it take from Halifax?",
        a: "Around 20 to 25 minutes, about 7.5 miles via Queensbury."
      },
      {
        q: "Will you buy my car?",
        a: "Yes. We offer a free, no-obligation valuation, whether you sell it to us or part exchange it."
      }
    ]
  },
  {
    slug: "used-cars-huddersfield",
    town: "Huddersfield",
    title: "Used Cars near Huddersfield | Autoprestige Cars",
    description: "Prestige used cars about 14.5 miles from Huddersfield at Autoprestige Cars, Bradford. HP and PCP finance through an FCA-authorised broker.",
    heading: "Used cars near Huddersfield",
    text: [
      "From Huddersfield, Autoprestige Cars is about 14.5 miles north, a straightforward drive up the M62 and the M606 into Bradford. It usually takes 30 to 40 minutes.",
      "We're an FCA-authorised credit broker, so we can arrange HP or PCP finance through our panel of lenders, and you can apply online before you visit. Every car is hand-picked, and you can protect it with a warranty from a leading third-party provider or our in-house cover.",
      "To make the trip worthwhile, call us on 07725 124729 first and we'll have your chosen car ready to view or test drive."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Huddersfield?",
        a: "About 14.5 miles, 30 to 40 minutes via the M62 and M606."
      },
      {
        q: "Can you arrange finance?",
        a: "Yes. We're an FCA-authorised credit broker and can arrange HP or PCP finance, subject to status."
      }
    ]
  },
  {
    slug: "used-cars-wakefield",
    town: "Wakefield",
    title: "Used Cars near Wakefield | Autoprestige Cars",
    description: "About 20 miles from Wakefield: Autoprestige Cars in Bradford, specialists in hand-picked prestige and performance cars.",
    heading: "Used cars near Wakefield",
    text: [
      "Autoprestige Cars is about 20 miles from Wakefield, via the M1, M62 and M606 to our showroom on Rosse Street in Bradford. Allow 35 to 45 minutes.",
      "We're an independent dealer specialising in prestige and performance cars from makes like BMW, Mercedes-Benz, Audi, Land Rover and Porsche. With over a decade in the prestige car market, we know these cars well and choose each one carefully.",
      "We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm. Most customers come and collect; if you can't make the journey, ask us about delivery."
    ],
    questions: [
      {
        q: "How do I get to you from Wakefield?",
        a: "Take the M1 and M62, then the M606 into Bradford, about 20 miles in total."
      },
      {
        q: "Which makes do you specialise in?",
        a: "Prestige and performance cars, including BMW, Mercedes-Benz, Audi, Land Rover and Porsche."
      }
    ]
  },
  {
    slug: "used-cars-harrogate",
    town: "Harrogate",
    title: "Used Cars near Harrogate | Autoprestige Cars",
    description: "Autoprestige Cars is about 20 miles from Harrogate. Independent prestige and performance car dealer in Bradford.",
    heading: "Used cars near Harrogate",
    text: [
      "If you're in Harrogate, Autoprestige Cars is about 20 miles south-west in Bradford, via the A61 and the A658. The drive usually takes 45 to 55 minutes.",
      "Every car in our showroom is hand-picked, and we specialise in prestige and performance models. Ask us for a full run-down of any car before you set off, so you know it's the right one.",
      "Call 07725 124729 to book your viewing. We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm, and we can value your current car for part exchange while you're here."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Harrogate?",
        a: "About 20 miles, 45 to 55 minutes by car."
      },
      {
        q: "Are you open on Sundays?",
        a: "No. We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm."
      }
    ]
  },
  {
    slug: "used-cars-ilkley",
    town: "Ilkley",
    title: "Used Cars near Ilkley | Autoprestige Cars",
    description: "Prestige used cars about 12 miles from Ilkley at Autoprestige Cars in Bradford. Part exchange, warranty and finance.",
    heading: "Used cars near Ilkley",
    text: [
      "Autoprestige Cars is about 12 miles from Ilkley, heading south through Baildon and Shipley into Bradford. The drive normally takes 30 to 40 minutes.",
      "We're an independent prestige and performance specialist with over a decade of experience. Every car is hand-picked, and you can add a warranty from a leading third-party provider or our in-house cover.",
      "Thinking of changing your current car? We'll value it for part exchange against anything in our stock. Call 07725 124729 to arrange a viewing."
    ],
    questions: [
      {
        q: "How long is the drive from Ilkley?",
        a: "Usually 30 to 40 minutes, about 12 miles via Baildon and Shipley."
      },
      {
        q: "Do you offer warranties?",
        a: "Yes, from leading third-party providers or our in-house warranty."
      }
    ]
  },
  {
    slug: "used-cars-keighley",
    town: "Keighley",
    title: "Used Cars near Keighley | Autoprestige Cars",
    description: "About 9 miles from Keighley: Autoprestige Cars, an independent prestige car dealer in Bradford. Open Monday to Saturday.",
    heading: "Used cars near Keighley",
    text: [
      "From Keighley, Autoprestige Cars is about 9 miles south-east, on Rosse Street in Bradford. Expect a 20 to 25 minute drive.",
      "We hand-pick every car we sell, with a focus on prestige and performance makes such as BMW, Mercedes-Benz, Audi, Land Rover and Porsche.",
      "We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm. Customers normally collect from our showroom, though we can arrange delivery if needed."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Keighley?",
        a: "About 9 miles, 20 to 25 minutes by car."
      },
      {
        q: "Do I need to book a viewing?",
        a: "It's best to call 07725 124729 first so the car is ready for you."
      }
    ]
  },
  {
    slug: "used-cars-shipley",
    town: "Shipley",
    title: "Used Cars near Shipley | Autoprestige Cars",
    description: "Autoprestige Cars is under 4 miles from Shipley. Hand-picked prestige and performance cars in Bradford.",
    heading: "Used cars near Shipley",
    text: [
      "Autoprestige Cars is less than 4 miles from Shipley, a short drive south into Bradford. Most Shipley customers reach our showroom on Rosse Street in 10 to 15 minutes.",
      "Being this close, you can pop in to see a car, take a test drive and talk it through without making a day of it. Every car is hand-picked, and we focus on prestige and performance models.",
      "We can also value your current car, whether you want to part exchange it or simply sell it to us. Call 07725 124729 or visit Monday to Saturday."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Shipley?",
        a: "Under 4 miles, 10 to 15 minutes by car."
      },
      {
        q: "Can I sell my car to you without buying one?",
        a: "Yes. We'll give you a free, no-obligation valuation."
      }
    ]
  },
  {
    slug: "used-cars-bingley",
    town: "Bingley",
    title: "Used Cars near Bingley | Autoprestige Cars",
    description: "About 5 miles from Bingley: Autoprestige Cars in Bradford. Prestige used cars with finance, warranty and part exchange.",
    heading: "Used cars near Bingley",
    text: [
      "Autoprestige Cars is about 5 miles from Bingley, south-east into Bradford. It's usually around 15 minutes to our showroom on Rosse Street.",
      "We're an FCA-authorised credit broker, so we can arrange HP or PCP finance through our panel of lenders. Warranty cover is available too, from a leading third-party provider or our in-house plan.",
      "Ring 07725 124729 to book a viewing or test drive. We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm."
    ],
    questions: [
      {
        q: "How long does it take from Bingley?",
        a: "Around 15 minutes, about 5 miles."
      },
      {
        q: "What finance can you arrange?",
        a: "HP or PCP through our panel of lenders, subject to status."
      }
    ]
  },
  {
    slug: "used-cars-brighouse",
    town: "Brighouse",
    title: "Used Cars near Brighouse | Autoprestige Cars",
    description: "Prestige and performance cars about 10 miles from Brighouse at Autoprestige Cars, Bradford.",
    heading: "Used cars near Brighouse",
    text: [
      "From Brighouse, Autoprestige Cars is about 10 miles north via the M62 and M606, usually 20 to 25 minutes to our Bradford showroom.",
      "We've spent over a decade in the prestige car market, and we hand-pick every car on our forecourt. If you have a car to change, we'll value it for part exchange while you're with us.",
      "We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm. Most customers collect their car in person; if that's difficult, ask us about delivery."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Brighouse?",
        a: "About 10 miles, 20 to 25 minutes via the M62 and M606."
      },
      {
        q: "Can I part exchange my car?",
        a: "Yes, against any car in our stock."
      }
    ]
  },
  {
    slug: "used-cars-dewsbury",
    town: "Dewsbury",
    title: "Used Cars near Dewsbury | Autoprestige Cars",
    description: "About 12 miles from Dewsbury: Autoprestige Cars, an independent prestige car dealer in Bradford.",
    heading: "Used cars near Dewsbury",
    text: [
      "Autoprestige Cars is about 12 miles from Dewsbury. Head north via the A638 and the M606 into Bradford; allow 30 to 35 minutes.",
      "We're an independent dealer specialising in prestige and performance cars, including BMW, Mercedes-Benz, Audi, Land Rover and Porsche. Every car is hand-picked before it joins our stock.",
      "Call 07725 124729 before you set off and we'll have the car ready for a viewing or test drive. We're open Monday to Saturday."
    ],
    questions: [
      {
        q: "How do I get to you from Dewsbury?",
        a: "Via the A638 and M606, about 12 miles to Rosse Street, Bradford."
      },
      {
        q: "Do you specialise in certain makes?",
        a: "Yes: prestige and performance cars such as BMW, Mercedes-Benz, Audi, Land Rover and Porsche."
      }
    ]
  },
  {
    slug: "used-cars-otley",
    town: "Otley",
    title: "Used Cars near Otley | Autoprestige Cars",
    description: "Autoprestige Cars is about 10 miles from Otley. Hand-picked prestige cars in Bradford, with finance and warranty.",
    heading: "Used cars near Otley",
    text: [
      "From Otley, Autoprestige Cars is about 10 miles south-west, via the A65 through Guiseley and on into Bradford. The drive takes around 30 to 35 minutes.",
      "We hand-pick prestige and performance cars and back them with warranty options from a leading third-party provider or our own in-house cover. As an FCA-authorised credit broker, we can also arrange HP or PCP finance.",
      "We're open Monday to Friday 10am to 6pm and Saturday 10am to 4pm. Call 07725 124729 to book your viewing."
    ],
    questions: [
      {
        q: "How far is Autoprestige Cars from Otley?",
        a: "About 10 miles, 30 to 35 minutes via Guiseley."
      },
      {
        q: "Are you FCA authorised?",
        a: "Yes. We're an FCA-authorised credit broker (FCA No. 715892), not a lender."
      }
    ]
  }
]

export const getAreaPage = (slug: string | undefined) => AREA_PAGES.find((page) => page.slug === slug)
